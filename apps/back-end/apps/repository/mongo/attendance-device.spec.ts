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
import { type AttendanceDeviceRepository } from '@repository/interface/attendance-device'
import { REPOSITORY_ATTENDANCE_DEVICE } from '@repository/token'
import { AttendanceDeviceRepositoryModule } from './attendance-device.module'
import { AttendanceDeviceEntity } from './schema/attendance-device'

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
const deviceId = new Types.ObjectId()
const actor = { account_id: 'a1', display_name: 'Admin', kind: 'account' }
const stored = {
  _id: deviceId,
  tenant_id: tenantId,
  schema_version: 1,
  version: 0,
  facility_id: facilityId,
  code: 'LOBI-1',
  kind: 'fingerprint',
  name: [{ locale: 'id-ID', text: 'Mesin lobi' }],
  status: 'active',
  created_by: actor,
  created_at: new Date('2026-03-01T00:00:00Z'),
  updated_at: new Date('2026-03-01T00:00:00Z'),
  deleted_at: null,
}

describe('AttendanceDeviceRepository on the shared Mongo base', () => {
  const model = {
    findOne: vi.fn((..._args: unknown[]) => chain(stored)),
    find: vi.fn((..._args: unknown[]) => chain([stored])),
    findOneAndUpdate: vi.fn((..._args: unknown[]) => chain(stored)),
    create: vi.fn(async (documents: Record<string, unknown>[]) =>
      documents.map((document) => ({
        toObject: () => ({ ...stored, ...castIds(document), _id: deviceId }),
      })),
    ),
  }
  let devices: AttendanceDeviceRepository

  const input = {
    tenant_id: tenantId.toHexString(),
    facility_id: facilityId.toHexString(),
    code: 'LOBI-1',
    kind: 'fingerprint' as const,
    name: [{ locale: 'id-ID', text: 'Mesin lobi' }],
    status: 'active' as const,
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
          toObject: () => ({ ...stored, ...castIds(document), _id: deviceId }),
        })),
    )
    const moduleRef = await Test.createTestingModule({
      imports: [FakeConnectionModule, AttendanceDeviceRepositoryModule],
    })
      .overrideProvider(getModelToken(AttendanceDeviceEntity.name, MONGO_MAIN_CONNECTION))
      .useValue(model)
      .compile()
    devices = moduleRef.get(REPOSITORY_ATTENDANCE_DEVICE)
  })

  it('maps a stored device to the model without storage fields', async () => {
    const found = await devices.findOne(deviceId.toHexString())

    expect(found).toMatchObject({
      id: deviceId.toHexString(),
      facility_id: facilityId.toHexString(),
      code: 'LOBI-1',
      kind: 'fingerprint',
      name: [{ locale: 'id-ID', text: 'Mesin lobi' }],
      status: 'active',
    })
    expect(JSON.stringify(found)).not.toContain('"_id"')
    expect(JSON.stringify(found)).not.toContain('__v')
  })

  it('finds by code in a facility and answers null for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    expect(await devices.findByCode(tenant, facilityId.toHexString(), 'LOBI-1')).toMatchObject({ code: 'LOBI-1' })
    expect(model.findOne).toHaveBeenLastCalledWith(
      expect.objectContaining({ tenant_id: tenant, facility_id: facilityId.toHexString(), code: 'LOBI-1', deleted_at: null }),
    )
    model.findOne.mockClear()
    expect(await devices.findByCode('x', facilityId.toHexString(), 'LOBI-1')).toBeNull()
    expect(await devices.findByCode(tenant, 'bad', 'LOBI-1')).toBeNull()
    expect(model.findOne).not.toHaveBeenCalled()
  })

  it('lists with its filters and answers an empty list for malformed ids', async () => {
    const tenant = tenantId.toHexString()
    await devices.findByFilter(tenant, {
      facilityId: facilityId.toHexString(),
      status: 'active',
      kind: 'card',
      limit: 5,
      offset: 5,
    })

    expect(model.find).toHaveBeenCalledWith(
      expect.objectContaining({
        tenant_id: tenant,
        facility_id: facilityId.toHexString(),
        status: 'active',
        kind: 'card',
        deleted_at: null,
      }),
    )
    model.find.mockClear()
    expect(await devices.findByFilter('x')).toEqual([])
    expect(await devices.findByFilter(tenant, { facilityId: 'bad' })).toEqual([])
    expect(model.find).not.toHaveBeenCalled()
  })

  it('stamps a created device with the actor and records one change entry', async () => {
    await asAdmin(() => devices.create(input))

    expect(model.create).toHaveBeenCalledWith([
      expect.objectContaining({ created_by: expect.objectContaining({ account_id: 'a1' }), schema_version: 1 }),
    ])
    expect(appended).toHaveLength(1)
    expect(appended[0]).toMatchObject({ action: 'create', entity: { type: 'attendance_device' } })
  })

  it('refuses to write without an acting account, and translates a duplicate key into a conflict', async () => {
    await expect(devices.create(input)).rejects.toBeInstanceOf(RepositoryError)
    expect(model.create).not.toHaveBeenCalled()
    model.create.mockRejectedValueOnce(
      new mongo.MongoServerError({ message: 'E11000 duplicate key', code: 11000 }),
    )
    await expect(asAdmin(() => devices.create(input))).rejects.toBeInstanceOf(RepositoryConflictError)
  })

  it('updates only the editable fields, never the facility or the code', async () => {
    await asAdmin(() =>
      devices.update(deviceId.toHexString(), {
        name: [{ locale: 'en', text: 'Lobby' }],
        kind: 'face',
        status: 'retired',
        facility_id: new Types.ObjectId().toHexString(),
        code: 'X',
      }),
    )

    const update = model.findOneAndUpdate.mock.calls[0]?.[1] as { $set: Record<string, unknown> }
    expect(Object.keys(update.$set)).toEqual(expect.arrayContaining(['name', 'kind', 'status']))
    for (const forbidden of ['facility_id', 'code']) {
      expect(update.$set).not.toHaveProperty(forbidden)
    }
  })

  it('has no delete', async () => {
    await expect(asAdmin(() => devices.delete(deviceId.toHexString()))).rejects.toBeInstanceOf(RepositoryError)
  })
})
