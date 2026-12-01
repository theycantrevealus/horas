import { Global, Module } from '@nestjs/common'
import { getModelToken } from '@nestjs/mongoose'
import { Test } from '@nestjs/testing'
import { mongo, Types } from 'mongoose'
import { ChangeLogConfig } from '@configuration/change-log'
import { MONGO_MAIN_CONNECTION } from '@utility/database/constant'
import {
  RepositoryConflictError,
  RepositoryError,
} from '@utility/database/error'
import { TRANSACTION_MANAGER } from '@utility/database/transaction'
import { CHANGE_OUTBOX } from '@utility/history/outbox'
import { type ChangeRecord } from '@utility/history/record'
import { runWithRequestContext } from '@utility/logger/context'
import { type AttendanceEnrolmentRepository } from '@repository/interface/attendance-enrolment'
import { REPOSITORY_ATTENDANCE_ENROLMENT } from '@repository/token'
import { AttendanceEnrolmentRepositoryModule } from './attendance-enrolment.module'
import { AttendanceEnrolmentEntity } from './schema/attendance-enrolment'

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
    skip: () => self,
    limit: () => self,
    lean: () => self,
    exec: async () => value,
  }
  return self
}

const tenantId = new Types.ObjectId()
const facilityId = new Types.ObjectId()
const employeeId = new Types.ObjectId()
const enrolmentId = new Types.ObjectId()
const actor = { account_id: 'a1', display_name: 'Admin', kind: 'account' }
const stored = {
  _id: enrolmentId,
  tenant_id: tenantId,
  schema_version: 1,
  version: 0,
  employee_id: employeeId,
  facility_id: facilityId,
  user_number: '1001',
  status: 'active',
  ended_on: null,
  created_by: actor,
  created_at: new Date('2026-03-01T00:00:00Z'),
  updated_at: new Date('2026-03-01T00:00:00Z'),
  deleted_at: null,
}

