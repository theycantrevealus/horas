import { Global, Module } from '@nestjs/common'
import { getModelToken } from '@nestjs/mongoose'
import { Test } from '@nestjs/testing'
import { mongo, Types } from 'mongoose'
import { ChangeLogConfig } from '@configuration/change-log'
import { MONGO_MAIN_CONNECTION } from '@utility/database/constant'
import {
  RepositoryConflictError,
  RepositoryError,
  RepositoryNotFoundError,
} from '@utility/database/error'
import { TRANSACTION_MANAGER } from '@utility/database/transaction'
import { CHANGE_OUTBOX } from '@utility/history/outbox'
import { type ChangeRecord } from '@utility/history/record'
import { runWithRequestContext } from '@utility/logger/context'
import { type ClockEventRepository } from '@repository/interface/clock-event'
import { REPOSITORY_CLOCK_EVENT } from '@repository/token'
import { ClockEventRepositoryModule } from './clock-event.module'
import { ClockEventEntity } from './schema/clock-event'

/**
 * Records appended to the fake outbox.
 */
const appended: ChangeRecord[] = []

/**
 * Stand-in for the global connection module: outbox, transactions and configuration.
 */
@Global()
@Module({
  providers: [
    {
      provide: CHANGE_OUTBOX,
      useValue: {
        append: async (record: ChangeRecord) => void appended.push(record),
      },
    },
    {
      provide: TRANSACTION_MANAGER,
      useValue: { run: (work: () => Promise<unknown>) => work() },
    },
    { provide: ChangeLogConfig.KEY, useValue: { recordMaxBytes: 200_000 } },
  ],
  exports: [CHANGE_OUTBOX, TRANSACTION_MANAGER, ChangeLogConfig.KEY],
})
class FakeConnectionModule {}

/**
 * Runs `work` as a signed-in request.
 *
 * @param work - Code to run.
 * @returns What `work` returns.
 */
function asAdmin<T>(work: () => Promise<T>): Promise<T> {
  return runWithRequestContext(
    {
      correlationId: 'c1',
      actor: { account_id: 'a1', display_name: 'Admin', kind: 'account' },
    },
    work,
  )
}

/**
 * Casts identifier strings to ObjectIds the way Mongoose does for ObjectId paths.
 *

/**
 * Casts identifier strings to ObjectIds the way Mongoose does for ObjectId paths.
 *
 * @param document - Document being created.
 * @returns The document with ObjectId values for fields ending in `_id`.
 */
function castIds(document: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(document).map(([key, value]) => [
      key,
      key.endsWith('_id') && typeof value === 'string'
        ? new Types.ObjectId(value)
        : key.endsWith('_ids') && Array.isArray(value)
          ? value.map((item) => new Types.ObjectId(item as string))
          : value,
    ]),
  )
}

/**
 * Wraps a value as a chainable Mongoose query (`.sort().limit().lean().exec()`).
 *
 * @param value - Query result.
 * @returns The fake query.
 */
function chain(value: unknown) {
  const self = {
    sort: () => self,
    select: () => self,
    skip: () => self,
    limit: () => self,
    lean: () => self,
    exec: async () => value,
  }
  return self
}

/**
 * Casts the identifiers inside the source of a document the way Mongoose does.
 *
 * @param document - Document being created.
 * @returns The document with an ObjectId for each identifier of its source.
 */
function castSource(document: Record<string, unknown>): Record<string, unknown> {
  const source = (document.source ?? {}) as Record<string, unknown>
  return {
    ...document,
    source: Object.fromEntries(
      Object.entries(source).map(([key, value]) => [
        key,
        ['device_id', 'import_id', 'correction_id'].includes(key) && typeof value === 'string'
          ? new Types.ObjectId(value)
          : value,
      ]),
    ),
  }
}

const tenantId = new Types.ObjectId()
const facilityId = new Types.ObjectId()
const employeeId = new Types.ObjectId()
const deviceId = new Types.ObjectId()
const eventId = new Types.ObjectId()
const actor = { account_id: 'a1', display_name: 'Admin', kind: 'account' }
const at = new Date('2026-12-01T00:55:00Z')
const stored = {
  _id: eventId,
  tenant_id: tenantId,
  schema_version: 1,
  version: 0,
  facility_id: facilityId,
  employee_id: employeeId,
  user_number: '1001',
  at,
  direction: 'in',
  source: { kind: 'device', device_id: deviceId, device_event_id: 'dev-1' },
  received_at: new Date('2026-12-01T01:00:00Z'),
  created_by: actor,
  created_at: new Date('2026-12-01T01:00:00Z'),
  updated_at: new Date('2026-12-01T01:00:00Z'),
  deleted_at: null,
}

