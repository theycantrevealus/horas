import { Types } from 'mongoose'
import { runWithRequestContext } from '@utility/logger/context'
import { type AppLogger } from '@utility/logger/service'
import { type Employee } from '@repository/model/employee'
import {
  InMemoryAttendanceDevices,
  InMemoryAttendanceEnrolments,
  InMemoryClockEvents,
  InMemoryEmployees,
  InMemoryFacilities,
} from '../testing/in-memory'
import { ClockEventService, type ClockEventInput } from './clock-event.service'

describe('ClockEventService', () => {
  const tenantId = new Types.ObjectId().toHexString()
  const otherTenantId = new Types.ObjectId().toHexString()
  const organizationId = new Types.ObjectId().toHexString()
  const now = new Date('2026-12-01T01:00:00Z')
  const log = vi.fn()
  const warn = vi.fn()
  const error = vi.fn()
  const debug = vi.fn()
  let events: InMemoryClockEvents
  let devices: InMemoryAttendanceDevices
  let enrolments: InMemoryAttendanceEnrolments
  let employees: InMemoryEmployees
  let facilities: InMemoryFacilities
  let service: ClockEventService
  let facilityId: string
  let employeeId: string
  let deviceId: string

  /**
   * Runs `work` as a signed-in request.
   *
   * @param work - Code to run.
   * @returns What `work` returns.
   */
  function asGateway<T>(work: () => Promise<T>): Promise<T> {
    return runWithRequestContext(
      {
        correlationId: 'c1',
        actor: { account_id: 'g1', display_name: 'Gateway', kind: 'account' },
      },
      work,
    )
  }

  /**
   * Adds a facility.
   *
   * @param tenant - Tenant of the facility.
   * @returns The facility identifier.
   */
  async function addFacility(tenant = tenantId): Promise<string> {
    return (
      await asGateway(() =>
        facilities.create({
          tenant_id: tenant,
          organization_id: organizationId,
          code: `f-${new Types.ObjectId().toHexString()}`,
          name: [{ locale: 'en', text: 'RS' }],
          address: null,
          timezone: 'Asia/Jakarta',
          holiday_calendar_codes: [],
          external_ids: [],
          status: 'active',
        }),
      )
    ).id
  }

  /**
   * Adds an employee.
   *
   * @param override - Fields that replace the defaults.
   * @returns The employee identifier.
   */
  async function addEmployee(override: Partial<Employee> = {}): Promise<string> {
    return (
      await asGateway(() =>
        employees.create({
          tenant_id: tenantId,
          employee_number: `E${new Types.ObjectId().toHexString()}`,
          name: { use: 'official', text: 'Siti', given: [], prefix: [], suffix: [] },
          other_names: [],
          display_name: 'Siti',
          administrative_gender: null,
          workforce_category: {
            system: 'id.workforce-category',
            code: 'tenaga_keperawatan',
          },
          is_clinical: false,
          profession: null,
          specialties: [],
          clinical_level: null,
          employment_status: 'active',
          employment_status_since: '2026-01-01',
          current_employment: null,
          primary_assignment: null,
          original_hire_date: '2026-01-01',
          separation_date: null,
          practitioner_ids: [],
          work_contacts: [],
          photo: null,
          preferred_language: null,
          ...override,
        }),
      )
    ).id
  }

  /**
   * Adds a device.
   *
   * @param override - Fields that replace the defaults.
   * @returns The device identifier.
   */
  async function addDevice(
    override: { code?: string; facility?: string; status?: 'active' | 'retired'; tenant?: string } = {},
  ): Promise<string> {
    return (
      await asGateway(() =>
        devices.create({
          tenant_id: override.tenant ?? tenantId,
          facility_id: override.facility ?? facilityId,
          code: override.code ?? 'LOBI-1',
          kind: 'fingerprint',
          name: [{ locale: 'id-ID', text: 'Mesin' }],
          status: override.status ?? 'active',
        }),
      )
    ).id
  }

  /**
   * Builds one event of a batch; the instant is five minutes before now.
   *
   * @param override - Fields that replace the defaults.
   * @returns The event.
   */
  function event(override: Partial<ClockEventInput> = {}): ClockEventInput {
    return {
      deviceCode: 'LOBI-1',
      deviceEventId: `ev-${new Types.ObjectId().toHexString()}`,
      userNumber: '1001',
      at: '2026-12-01T00:55:00Z',
      direction: 'in',
      ...override,
    }
  }

  /**
   * Sends a batch through the service as the gateway.
   *
   * @param batch - The events.
   * @param facility - Facility of the batch.
   * @returns The result.
   */
  function ingest(batch: ClockEventInput[], facility = facilityId) {
    return asGateway(() => service.ingest(tenantId, facility, { events: batch }))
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
    vi.useFakeTimers()
    vi.setSystemTime(now)
    events = new InMemoryClockEvents()
    devices = new InMemoryAttendanceDevices()
    enrolments = new InMemoryAttendanceEnrolments()
    employees = new InMemoryEmployees()
    facilities = new InMemoryFacilities()
    const logger = { log, warn, error, debug } as unknown as AppLogger
    service = new ClockEventService(
      events,
      devices,
      enrolments,
      employees,
      facilities,
      logger,
    )
    facilityId = await addFacility()
    employeeId = await addEmployee()
    deviceId = await addDevice()
    await asGateway(() =>
      enrolments.create({
        tenant_id: tenantId,
        employee_id: employeeId,
        facility_id: facilityId,
        user_number: '1001',
        status: 'active',
        ended_on: null,
      }),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('ingest', () => {
    it('stores an event for the enrolled employee, with only the user number, the instant and the origin', async () => {
      const sent = event({ deviceEventId: 'dev-1', userNumber: ' 1001 ' })
      const result = await ingest([sent])

      expect(result).toEqual({ stored: 1, duplicates: 0, unmatched: 0, refused: [] })
      const [stored] = await events.findByEmployeeBetween(
        tenantId,
        employeeId,
        new Date('2026-12-01T00:00:00Z'),
        new Date('2026-12-01T02:00:00Z'),
      )
      expect(stored).toMatchObject({
        tenant_id: tenantId,
        facility_id: facilityId,
        employee_id: employeeId,
        user_number: '1001',
        at: new Date('2026-12-01T00:55:00Z'),
        direction: 'in',
        source: { kind: 'device', device_id: deviceId, device_event_id: 'dev-1' },
        received_at: now,
      })
      const allowed = new Set([
        'id', 'tenant_id', 'schema_version', 'version', 'facility_id', 'employee_id', 'user_number',
        'at', 'direction', 'source', 'received_at', 'created_by', 'created_at', 'updated_at', 'deleted_at',
      ])
      expect(Object.keys(stored).filter((key) => !allowed.has(key))).toEqual([])
    })

    it('stores a batch sent twice once, and counts the repeats as duplicates (HR-ATT-002)', async () => {
      const batch = [event({ deviceEventId: 'a' }), event({ deviceEventId: 'b' })]
      expect(await ingest(batch)).toMatchObject({ stored: 2, duplicates: 0 })
      expect(await ingest(batch)).toMatchObject({ stored: 0, duplicates: 2, refused: [] })
      expect(await ingest([event({ deviceEventId: 'c' }), event({ deviceEventId: 'c' })])).toMatchObject({
        stored: 1,
        duplicates: 1,
      })
      expect((await events.findByEmployeeBetween(tenantId, employeeId, new Date(0), new Date('2027-01-01'))).length).toBe(3)
    })

    it('keeps an event with an unknown user number unmatched and never guesses (HR-ATT-003)', async () => {
      const result = await ingest([event({ userNumber: '9999' }), event({ userNumber: '1001' })])

      expect(result).toMatchObject({ stored: 2, unmatched: 1 })
      const unmatched = await events.findUnmatched(tenantId)
      expect(unmatched).toHaveLength(1)
      expect(unmatched[0]).toMatchObject({ employee_id: null, user_number: '9999', facility_id: facilityId })
    })

    it('does not match an ended enrolment, an enrolment of another facility or of another tenant', async () => {
      const ended = await addEmployee()
      const created = await asGateway(() =>
        enrolments.create({
          tenant_id: tenantId, employee_id: ended, facility_id: facilityId, user_number: '2002', status: 'active', ended_on: null,
        }),
      )
      await asGateway(() => enrolments.update(created.id, { status: 'ended', ended_on: '2026-11-30' }))
      const otherFacility = await addFacility()
      const elsewhere = await addEmployee()
      await asGateway(() =>
        enrolments.create({
          tenant_id: tenantId, employee_id: elsewhere, facility_id: otherFacility, user_number: '3003', status: 'active', ended_on: null,
        }),
      )
      await asGateway(() =>
        enrolments.create({
          tenant_id: otherTenantId, employee_id: new Types.ObjectId().toHexString(), facility_id: facilityId, user_number: '4004', status: 'active', ended_on: null,
        }),
      )

      const result = await ingest([event({ userNumber: '2002' }), event({ userNumber: '3003' }), event({ userNumber: '4004' })])
      expect(result).toMatchObject({ stored: 3, unmatched: 3 })
    })

    it('refuses one event at a time with its index, and stores the others', async () => {
      await addDevice({ code: 'OLD', status: 'retired' })
      const otherFacility = await addFacility()
      await addDevice({ code: 'ELSEWHERE', facility: otherFacility })
      const batch = [
        event(),
        event({ at: '2026-10-29T00:55:00Z' }), // 33 days old
        event({ at: '2026-12-01T01:06:00Z' }), // 6 minutes ahead
        event({ deviceCode: 'NOPE' }),
        event({ deviceCode: 'OLD' }),
        event({ deviceCode: 'ELSEWHERE' }),
        event({ at: 'yesterday' }),
        event({ userNumber: '   ' }),
        event({ deviceEventId: 'x'.repeat(65) }),
        event({ direction: 'sideways' as never }),
        event({ at: '2026-11-30T00:55:00Z' }), // a day old: accepted
      ]
      const result = await ingest(batch)

      expect(result.stored).toBe(2)
      expect(result.refused).toEqual([
        { index: 1, code: 'event_too_old' },
        { index: 2, code: 'event_in_future' },
        { index: 3, code: 'device_unknown' },
        { index: 4, code: 'device_unknown' },
        { index: 5, code: 'device_unknown' },
        { index: 6, code: 'invalid_event' },
        { index: 7, code: 'invalid_event' },
        { index: 8, code: 'invalid_event' },
        { index: 9, code: 'invalid_event' },
      ])
    })

    it('accepts the limits of a batch: 31 days old and 5 minutes ahead, and an offset instant', async () => {
      const result = await ingest([
        event({ at: '2026-11-01T01:00:00Z' }),
        event({ at: '2026-12-01T01:05:00Z' }),
        event({ at: '2026-12-01T07:55:00+07:00' }),
      ])
      expect(result).toMatchObject({ stored: 3, refused: [] })
    })

    it('reads a missing direction as unknown', async () => {
      await ingest([event({ direction: undefined })])
      const [stored] = await events.findUnmatched(tenantId)
      const [matched] = await events.findByEmployeeBetween(tenantId, employeeId, new Date(0), new Date('2027-01-01'))
      expect(stored).toBeUndefined()
      expect(matched.direction).toBe('unknown')
    })

    it('refuses an empty or oversized batch and a facility that is missing, foreign or malformed', async () => {
      const big = Array.from({ length: 501 }, () => event())
      expect(await rejection(() => ingest([]))).toMatchObject({ code: 'invalid_batch' })
      expect(await rejection(() => ingest(big))).toMatchObject({ code: 'invalid_batch' })
      expect(await rejection(() => ingest([event()], new Types.ObjectId().toHexString()))).toMatchObject({ code: 'facility_not_found' })
      expect(await rejection(() => ingest([event()], 'nope'))).toMatchObject({ code: 'facility_not_found' })
      const foreignFacility = await addFacility(otherTenantId)
      expect(await rejection(() => ingest([event()], foreignFacility))).toMatchObject({ code: 'facility_not_found' })
      expect((await ingest(Array.from({ length: 500 }, (_, index) => event({ deviceEventId: `b${index}` })))).stored).toBe(500)
    })

    it('does not use a device of another tenant', async () => {
      const foreignFacility = await addFacility(otherTenantId)
      await addDevice({ code: 'THEIRS', facility: foreignFacility, tenant: otherTenantId })
      const result = await ingest([event({ deviceCode: 'THEIRS' })])
      expect(result.refused).toEqual([{ index: 0, code: 'device_unknown' }])
    })

    it('logs one entry with counts only: no user numbers, instants or identifiers', async () => {
      await ingest([event({ deviceEventId: 'secret-ev', userNumber: '1001' }), event({ deviceCode: 'NOPE' })])

      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.calls[0][0]).toMatchObject({
        event: 'attendance_events_ingest',
        outcome: 'success',
        stored: 1,
        duplicates: 0,
        unmatched: 0,
        refused: 1,
      })
      for (const text of ['secret-ev', '1001', 'LOBI', '2026-12-01']) {
        expect(JSON.stringify([log, warn, error, debug].flatMap((spy) => spy.mock.calls))).not.toContain(text)
      }
    })
  })

  describe('unmatched events', () => {
    it('lists the unmatched events of the tenant, oldest first, with a facility filter, and writes no log', async () => {
      await ingest([event({ userNumber: '9001', deviceEventId: 'u1' })])
      vi.setSystemTime(new Date('2026-12-01T01:30:00Z'))
      await ingest([event({ userNumber: '9002', deviceEventId: 'u2' })])
      const otherFacility = await addFacility()
      await addDevice({ code: 'G1', facility: otherFacility })
      await ingest([event({ deviceCode: 'G1', userNumber: '9003', deviceEventId: 'u3' })], otherFacility)
      await ingest([event({ userNumber: '1001', deviceEventId: 'm1' })])
      await asGateway(() =>
        events.appendMany([
          {
            tenant_id: otherTenantId, facility_id: facilityId, employee_id: null, user_number: '9004', at: now, direction: 'in',
            source: { kind: 'device', device_id: deviceId, device_event_id: 'foreign' }, received_at: now,
          },
        ]),
      )
      vi.clearAllMocks()

      expect((await service.listUnmatched(tenantId, {})).map((item) => item.user_number)).toEqual(['9001', '9002', '9003'])
      expect((await service.listUnmatched(tenantId, { facilityId })).map((item) => item.user_number)).toEqual(['9001', '9002'])
      expect([log, warn, error, debug].flatMap((spy) => spy.mock.calls)).toEqual([])
    })
  })

  describe('resolve', () => {
    /**
     * Stores one unmatched event and returns it.
     *
     * @returns The event.
     */
    async function unmatched() {
      await ingest([event({ userNumber: '9001' })])
      return (await events.findUnmatched(tenantId))[0]
    }

    it('assigns an employee to an unmatched event and logs one entry without values', async () => {
      const target = await unmatched()
      const resolved = await asGateway(() =>
        service.resolve(tenantId, target.id, { employeeId, reason: 'Kartu baru' }),
      )

      expect(resolved).toMatchObject({ id: target.id, employee_id: employeeId, user_number: '9001' })
      expect(await events.findUnmatched(tenantId)).toEqual([])
      const entries = log.mock.calls.map((call) => call[0])
      expect(entries.at(-1)).toMatchObject({ event: 'attendance_event_resolve', outcome: 'success' })
      expect(JSON.stringify(log.mock.calls)).not.toContain('9001')
      expect(JSON.stringify(log.mock.calls)).not.toContain('Kartu baru')
    })

    it('answers 404 event_not_found for a missing, malformed and foreign event', async () => {
      const target = await unmatched()
      for (const [tenant, id] of [
        [tenantId, new Types.ObjectId().toHexString()],
        [tenantId, 'nope'],
        [otherTenantId, target.id],
      ]) {
        expect(
          await rejection(() => asGateway(() => service.resolve(tenant, id, { employeeId }))),
        ).toMatchObject({ code: 'event_not_found' })
      }
    })

    it('refuses an event that already has an employee (422 event_matched)', async () => {
      await ingest([event({ userNumber: '1001' })])
      const [matched] = await events.findByEmployeeBetween(tenantId, employeeId, new Date(0), new Date('2027-01-01'))
      expect(
        await rejection(() => asGateway(() => service.resolve(tenantId, matched.id, { employeeId }))),
      ).toMatchObject({ code: 'event_matched' })

      const target = await unmatched()
      await asGateway(() => service.resolve(tenantId, target.id, { employeeId }))
      expect(
        await rejection(() => asGateway(() => service.resolve(tenantId, target.id, { employeeId }))),
      ).toMatchObject({ code: 'event_matched' })
    })

    it('refuses an employee that is missing, foreign or malformed alike (422 employee_not_found)', async () => {
      const target = await unmatched()
      const { id: _id, ...base } = (await employees.findOne(employeeId))!
      const foreign = await asGateway(() => employees.create({ ...base, tenant_id: otherTenantId, employee_number: 'F1' }))
      for (const id of [new Types.ObjectId().toHexString(), foreign.id, 'nope']) {
        expect(
          await rejection(() => asGateway(() => service.resolve(tenantId, target.id, { employeeId: id }))),
        ).toMatchObject({ code: 'employee_not_found' })
      }
    })

    it('accepts an employee who has separated, because an old event may be resolved', async () => {
      const target = await unmatched()
      const gone = await addEmployee({ employment_status: 'separated' })
      expect(
        await asGateway(() => service.resolve(tenantId, target.id, { employeeId: gone })),
      ).toMatchObject({ employee_id: gone })
    })
  })
})
