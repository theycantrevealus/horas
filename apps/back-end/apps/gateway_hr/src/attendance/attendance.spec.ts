import { Logger } from '@nestjs/common'
import { Types } from 'mongoose'
import { PERMISSIONS } from '@identity/permission'
import { createHrGateway, type HrGateway } from '../testing/hr-gateway'
import {
  createInMemoryWorkforce,
  type InMemoryWorkforce,
} from '../testing/in-memory-workforce'
import { AttendanceManagementModule } from './attendance-management.module'

describe('attendance clock event endpoints (in-memory repositories)', () => {
  const workforce: InMemoryWorkforce = createInMemoryWorkforce()
  let gateway: HrGateway
  let call: HrGateway['call']
  let callRaw: HrGateway['callRaw']
  let gatewayToken: string
  let hrToken: string
  let readerToken: string
  let otherTenantToken: string
  let tenantId: string
  let otherTenantId: string
  let facilityId: string
  let otherFacilityId: string
  let employeeId: string

  /**
   * Returns an event instant a given number of minutes before now, as an ISO text.
   *
   * @param minutes - Minutes before now.
   * @returns The instant.
   */
  function ago(minutes: number): string {
    return new Date(Date.now() - minutes * 60_000).toISOString()
  }

  /**
   * Builds one event of a batch.
   *
   * @param override - Fields that replace the defaults.
   * @returns The event.
   */
  function event(override: object = {}) {
    return {
      deviceCode: 'LOBI-1',
      deviceEventId: `ev-${new Types.ObjectId().toHexString()}`,
      userNumber: '1001',
      at: ago(5),
      direction: 'in',
      ...override,
    }
  }

  /**
   * Sends a batch as the device gateway.
   *
   * @param events - The events.
   * @param override - Fields of the body that replace the defaults.
   * @returns The reply.
   */
  function ingest(events: object[], override: object = {}) {
    return call('POST', '/v1/attendance/events', gatewayToken, { facilityId, events, ...override })
  }

  /**
   * Sends a CSV file to the import route as HR.
   *
   * @param text - The file.
   * @param query - Query string without the question mark and without the facility.
   * @param token - Token to use; HR's by default.
   * @returns The reply.
   */
  function upload(text: string, query = '', token = hrToken) {
    return callRaw('POST', `/v1/attendance/imports?facilityId=${facilityId}${query ? `&${query}` : ''}`, token, text, 'text/csv')
  }

  /**
   * Adds an employee of a tenant straight to the repository.
   *
   * @param tenant - Tenant of the employee.
   * @returns The employee identifier.
   */
  async function addEmployee(tenant: string): Promise<string> {
    return (
      await workforce.employees.create({
        tenant_id: tenant,
        employee_number: `E${new Types.ObjectId().toHexString()}`,
        name: { use: 'official', text: 'Siti', given: [], prefix: [], suffix: [] },
        other_names: [],
        display_name: 'Siti',
        administrative_gender: null,
        workforce_category: { system: 'id.workforce-category', code: 'tenaga_keperawatan' },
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
      })
    ).id
  }

  /**
   * Captures every entry the application writes through Nest's logger.
   *
   * @returns The entries and a function that restores the logger.
   */
  function captureLogs(): {
    written: Record<string, unknown>[]
    restore: () => void
  } {
    const written: Record<string, unknown>[] = []
    const spies = (['log', 'warn', 'error', 'debug', 'verbose'] as const).map((level) =>
      vi.spyOn(Logger.prototype, level).mockImplementation((entry: unknown) => {
        if (typeof entry === 'object' && entry !== null) {
          written.push(entry as Record<string, unknown>)
        }
      }),
    )
    return { written, restore: () => spies.forEach((spy) => spy.mockRestore()) }
  }

  beforeAll(async () => {
    gateway = await createHrGateway({
      modules: [AttendanceManagementModule],
      ...workforce.options,
    })
    call = gateway.call
    callRaw = gateway.callRaw
    ;({ tenantId, otherTenantId } = gateway)
    gatewayToken = await gateway.seedAndLogin(tenantId, 'device-gateway', [PERMISSIONS.WORKFORCE_ATTENDANCE_INGEST])
    hrToken = await gateway.seedAndLogin(tenantId, 'hr', [
      PERMISSIONS.WORKFORCE_ATTENDANCE_IMPORT,
      PERMISSIONS.WORKFORCE_ATTENDANCE_READ,
      PERMISSIONS.WORKFORCE_ATTENDANCE_RESOLVE,
    ])
    readerToken = await gateway.seedAndLogin(tenantId, 'reader', [PERMISSIONS.WORKFORCE_ATTENDANCE_READ])
    otherTenantToken = await gateway.seedAndLogin(otherTenantId, 'other', [
      PERMISSIONS.WORKFORCE_ATTENDANCE_INGEST,
      PERMISSIONS.WORKFORCE_ATTENDANCE_IMPORT,
      PERMISSIONS.WORKFORCE_ATTENDANCE_READ,
      PERMISSIONS.WORKFORCE_ATTENDANCE_RESOLVE,
    ])
    const organizationId = new Types.ObjectId().toHexString()
    const makeFacility = async (code: string, tenant = tenantId) =>
      (
        await workforce.facilities.create({
          tenant_id: tenant,
          organization_id: organizationId,
          code,
          name: [{ locale: 'en', text: 'RS' }],
          address: null,
          timezone: 'Asia/Jakarta',
          holiday_calendar_codes: [],
          external_ids: [],
          status: 'active',
        })
      ).id
    facilityId = await makeFacility('rs-sehat')
    otherFacilityId = await makeFacility('rs-lain')
    employeeId = await addEmployee(tenantId)
    await workforce.attendanceDevices.create({
      tenant_id: tenantId,
      facility_id: facilityId,
      code: 'LOBI-1',
      kind: 'fingerprint',
      name: [{ locale: 'id-ID', text: 'Mesin' }],
      status: 'active',
    })
    await workforce.attendanceEnrolments.create({
      tenant_id: tenantId,
      employee_id: employeeId,
      facility_id: facilityId,
      user_number: '1001',
      status: 'active',
      ended_on: null,
    })
  })

  afterAll(async () => {
    await gateway.close()
  })

  it('refuses every route without a token (401) and each route without its permission (403)', async () => {
    const id = new Types.ObjectId().toHexString()
    const routes: ['GET' | 'POST', string, object | undefined, string][] = [
      ['POST', '/v1/attendance/events', { facilityId, events: [] }, gatewayToken],
      ['GET', '/v1/attendance/unmatched-events', undefined, readerToken],
      ['POST', `/v1/attendance/unmatched-events/${id}/resolve`, { employeeId }, hrToken],
    ]
    for (const [method, url, payload] of routes) {
      expect((await call(method, url, undefined, payload)).status).toBe(401)
    }
    expect((await callRaw('POST', `/v1/attendance/imports?facilityId=${facilityId}`, undefined, 'a', 'text/csv')).status).toBe(401)
    // The reader may only read; the gateway account may only ingest; HR may not ingest.
    expect((await call('POST', '/v1/attendance/events', readerToken, { facilityId, events: [event()] })).status).toBe(403)
    expect((await call('POST', '/v1/attendance/events', hrToken, { facilityId, events: [event()] })).status).toBe(403)
    expect((await call('GET', '/v1/attendance/unmatched-events', gatewayToken)).status).toBe(403)
    expect((await call('POST', `/v1/attendance/unmatched-events/${id}/resolve`, readerToken, { employeeId })).status).toBe(403)
    expect((await upload('a', '', readerToken)).status).toBe(403)
    expect((await call('GET', '/v1/attendance/unmatched-events', readerToken)).status).toBe(200)
  })

  it('stores a batch, answers duplicates on a resend, and keeps an unknown user number unmatched', async () => {
    const batch = [event({ deviceEventId: 'a1' }), event({ deviceEventId: 'a2', userNumber: '7777' })]

    const first = await ingest(batch)
    expect(first.status).toBe(201)
    expect(first.body).toEqual({ stored: 2, duplicates: 0, unmatched: 1, refused: [] })
    const again = await ingest(batch)
    expect(again.status).toBe(201)
    expect(again.body).toEqual({ stored: 0, duplicates: 2, unmatched: 0, refused: [] })

    const unmatched = await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}`, readerToken)
    expect(unmatched.status).toBe(200)
    const list = unmatched.body as Record<string, any>[]
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ tenant_id: tenantId, facility_id: facilityId, employee_id: null, user_number: '7777', direction: 'in' })
    expect(list[0]).not.toHaveProperty('_id')
  })

  it('refuses a bad event on its own and stores the rest', async () => {
    const reply = await ingest([event(), event({ deviceCode: 'NOPE' }), event({ at: ago(60 * 24 * 40) })])

    expect(reply.status).toBe(201)
    expect(reply.body).toMatchObject({
      stored: 1,
      refused: [
        { index: 1, code: 'device_unknown' },
        { index: 2, code: 'event_too_old' },
      ],
    })
  })

  it('refuses a body with a field no clock may send, such as a fingerprint template or a location (400)', async () => {
    expect((await ingest([event({ fingerprintTemplate: 'AAAA' })])).status).toBe(400)
    expect((await ingest([event({ latitude: -6.2, longitude: 106.8 })])).status).toBe(400)
    expect((await ingest([event()], { location: 'Jakarta' })).status).toBe(400)
    expect((await call('GET', '/v1/attendance/unmatched-events', readerToken)).status).toBe(200)
  })

  it('answers 422 for an empty or oversized batch and an unknown facility, and 400 for a bad shape', async () => {
    expect((await ingest([])).body).toMatchObject({ code: 'invalid_batch' })
    expect((await ingest(Array.from({ length: 501 }, () => event()))).body).toMatchObject({ code: 'invalid_batch' })
    expect((await ingest([event()], { facilityId: new Types.ObjectId().toHexString() })).body).toMatchObject({ code: 'facility_not_found' })
    expect((await call('POST', '/v1/attendance/events', otherTenantToken, { facilityId, events: [event()] })).body).toMatchObject({ code: 'facility_not_found' })
    expect((await ingest([event()], { facilityId: 'bad' })).status).toBe(400)
    expect((await call('POST', '/v1/attendance/events', gatewayToken, { facilityId })).status).toBe(400)
    expect((await ingest('nope' as never)).status).toBe(400)
    expect((await call('POST', '/v1/attendance/events', gatewayToken, {})).status).toBe(400)
  })

  it('resolves an unmatched event for an employee, once, and hides it from the tenant next door', async () => {
    await ingest([event({ userNumber: '8001', deviceEventId: 'r1' })])
    const listed = await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)
    const target = (listed.body as Record<string, any>[]).find((item) => item.user_number === '8001')!
    const other = await call('GET', '/v1/attendance/unmatched-events', otherTenantToken)
    expect(other.body).toEqual([])

    expect((await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, otherTenantToken, { employeeId })).status).toBe(404)
    const resolved = await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, { employeeId, reason: 'Kartu baru' })
    expect(resolved.status).toBe(201)
    expect(resolved.body).toMatchObject({ id: target.id, employee_id: employeeId, user_number: '8001' })
    const again = await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, { employeeId })
    expect(again.status).toBe(422)
    expect(again.body).toMatchObject({ code: 'event_matched' })
    const left = await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)
    expect((left.body as { user_number: string }[]).map((item) => item.user_number)).not.toContain('8001')
  })

  it('answers 404 for a missing or malformed event and 422 for an employee that is not found', async () => {
    await ingest([event({ userNumber: '8002', deviceEventId: 'r2' })])
    const target = ((await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)).body as Record<string, any>[]).find((item) => item.user_number === '8002')!
    for (const id of [new Types.ObjectId().toHexString(), 'bad']) {
      expect((await call('POST', `/v1/attendance/unmatched-events/${id}/resolve`, hrToken, { employeeId })).body).toMatchObject({ code: 'event_not_found' })
    }
    const foreignEmployee = await addEmployee(otherTenantId)
    for (const id of [new Types.ObjectId().toHexString(), foreignEmployee]) {
      expect((await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, { employeeId: id })).body).toMatchObject({ code: 'employee_not_found' })
    }
    expect((await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, { employeeId: 'bad' })).status).toBe(400)
    expect((await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, {})).status).toBe(400)
  })

  describe('CSV import', () => {
    const header = 'user_number,at,direction,device_code'
    const file = `${header}\n1001,2026-11-30T00:55:00Z,in,LOBI-1\n1001,2026-11-30T08:05:00Z,out,\n6006,2026-11-30T00:56:00Z,,\n`

    it('checks a file, then applies it by sending the same file with the check id', async () => {
      const checked = await upload(file)
      expect(checked.status).toBe(201)
      const record = checked.body as Record<string, any>
      expect(record).toMatchObject({
        kind: 'clock_events',
        target: { facility_id: facilityId },
        status: 'validated',
        counts: { rows: 3, valid: 3, invalid: 0, created: 3, updated: 0, skipped: 0 },
        errors: [],
      })
      expect(record).not.toHaveProperty('_id')
      const before = (await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)).body as { user_number: string }[]
      expect(before.map((item) => item.user_number)).not.toContain('6006')

      const applied = await upload(file, `apply=true&checkId=${record.id}&reason=Isi%20ulang`)
      expect(applied.status).toBe(201)
      expect(applied.body).toMatchObject({ id: record.id, status: 'applied', counts: { created: 3 } })
      const after = (await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)).body as { user_number: string }[]
      expect(after.map((item) => item.user_number)).toContain('6006')
      const again = await upload(file, `apply=true&checkId=${record.id}`)
      expect(again.status).toBe(422)
      expect(again.body).toMatchObject({ code: 'check_not_valid' })
    })

    it('records an invalid file with row errors as codes, never cell values', async () => {
      const reply = await upload(`${header}\n,2026-11-30T00:55:00Z,in,\n2002,yesterday,in,\n`)

      expect(reply.status).toBe(201)
      expect(reply.body).toMatchObject({
        status: 'invalid',
        counts: { rows: 2, valid: 0, invalid: 2, created: 0 },
        errors: [
          { row: 2, column: 'user_number', code: 'invalid_user_number' },
          { row: 3, column: 'at', code: 'invalid_at' },
        ],
      })
      expect(JSON.stringify(reply.body)).not.toContain('yesterday')
    })

    it('answers 422 for a file that cannot be read, 415 for another content type and 400 for a bad query', async () => {
      expect((await upload('')).body).toMatchObject({ code: 'empty_file' })
      expect((await upload('user_number\n1\n')).body).toMatchObject({ code: 'invalid_header' })
      expect((await upload(`${header}\n`)).body).toMatchObject({ code: 'no_rows' })
      expect((await callRaw('POST', `/v1/attendance/imports?facilityId=${facilityId}`, hrToken, 'x', 'application/octet-stream')).status).toBe(415)
      expect((await callRaw('POST', '/v1/attendance/imports', hrToken, file, 'text/csv')).status).toBe(400)
      expect((await callRaw('POST', '/v1/attendance/imports?facilityId=bad', hrToken, file, 'text/csv')).status).toBe(400)
      expect((await upload(file, 'checkId=bad')).status).toBe(400)
      expect((await upload(file, 'apply=maybe')).status).toBe(400)
      expect((await callRaw('POST', `/v1/attendance/imports?facilityId=${otherFacilityId}`, otherTenantToken, file, 'text/csv')).body).toMatchObject({ code: 'facility_not_found' })
    })
  })

  it('validates the list query: 400 for bad limits and ids', async () => {
    for (const query of ['limit=0', 'limit=101', 'offset=-1', 'facilityId=bad']) {
      expect((await call('GET', `/v1/attendance/unmatched-events?${query}`, readerToken)).status).toBe(400)
    }
  })

  it('writes no log entry when data is only read, except the access log of the request', async () => {
    const { written, restore } = captureLogs()
    try {
      const replies = [
        await call('GET', '/v1/attendance/unmatched-events', readerToken),
        await call('GET', '/v1/attendance/unmatched-events?facilityId=bad', readerToken),
      ]
      expect(replies.map((reply) => reply.status)).toEqual([200, 400])
      await vi.waitFor(() =>
        expect(written.filter((entry) => entry.event === 'http_request')).toHaveLength(replies.length),
      )

      expect(written.filter((entry) => entry.event !== 'http_request')).toEqual([])
    } finally {
      restore()
    }
  })

  it('logs one entry per write, with counts only: no user numbers, instants, device codes or reasons', async () => {
    const { written, restore } = captureLogs()
    try {
      await ingest([event({ deviceEventId: 'log-1', userNumber: 'NOMOR-LOG-9' })])
      const listed = (await call('GET', `/v1/attendance/unmatched-events?facilityId=${facilityId}&limit=100`, hrToken)).body as Record<string, any>[]
      const target = listed.find((item) => item.user_number === 'NOMOR-LOG-9')!
      await call('POST', `/v1/attendance/unmatched-events/${target.id}/resolve`, hrToken, { employeeId, reason: 'Alasan Rahasia' })
      await upload(`${header2()}\n5005,2026-11-29T00:55:00Z,in,LOBI-1\n`, 'reason=Alasan%20Cek')
      await vi.waitFor(() =>
        expect(written.filter((entry) => entry.event === 'http_request')).toHaveLength(4),
      )

      expect(written.filter((entry) => entry.event !== 'http_request').map((entry) => entry.event)).toEqual([
        'attendance_events_ingest',
        'attendance_event_resolve',
        'attendance_import_check',
      ])
      for (const text of ['NOMOR-LOG-9', 'LOBI-1', 'log-1', 'Alasan Rahasia', 'Alasan Cek', '5005']) {
        expect(JSON.stringify(written)).not.toContain(text)
      }
    } finally {
      restore()
    }
  })

  /**
   * @returns The header of a clock event file.
   */
  function header2(): string {
    return 'user_number,at,direction,device_code'
  }
})
