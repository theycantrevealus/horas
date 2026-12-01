import { Types } from 'mongoose'
import { runWithRequestContext } from '@utility/logger/context'
import { type AppLogger } from '@utility/logger/service'
import { type ParameterService } from '../parameter/parameter.service'
import {
  InMemoryAttendanceDevices,
  InMemoryAttendanceEnrolments,
  InMemoryClockEvents,
  InMemoryFacilities,
  InMemoryHrImports,
} from '../testing/in-memory'
import { AttendanceImportService } from './attendance-import.service'

describe('AttendanceImportService', () => {
  const tenantId = new Types.ObjectId().toHexString()
  const otherTenantId = new Types.ObjectId().toHexString()
  const organizationId = new Types.ObjectId().toHexString()
  const employeeId = new Types.ObjectId().toHexString()
  const now = new Date('2026-12-01T01:00:00Z')
  const log = vi.fn()
  const warn = vi.fn()
  const error = vi.fn()
  const debug = vi.fn()
  let events: InMemoryClockEvents
  let devices: InMemoryAttendanceDevices
  let enrolments: InMemoryAttendanceEnrolments
  let facilities: InMemoryFacilities
  let imports: InMemoryHrImports
  let service: AttendanceImportService
  let limits: { rows: number; errors: number }
  let facilityId: string

  const header = 'user_number,at,direction,device_code'
  const good = `${header}\n1001,2026-11-30T00:55:00Z,in,LOBI-1\n1001,2026-11-30T08:05:00Z,out,\n9999,2026-11-30T00:56:00Z,,\n`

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
   * @param tenant - Tenant of the facility.
   * @returns The facility identifier.
   */
  async function addFacility(tenant = tenantId): Promise<string> {
    return (
      await asAdmin(() =>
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
   * Checks a file as the signed-in account.
   *
   * @param content - The file text.
   * @param facility - Facility of the file.
   * @returns The import record.
   */
  function check(content: unknown, facility = facilityId) {
    return asAdmin(() => service.importFile(tenantId, facility, { content }))
  }

  /**
   * Applies a file as the signed-in account.
   *
   * @param content - The file text.
   * @param checkId - The check of this file.
   * @param extra - Other input.
   * @returns The import record.
   */
  function apply(
    content: unknown,
    checkId: string | undefined,
    extra: { reason?: string } = {},
  ) {
    return asAdmin(() =>
      service.importFile(tenantId, facilityId, {
        content,
        apply: true,
        checkId,
        ...extra,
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

  /**
   * Reads every event of the tenant, in the order stored.
   *
   * @returns The events.
   */
  async function storedEvents() {
    const matched = await events.findByEmployeeBetween(tenantId, employeeId, new Date(0), new Date('2100-01-01'))
    const unmatched = await events.findUnmatched(tenantId)
    return [...matched, ...unmatched]
  }

  beforeEach(async () => {
    vi.resetAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(now)
    limits = { rows: 5000, errors: 500 }
    events = new InMemoryClockEvents()
    devices = new InMemoryAttendanceDevices()
    enrolments = new InMemoryAttendanceEnrolments()
    facilities = new InMemoryFacilities()
    imports = new InMemoryHrImports()
    const parameters = {
      resolve: async (_tenant: string, { key }: { key: string }) => ({
        value: key === 'IMPORT_MAX_ROWS' ? limits.rows : limits.errors,
      }),
    } as unknown as ParameterService
    const logger = { log, warn, error, debug } as unknown as AppLogger
    service = new AttendanceImportService(
      events,
      devices,
      enrolments,
      facilities,
      imports,
      parameters,
      { run: (work: () => Promise<unknown>) => work() } as never,
      logger,
    )
    facilityId = await addFacility()
    await asAdmin(() =>
      devices.create({
        tenant_id: tenantId,
        facility_id: facilityId,
        code: 'LOBI-1',
        kind: 'fingerprint',
        name: [{ locale: 'id-ID', text: 'Mesin' }],
        status: 'active',
      }),
    )
    await asAdmin(() =>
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

  describe('check', () => {
    it('records a validated import with its counts and the file hash, stores no event, and logs one entry without values', async () => {
      const result = await check(good)

      expect(result).toMatchObject({
        kind: 'clock_events',
        target: { facility_id: facilityId },
        file: { content_type: 'text/csv' },
        status: 'validated',
        counts: { rows: 3, valid: 3, invalid: 0, created: 3, updated: 0, skipped: 0 },
        errors: [],
        applied: null,
        failure: null,
      })
      expect(result.file.sha256).toMatch(/^[0-9a-f]{64}$/)
      expect(await storedEvents()).toEqual([])
      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.calls[0]?.[0]).toMatchObject({
        event: 'attendance_import_check',
        outcome: 'success',
        status: 'validated',
        rows: 3,
        created: 3,
      })
      const written = JSON.stringify([log.mock.calls, warn.mock.calls, error.mock.calls])
      for (const text of ['1001', '9999', '2026-11-30', 'LOBI']) {
        expect(written).not.toContain(text)
      }
    })

    it('records an invalid import with row errors as codes and zero created', async () => {
      const result = await check(`${header}\n,2026-11-30T00:55:00Z,in,\n1001,2026-11-30T00:55:00Z,in,NOPE\n1002,2026-11-30T00:55:00Z,in,\n`)

      expect(result).toMatchObject({
        status: 'invalid',
        counts: { rows: 3, valid: 1, invalid: 2, created: 0 },
        errors: [
          { row: 2, column: 'user_number', code: 'invalid_user_number' },
          { row: 3, column: 'device_code', code: 'device_unknown' },
        ],
      })
      expect(JSON.stringify(result)).not.toContain('NOPE')
    })

    it('names only the active devices of this facility as known', async () => {
      const other = await addFacility()
      await asAdmin(() =>
        devices.create({ tenant_id: tenantId, facility_id: other, code: 'ELSE', kind: 'card', name: [{ locale: 'en', text: 'X' }], status: 'active' }),
      )
      await asAdmin(() =>
        devices.create({ tenant_id: tenantId, facility_id: facilityId, code: 'OLD', kind: 'card', name: [{ locale: 'en', text: 'X' }], status: 'retired' }),
      )
      const result = await check(`${header}\n1,2026-11-30T00:55:00Z,in,ELSE\n1,2026-11-30T00:56:00Z,in,OLD\n`)
      expect(result.errors.map((item) => item.code)).toEqual(['device_unknown', 'device_unknown'])
    })

    it('keeps at most IMPORT_MAX_ERRORS row errors and counts every invalid row', async () => {
      limits.errors = 2
      const rows = Array.from({ length: 5 }, () => 'x,nope,in,').join('\n')
      const result = await check(`${header}\n${rows}\n`)
      expect(result.errors).toHaveLength(2)
      expect(result.counts.invalid).toBe(5)
    })

    it.each([
      ['csv_required', { not: 'text' }],
      ['csv_required', undefined],
      ['empty_file', ''],
      ['invalid_encoding', `${header}\n1,2026-11-30T00:55:00Z,in,Ta�hun\n`],
      ['invalid_csv', `${header}\n1,2026-11-30T00:55:00Z\n`],
      ['invalid_header', 'user_number\n1\n'],
      ['invalid_header', 'user_number,at,photo\n1,2026-11-30T00:55:00Z,x\n'],
      ['no_rows', `${header}\n`],
    ])('refuses an unreadable file with %s and records nothing', async (code, content) => {
      expect(await rejection(() => check(content))).toMatchObject({ code })
      expect(await imports.findByFilter(tenantId)).toEqual([])
      expect(warn.mock.calls[0]?.[0]).toMatchObject({ event: 'attendance_import_check', outcome: 'failure', code })
    })

    it('refuses a file with more rows than IMPORT_MAX_ROWS', async () => {
      limits.rows = 2
      const rows = ['1', '2', '3'].map((n) => `${n},2026-11-30T00:55:00Z,in,`).join('\n')
      expect(await rejection(() => check(`${header}\n${rows}\n`))).toMatchObject({ code: 'too_many_rows' })
    })

    it('answers facility_not_found for a missing, foreign and malformed facility', async () => {
      const foreign = await addFacility(otherTenantId)
      for (const id of [foreign, new Types.ObjectId().toHexString(), 'bad']) {
        expect(await rejection(() => check(good, id))).toMatchObject({ code: 'facility_not_found' })
      }
    })

    it('refuses to record without an acting account', async () => {
      expect(await rejection(() => service.importFile(tenantId, facilityId, { content: good }))).toMatchObject({ code: 'actor_required' })
    })
  })

  describe('apply', () => {
    it('stores the checked events as imported, matches them by enrolment, marks the import applied and logs one entry without values', async () => {
      const checked = await check(good)

      const applied = await apply(good, checked.id, { reason: 'Alasan Rahasia' })

      expect(applied).toMatchObject({
        id: checked.id,
        status: 'applied',
        counts: { rows: 3, valid: 3, invalid: 0, created: 3, updated: 0, skipped: 0 },
      })
      expect(applied.applied?.by).toMatchObject({ account_id: 'a1' })
      const stored = await storedEvents()
      expect(stored).toHaveLength(3)
      expect(stored.every((item) => item.source.kind === 'import' && item.source.import_id === checked.id)).toBe(true)
      expect(stored.filter((item) => item.employee_id === employeeId).map((item) => item.direction).sort()).toEqual(['in', 'out'])
      expect(stored.filter((item) => item.employee_id === null)).toMatchObject([{ user_number: '9999', direction: 'unknown' }])
      expect(stored.every((item) => item.received_at.getTime() === now.getTime() && item.facility_id === facilityId)).toBe(true)
      expect(log.mock.calls.at(-1)?.[0]).toMatchObject({ event: 'attendance_import_apply', outcome: 'success', status: 'applied', created: 3 })
      const written = JSON.stringify([log.mock.calls, warn.mock.calls, error.mock.calls])
      for (const text of ['1001', '9999', 'Alasan Rahasia']) {
        expect(written).not.toContain(text)
      }
    })

    it('needs the id of a check', async () => {
      expect(await rejection(() => apply(good, undefined))).toMatchObject({ code: 'check_required' })
    })

    it('refuses a check that is missing, malformed, foreign, of another facility, invalid, cancelled or already applied', async () => {
      const valid = await check(good)
      const invalid = await check(`${header}\n,2026-11-30T00:55:00Z,in,\n`)
      const elsewhere = await addFacility()
      const ofElsewhere = await check(good, elsewhere)
      const foreignFacility = await addFacility(otherTenantId)
      const foreign = await asAdmin(() => service.importFile(otherTenantId, foreignFacility, { content: good }))
      const cancelled = await check(`${good}1003,2026-11-30T01:00:00Z,in,\n`)
      await asAdmin(() => imports.update(cancelled.id, { status: 'cancelled' }))
      await apply(good, valid.id)

      for (const checkId of [new Types.ObjectId().toHexString(), 'bad', foreign.id, ofElsewhere.id, invalid.id, cancelled.id, valid.id]) {
        expect(await rejection(() => apply(good, checkId))).toMatchObject({ code: 'check_not_valid' })
      }
    })

    it('refuses a file that is not the one checked', async () => {
      const checked = await check(good)
      expect(await rejection(() => apply(`${good}1003,2026-11-30T01:00:00Z,in,\n`, checked.id))).toMatchObject({ code: 'check_mismatch' })
      expect(await storedEvents()).toEqual([])
    })

    it('refuses the same file a second time in a facility (409 import_already_applied)', async () => {
      const first = await check(good)
      await apply(good, first.id)
      const second = await check(good)

      const rejected = await rejection(() => apply(good, second.id))

      expect(rejected).toMatchObject({ code: 'import_already_applied' })
      expect(await storedEvents()).toHaveLength(3)
    })

    it('stores nothing when the file is no longer valid when applied', async () => {
      const checked = await check(good)
      const device = (await devices.findByCode(tenantId, facilityId, 'LOBI-1'))!
      await asAdmin(() => devices.update(device.id, { status: 'retired' }))

      expect(await rejection(() => apply(good, checked.id))).toMatchObject({ code: 'check_not_valid' })
      expect(await storedEvents()).toEqual([])
      expect((await imports.findOne(checked.id))?.status).toBe('validated')
    })

    it('refuses to apply without an acting account', async () => {
      const checked = await check(good)
      expect(
        await rejection(() => service.importFile(tenantId, facilityId, { content: good, apply: true, checkId: checked.id })),
      ).toMatchObject({ code: 'actor_required' })
    })
  })
})