describe('AttendanceEnrolmentRepository on the shared Mongo base', () => {
  const model = {
    findOne: vi.fn((..._args: unknown[]) => chain(stored)),
    find: vi.fn((..._args: unknown[]) => chain([stored])),
    findOneAndUpdate: vi.fn((..._args: unknown[]) => chain(stored)),
    create: vi.fn(async (documents: Record<string, unknown>[]) =>
      documents.map((document) => ({
        toObject: () => ({ ...stored, ...castIds(document), _id: enrolmentId }),
      })),
    ),
  }
  let enrolments: AttendanceEnrolmentRepository

  const input = {
    tenant_id: tenantId.toHexString(),
    employee_id: employeeId.toHexString(),
    facility_id: facilityId.toHexString(),
    user_number: '1001',
    status: 'active' as const,
    ended_on: null,
  }

  beforeEach(async () => {
    appended.length = 0
    vi.resetAllMocks()
    model.findOne.mockImplementation(() => chain(stored))
    model.find.mockImplementation(() => chain([stored]))
    model.findOneAndUpdate.mockImplementation(() => chain(stored))
    model.create.mockImplementation(
      async (documents: Record<string, unknown>[]) =>
        documents.map((document) => ({
          toObject: () => ({ ...stored, ...castIds(document), _id: enrolmentId }),
        })),
    )
    const moduleRef = await Test.createTestingModule({
      imports: [FakeConnectionModule, AttendanceEnrolmentRepositoryModule],
    })
      .overrideProvider(getModelToken(AttendanceEnrolmentEntity.name, MONGO_MAIN_CONNECTION))
      .useValue(model)
      .compile()
    enrolments = moduleRef.get(REPOSITORY_ATTENDANCE_ENROLMENT)
  })

  it('maps a stored enrolment to the model without storage fields', async () => {
    const found = await enrolments.findOne(enrolmentId.toHexString())

    expect(found).toMatchObject({
      id: enrolmentId.toHexString(),
      employee_id: employeeId.toHexString(),
      facility_id: facilityId.toHexString(),
      user_number: '1001',
      status: 'active',
      ended_on: null,
    })
    expect(JSON.stringify(found)).not.toContain('"_id"')
    expect(JSON.stringify(found)).not.toContain('__v')
  })

  it('finds the active enrolment by user number and by employee, and answers null for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    const facility = facilityId.toHexString()
    expect(await enrolments.findActiveByUserNumber(tenant, facility, '1001')).toMatchObject({ user_number: '1001' })
    expect(model.findOne).toHaveBeenLastCalledWith(
      expect.objectContaining({ tenant_id: tenant, facility_id: facility, user_number: '1001', status: 'active', deleted_at: null }),
    )
    expect(await enrolments.findActiveByEmployee(tenant, employeeId.toHexString(), facility)).toMatchObject({ user_number: '1001' })
    expect(model.findOne).toHaveBeenLastCalledWith(
      expect.objectContaining({ tenant_id: tenant, employee_id: employeeId.toHexString(), facility_id: facility, status: 'active' }),
    )
    model.findOne.mockClear()
    expect(await enrolments.findActiveByUserNumber('x', facility, '1')).toBeNull()
    expect(await enrolments.findActiveByUserNumber(tenant, 'bad', '1')).toBeNull()
    expect(await enrolments.findActiveByEmployee(tenant, 'bad', facility)).toBeNull()
    expect(model.findOne).not.toHaveBeenCalled()
  })

  it('lists with its filters and answers an empty list for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    await enrolments.findByFilter(tenant, {
      facilityId: facilityId.toHexString(),
      employeeId: employeeId.toHexString(),
      status: 'ended',
      limit: 5,
      offset: 5,
    })

    expect(model.find).toHaveBeenCalledWith(
      expect.objectContaining({
        tenant_id: tenant,
        facility_id: facilityId.toHexString(),
        employee_id: employeeId.toHexString(),
        status: 'ended',
        deleted_at: null,
      }),
    )
    model.find.mockClear()
    expect(await enrolments.findByFilter('x')).toEqual([])
    expect(await enrolments.findByFilter(tenant, { facilityId: 'bad' })).toEqual([])
    expect(await enrolments.findByFilter(tenant, { employeeId: 'bad' })).toEqual([])
    expect(model.find).not.toHaveBeenCalled()
  })

  it('stamps a created enrolment with the actor and records one change entry', async () => {
    await asAdmin(() => enrolments.create(input))

    expect(model.create).toHaveBeenCalledWith([
      expect.objectContaining({ created_by: expect.objectContaining({ account_id: 'a1' }), schema_version: 1 }),
    ])
    expect(appended).toHaveLength(1)
    expect(appended[0]).toMatchObject({ action: 'create', entity: { type: 'attendance_enrolment' } })
  })

  it('refuses to write without an acting account, and translates a duplicate key into a conflict', async () => {
    await expect(enrolments.create(input)).rejects.toBeInstanceOf(RepositoryError)
    expect(model.create).not.toHaveBeenCalled()
    model.create.mockRejectedValueOnce(
      new mongo.MongoServerError({ message: 'E11000 duplicate key', code: 11000 }),
    )
    await expect(asAdmin(() => enrolments.create(input))).rejects.toBeInstanceOf(RepositoryConflictError)
  })

  it('updates only the status and the end date, never the employee, the facility or the number', async () => {
    await asAdmin(() =>
      enrolments.update(enrolmentId.toHexString(), {
        status: 'ended',
        ended_on: '2026-07-01',
        employee_id: new Types.ObjectId().toHexString(),
        facility_id: new Types.ObjectId().toHexString(),
        user_number: '9',
      }),
    )

    const update = model.findOneAndUpdate.mock.calls[0]?.[1] as { $set: Record<string, unknown> }
    expect(Object.keys(update.$set)).toEqual(expect.arrayContaining(['status', 'ended_on']))
    for (const forbidden of ['employee_id', 'facility_id', 'user_number']) {
      expect(update.$set).not.toHaveProperty(forbidden)
    }
  })

  it('has no delete', async () => {
    await expect(asAdmin(() => enrolments.delete(enrolmentId.toHexString()))).rejects.toBeInstanceOf(RepositoryError)
  })
})