/**
 * Builds a new device event as the service gives it to the repository.
 *
 * @param eventNumber - Identifier the device gave it.
 * @returns The event.
 */
function deviceEvent(eventNumber: string) {
  return {
    tenant_id: tenantId.toHexString(),
    facility_id: facilityId.toHexString(),
    employee_id: employeeId.toHexString(),
    user_number: '1001',
    at,
    direction: 'in' as const,
    source: {
      kind: 'device' as const,
      device_id: deviceId.toHexString(),
      device_event_id: eventNumber,
    },
    received_at: new Date('2026-12-01T01:00:00Z'),
  }
}

describe('ClockEventRepository on the shared Mongo base', () => {
  const model = {
    findOne: vi.fn((..._args: unknown[]) => chain(stored)),
    find: vi.fn((..._args: unknown[]) => chain([])),
    findOneAndUpdate: vi.fn((..._args: unknown[]) => chain(stored)),
    insertMany: vi.fn(async (documents: Record<string, unknown>[]) =>
      documents.map((document) => ({
        toObject: () => ({ ...stored, ...castSource(castIds(document)), _id: new Types.ObjectId() }),
      })),
    ),
  }
  let events: ClockEventRepository

  beforeEach(async () => {
    appended.length = 0
    vi.resetAllMocks()
    model.findOne.mockImplementation(() => chain(stored))
    model.find.mockImplementation(() => chain([]))
    model.findOneAndUpdate.mockImplementation(() => chain(stored))
    model.insertMany.mockImplementation(async (documents: Record<string, unknown>[]) =>
      documents.map((document) => ({
        toObject: () => ({ ...stored, ...castSource(castIds(document)), _id: new Types.ObjectId() }),
      })),
    )
    const moduleRef = await Test.createTestingModule({
      imports: [FakeConnectionModule, ClockEventRepositoryModule],
    })
      .overrideProvider(getModelToken(ClockEventEntity.name, MONGO_MAIN_CONNECTION))
      .useValue(model)
      .compile()
    events = moduleRef.get(REPOSITORY_CLOCK_EVENT)
  })

  it('maps a stored event to the model without storage fields, for each kind of origin', async () => {
    const found = await events.findOne(eventId.toHexString())
    expect(found).toMatchObject({
      id: eventId.toHexString(),
      facility_id: facilityId.toHexString(),
      employee_id: employeeId.toHexString(),
      user_number: '1001',
      at,
      direction: 'in',
      source: { kind: 'device', device_id: deviceId.toHexString(), device_event_id: 'dev-1' },
    })
    expect(JSON.stringify(found)).not.toContain('"_id"')
    expect(JSON.stringify(found)).not.toContain('__v')

    const importId = new Types.ObjectId()
    const correctionId = new Types.ObjectId()
    model.findOne.mockReturnValueOnce(chain({ ...stored, employee_id: null, source: { kind: 'import', import_id: importId } }))
    expect(await events.findOne(eventId.toHexString())).toMatchObject({ employee_id: null, source: { kind: 'import', import_id: importId.toHexString() } })
    model.findOne.mockReturnValueOnce(chain({ ...stored, source: { kind: 'correction', correction_id: correctionId } }))
    expect(await events.findOne(eventId.toHexString())).toMatchObject({ source: { kind: 'correction', correction_id: correctionId.toHexString() } })
  })

  it('stores new events, leaves out the ones already stored and repeats in the batch, and records nothing in the change history', async () => {
    model.find.mockReturnValueOnce(
      chain([{ source: { kind: 'device', device_id: deviceId, device_event_id: 'old' } }]),
    )

    const result = await asAdmin(() =>
      events.appendMany([deviceEvent('old'), deviceEvent('new'), deviceEvent('new')]),
    )

    expect(result.duplicates).toBe(2)
    expect(result.stored).toHaveLength(1)
    expect(model.insertMany).toHaveBeenCalledTimes(1)
    const documents = model.insertMany.mock.calls[0]?.[0] as Record<string, any>[]
    expect(documents).toHaveLength(1)
    expect(documents[0]).toMatchObject({
      schema_version: 1,
      created_by: expect.objectContaining({ account_id: 'a1' }),
      source: { kind: 'device', device_event_id: 'new' },
    })
    expect(appended).toEqual([])
  })

  it('stores nothing and counts every event when all of them are duplicates', async () => {
    model.find.mockReturnValueOnce(
      chain([{ source: { kind: 'device', device_id: deviceId, device_event_id: 'a' } }]),
    )
    expect(await asAdmin(() => events.appendMany([deviceEvent('a')]))).toEqual({ stored: [], duplicates: 1 })
    expect(model.insertMany).not.toHaveBeenCalled()
    expect(await asAdmin(() => events.appendMany([]))).toEqual({ stored: [], duplicates: 0 })
  })

  it('stores imported events without looking for duplicates', async () => {
    const importId = new Types.ObjectId().toHexString()
    const result = await asAdmin(() =>
      events.appendMany([{ ...deviceEvent('x'), source: { kind: 'import', import_id: importId } }]),
    )
    expect(result.stored).toHaveLength(1)
    expect(model.find).not.toHaveBeenCalled()
  })

  it('refuses to write without an acting account, and translates a duplicate key raced by another request into a conflict', async () => {
    await expect(events.appendMany([deviceEvent('a')])).rejects.toBeInstanceOf(RepositoryError)
    expect(model.insertMany).not.toHaveBeenCalled()
    model.insertMany.mockRejectedValueOnce(
      new mongo.MongoServerError({ message: 'E11000 duplicate key', code: 11000 }),
    )
    await expect(asAdmin(() => events.appendMany([deviceEvent('b')]))).rejects.toBeInstanceOf(RepositoryConflictError)
  })

  it('finds the events of an employee in a window, and answers an empty list for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    const from = new Date('2026-12-01T00:00:00Z')
    const to = new Date('2026-12-02T00:00:00Z')
    await events.findByEmployeeBetween(tenant, employeeId.toHexString(), from, to)
    expect(model.find).toHaveBeenCalledWith(
      expect.objectContaining({
        tenant_id: tenant,
        employee_id: employeeId.toHexString(),
        at: { $gte: from, $lt: to },
        deleted_at: null,
      }),
    )
    model.find.mockClear()
    expect(await events.findByEmployeeBetween('x', employeeId.toHexString(), from, to)).toEqual([])
    expect(await events.findByEmployeeBetween(tenant, 'bad', from, to)).toEqual([])
    expect(model.find).not.toHaveBeenCalled()
  })

  it('finds the unmatched events with the filter that fits the partial index, and answers an empty list for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    await events.findUnmatched(tenant, { facilityId: facilityId.toHexString(), limit: 5, offset: 5 })
    expect(model.find).toHaveBeenCalledWith(
      expect.objectContaining({
        tenant_id: tenant,
        employee_id: { $type: 'null' },
        facility_id: facilityId.toHexString(),
        deleted_at: null,
      }),
    )
    model.find.mockClear()
    expect(await events.findUnmatched('x')).toEqual([])
    expect(await events.findUnmatched(tenant, { facilityId: 'bad' })).toEqual([])
    expect(model.find).not.toHaveBeenCalled()
  })

  it('sets the employee of an unmatched event only, and tells a missing event from one that is matched', async () => {
    const assigned = await asAdmin(() => events.assignEmployee(eventId.toHexString(), employeeId.toHexString()))
    expect(assigned).toMatchObject({ employee_id: employeeId.toHexString() })
    const [filter, update] = model.findOneAndUpdate.mock.calls[0] as [Record<string, unknown>, { $set: Record<string, unknown> }]
    expect(filter).toMatchObject({ employee_id: { $type: 'null' } })
    expect(Object.keys(update.$set).sort()).toEqual(['employee_id', 'updated_at'])
    expect(appended).toEqual([])

    model.findOneAndUpdate.mockReturnValueOnce(chain(null))
    await expect(asAdmin(() => events.assignEmployee(eventId.toHexString(), employeeId.toHexString()))).rejects.toBeInstanceOf(RepositoryConflictError)
    model.findOneAndUpdate.mockReturnValueOnce(chain(null))
    model.findOne.mockReturnValueOnce(chain(null))
    await expect(asAdmin(() => events.assignEmployee(eventId.toHexString(), employeeId.toHexString()))).rejects.toBeInstanceOf(RepositoryNotFoundError)
    await expect(events.assignEmployee(eventId.toHexString(), employeeId.toHexString())).rejects.toBeInstanceOf(RepositoryError)
  })

  it('has no update, delete or soft delete', async () => {
    await expect(asAdmin(() => events.update(eventId.toHexString(), { user_number: '2' }))).rejects.toBeInstanceOf(RepositoryError)
    await expect(asAdmin(() => events.delete(eventId.toHexString()))).rejects.toBeInstanceOf(RepositoryError)
    await expect(asAdmin(() => events.deleteSoft(eventId.toHexString()))).rejects.toBeInstanceOf(RepositoryError)
  })
})
