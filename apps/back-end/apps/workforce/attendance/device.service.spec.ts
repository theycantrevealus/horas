import { Types } from 'mongoose'
import { runWithRequestContext } from '@utility/logger/context'
import { type AppLogger } from '@utility/logger/service'
import {
  InMemoryAttendanceDevices,
  InMemoryFacilities,
} from '../testing/in-memory'
import { AttendanceDeviceService } from './device.service'

describe('AttendanceDeviceService', () => {
  const tenantId = new Types.ObjectId().toHexString()
  const otherTenantId = new Types.ObjectId().toHexString()
  const organizationId = new Types.ObjectId().toHexString()
  const log = vi.fn()
  const warn = vi.fn()
  const error = vi.fn()
  const debug = vi.fn()
  let devices: InMemoryAttendanceDevices
  let facilities: InMemoryFacilities
  let service: AttendanceDeviceService
  let facilityId: string

  const name = [{ locale: 'id-ID', text: 'Mesin lobi' }]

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
   * Adds a facility.
   *
   * @param override - Status and tenant.
   * @returns The facility identifier.
   */
  async function addFacility(
    override: { status?: 'active' | 'inactive'; tenant?: string } = {},
  ): Promise<string> {
    const facility = await asAdmin(() =>
      facilities.create({
        tenant_id: override.tenant ?? tenantId,
        organization_id: organizationId,
        code: `f-${new Types.ObjectId().toHexString()}`,
        name: [{ locale: 'en', text: 'RS' }],
        address: null,
        timezone: 'Asia/Jakarta',
        holiday_calendar_codes: [],
        external_ids: [],
        status: override.status ?? 'active',
      }),
    )
    return facility.id
  }

  /**
   * Defines a device through the service.
   *
   * @param override - Fields that replace the defaults.
   * @returns The device.
   */
  function create(
    override: Partial<Parameters<AttendanceDeviceService['create']>[1]> = {},
  ) {
    return asAdmin(() =>
      service.create(tenantId, {
        facilityId,
        code: 'LOBI-1',
        kind: 'fingerprint',
        name,
        ...override,
      }),
    )
  }

  /**
   * Captures the rejection of a call.
   *
   * @param work - The call.
   * @returns The thrown error.
   */
  async function rejection(work: () => Promise<unknown>) {
    try {
      await work()
    } catch (thrown: unknown) {
      return thrown
    }
    throw new Error('Expected a rejection')
  }

  beforeEach(async () => {
    vi.resetAllMocks()
    devices = new InMemoryAttendanceDevices()
    facilities = new InMemoryFacilities()
    const logger = { log, warn, error, debug } as unknown as AppLogger
    service = new AttendanceDeviceService(devices, facilities, logger)
    facilityId = await addFacility()
  })

  describe('create', () => {
    it('defines a device with a cleaned code and logs one entry without values', async () => {
      const created = await create({ code: ' lobi-1 ', reason: 'Rahasia' })

      expect(created).toMatchObject({
        tenant_id: tenantId,
        facility_id: facilityId,
        code: 'LOBI-1',
        kind: 'fingerprint',
        name,
        status: 'active',
      })
      expect(log).toHaveBeenCalledTimes(1)
      const entry = log.mock.calls[0][0]
      expect(entry).toMatchObject({
        event: 'attendance_device_create',
        outcome: 'success',
      })
      expect(JSON.stringify(log.mock.calls)).not.toContain('LOBI')
      expect(JSON.stringify(log.mock.calls)).not.toContain('Rahasia')
    })

    it.each(['', 'a b', 'x'.repeat(33), 'lobi_1'])(
      'refuses the code %j (422 invalid_code)',
      async (code) => {
        expect(await rejection(() => create({ code }))).toMatchObject({
          code: 'invalid_code',
        })
      },
    )

    it('refuses a kind that is not known (422 invalid_kind)', async () => {
      expect(
        await rejection(() => create({ kind: 'retina' as never })),
      ).toMatchObject({ code: 'invalid_kind' })
    })

    it('refuses a missing or oversized name (422 invalid_name)', async () => {
      expect(await rejection(() => create({ name: [] }))).toMatchObject({
        code: 'invalid_name',
      })
      expect(
        await rejection(() =>
          create({ name: [{ locale: 'id-ID', text: 'x'.repeat(201) }] }),
        ),
      ).toMatchObject({ code: 'invalid_name' })
    })

    it('refuses a missing, foreign, malformed and inactive facility alike', async () => {
      const foreign = await addFacility({ tenant: otherTenantId })
      const inactive = await addFacility({ status: 'inactive' })

      expect(
        await rejection(() =>
          create({ facilityId: new Types.ObjectId().toHexString() }),
        ),
      ).toMatchObject({ code: 'facility_not_found' })
      expect(
        await rejection(() => create({ facilityId: foreign })),
      ).toMatchObject({ code: 'facility_not_found' })
      expect(
        await rejection(() => create({ facilityId: 'not-an-id' })),
      ).toMatchObject({ code: 'facility_not_found' })
      expect(
        await rejection(() => create({ facilityId: inactive })),
      ).toMatchObject({ code: 'facility_inactive' })
    })

    it('refuses a second device with the same code in a facility, retired ones included (409 device_exists)', async () => {
      const first = await create()
      expect(await rejection(() => create({ code: 'lobi-1' }))).toMatchObject({
        code: 'device_exists',
      })

      await asAdmin(() => service.retire(tenantId, first.id, {}))
      expect(await rejection(() => create())).toMatchObject({
        code: 'device_exists',
      })

      const otherFacility = await addFacility()
      expect(await create({ facilityId: otherFacility })).toMatchObject({
        code: 'LOBI-1',
      })
    })
  })

  describe('update', () => {
    it('changes the name and the kind, keeping the facility and the code', async () => {
      const created = await create()
      const updated = await asAdmin(() =>
        service.update(tenantId, created.id, {
          kind: 'face',
          name: [{ locale: 'id-ID', text: 'Mesin baru' }],
          reason: 'Diganti',
        }),
      )

      expect(updated).toMatchObject({
        code: 'LOBI-1',
        facility_id: facilityId,
        kind: 'face',
        name: [{ locale: 'id-ID', text: 'Mesin baru' }],
      })
    })

    it('needs at least one field (422 empty_update)', async () => {
      const created = await create()
      expect(
        await rejection(() => asAdmin(() => service.update(tenantId, created.id, {}))),
      ).toMatchObject({ code: 'empty_update' })
    })

    it('refuses a bad kind or name, and a retired device (422 shift-like codes)', async () => {
      const created = await create()
      expect(
        await rejection(() =>
          asAdmin(() => service.update(tenantId, created.id, { kind: 'x' as never })),
        ),
      ).toMatchObject({ code: 'invalid_kind' })
      expect(
        await rejection(() =>
          asAdmin(() => service.update(tenantId, created.id, { name: [] })),
        ),
      ).toMatchObject({ code: 'invalid_name' })

      await asAdmin(() => service.retire(tenantId, created.id, {}))
      expect(
        await rejection(() =>
          asAdmin(() => service.update(tenantId, created.id, { kind: 'card' })),
        ),
      ).toMatchObject({ code: 'device_retired' })
    })

    it('refuses a stale version (409 stale_version)', async () => {
      const created = await create()
      await asAdmin(() => service.update(tenantId, created.id, { kind: 'card' }))
      expect(
        await rejection(() =>
          asAdmin(() =>
            service.update(tenantId, created.id, {
              kind: 'face',
              version: created.version,
            }),
          ),
        ),
      ).toMatchObject({ code: 'stale_version' })
    })

    it('answers 404 device_not_found for a missing, foreign and malformed id', async () => {
      const created = await create()
      for (const id of [new Types.ObjectId().toHexString(), 'nope']) {
        expect(
          await rejection(() =>
            asAdmin(() => service.update(tenantId, id, { kind: 'card' })),
          ),
        ).toMatchObject({ code: 'device_not_found' })
      }
      expect(
        await rejection(() =>
          asAdmin(() => service.update(otherTenantId, created.id, { kind: 'card' })),
        ),
      ).toMatchObject({ code: 'device_not_found' })
    })
  })

  describe('retire', () => {
    it('retires a device for good (422 device_retired the second time)', async () => {
      const created = await create()
      const retired = await asAdmin(() => service.retire(tenantId, created.id, {}))
      expect(retired.status).toBe('retired')
      expect(
        await rejection(() => asAdmin(() => service.retire(tenantId, created.id, {}))),
      ).toMatchObject({ code: 'device_retired' })
    })

    it('answers 404 for another tenant, and logs the failure with the code only', async () => {
      const created = await create()
      log.mockClear()
      expect(
        await rejection(() =>
          asAdmin(() => service.retire(otherTenantId, created.id, {})),
        ),
      ).toMatchObject({ code: 'device_not_found' })
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0][0]).toMatchObject({
        event: 'attendance_device_retire',
        outcome: 'failure',
        code: 'device_not_found',
      })
    })
  })

  describe('list', () => {
    it('lists the tenant devices by facility and code, with filters, and writes no log entry', async () => {
      const second = await addFacility()
      await create({ code: 'B' })
      await create({ code: 'A', kind: 'card' })
      const retired = await create({ code: 'C' })
      await asAdmin(() => service.retire(tenantId, retired.id, {}))
      await create({ facilityId: second, code: 'Z' })
      await asAdmin(() =>
        devices.create({
          tenant_id: otherTenantId,
          facility_id: facilityId,
          code: 'X',
          kind: 'other',
          name,
          status: 'active',
        }),
      )
      vi.clearAllMocks()

      const all = await service.list(tenantId, { facilityId })
      expect(all.map((device) => device.code)).toEqual(['A', 'B', 'C'])
      expect(
        (await service.list(tenantId, { status: 'retired' })).map((d) => d.code),
      ).toEqual(['C'])
      expect(
        (await service.list(tenantId, { kind: 'card' })).map((d) => d.code),
      ).toEqual(['A'])
      expect((await service.list(tenantId, {})).map((d) => d.code)).not.toContain('X')
      expect([log, warn, error, debug].flatMap((spy) => spy.mock.calls)).toEqual([])
    })
  })
})
