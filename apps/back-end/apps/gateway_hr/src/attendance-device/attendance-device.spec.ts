import { Logger } from '@nestjs/common'
import { Types } from 'mongoose'
import { PERMISSIONS } from '@identity/permission'
import { createHrGateway, type HrGateway } from '../testing/hr-gateway'
import {
  createInMemoryWorkforce,
  type InMemoryWorkforce,
} from '../testing/in-memory-workforce'
import { AttendanceDeviceManagementModule } from './attendance-device-management.module'

describe('attendance device and enrolment endpoints (in-memory repositories)', () => {
  const workforce: InMemoryWorkforce = createInMemoryWorkforce()
  let gateway: HrGateway
  let call: HrGateway['call']
  let writerToken: string
  let readerToken: string
  let otherTenantToken: string
  let tenantId: string
  let otherTenantId: string
  let facilityId: string
  let otherFacilityId: string
  let employeeId: string
  const name = [{ locale: 'id-ID', text: 'Mesin lobi' }]

  /**
   * Defines a device through the API as the writer.
   *
   * @param override - Fields that replace the defaults.
   * @returns The reply.
   */
  function define(override: object = {}) {
    return call('POST', '/v1/attendance-devices', writerToken, {
      facilityId,
      code: 'LOBI-1',
      kind: 'fingerprint',
      name,
      ...override,
    })
  }

  /**
   * Enrols an employee through the API as the writer.
   *
   * @param override - Fields that replace the defaults.
   * @returns The reply.
   */
  function enrol(override: object = {}) {
    return call('POST', '/v1/attendance-enrolments', writerToken, {
      employeeId,
      facilityId,
      userNumber: '1001',
      ...override,
    })
  }

  /**
   * Adds an employee of a tenant straight to the repository.
   *
   * @param tenant - Tenant of the employee.
   * @param status - Employment status.
   * @returns The employee identifier.
   */
  async function addEmployee(
    tenant: string,
    status: 'active' | 'separated' = 'active',
  ): Promise<string> {
    return (
      await workforce.employees.create({
        tenant_id: tenant,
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
        employment_status: status,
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
    const spies = (['log', 'warn', 'error', 'debug', 'verbose'] as const).map(
      (level) =>
        vi
          .spyOn(Logger.prototype, level)
          .mockImplementation((entry: unknown) => {
            if (typeof entry === 'object' && entry !== null) {
              written.push(entry as Record<string, unknown>)
            }
          }),
    )
    return { written, restore: () => spies.forEach((spy) => spy.mockRestore()) }
  }

  beforeAll(async () => {
    gateway = await createHrGateway({
      modules: [AttendanceDeviceManagementModule],
      ...workforce.options,
    })
    call = gateway.call
    ;({ tenantId, otherTenantId } = gateway)
    writerToken = await gateway.seedAndLogin(tenantId, 'writer', [
      PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_READ,
      PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE,
    ])
    readerToken = await gateway.seedAndLogin(tenantId, 'reader', [
      PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_READ,
    ])
    otherTenantToken = await gateway.seedAndLogin(otherTenantId, 'other', [
      PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_READ,
      PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE,
    ])
    const organizationId = new Types.ObjectId().toHexString()
    const makeFacility = async (code: string) =>
      (
        await workforce.facilities.create({
          tenant_id: tenantId,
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
  })

  afterAll(async () => {
    await gateway.close()
  })

  it('refuses every route without a token (401) and the writes without the write permission (403)', async () => {
    const id = new Types.ObjectId().toHexString()
    const routes: ['GET' | 'POST' | 'PATCH', string, object | undefined][] = [
      ['GET', '/v1/attendance-devices', undefined],
      ['POST', '/v1/attendance-devices', {}],
      ['PATCH', `/v1/attendance-devices/${id}`, {}],
      ['POST', `/v1/attendance-devices/${id}/retire`, {}],
      ['GET', '/v1/attendance-enrolments', undefined],
      ['POST', '/v1/attendance-enrolments', {}],
      ['POST', `/v1/attendance-enrolments/${id}/end`, {}],
    ]
    for (const [method, url, payload] of routes) {
      expect((await call(method, url, undefined, payload)).status).toBe(401)
    }
    for (const [method, url, payload] of routes.filter(([method]) => method !== 'GET')) {
      expect((await call(method, url, readerToken, payload)).status).toBe(403)
    }
    expect((await call('GET', '/v1/attendance-devices', readerToken)).status).toBe(200)
    expect((await call('GET', '/v1/attendance-enrolments', readerToken)).status).toBe(200)
  })

  it('defines a device, lists it with filters, edits it and retires it', async () => {
    const created = await define({ code: ' lobi-1 ', reason: 'Baru' })

    expect(created.status).toBe(201)
    const body = created.body as Record<string, any>
    expect(body).toMatchObject({
      tenant_id: tenantId,
      facility_id: facilityId,
      code: 'LOBI-1',
      kind: 'fingerprint',
      name,
      status: 'active',
    })
    expect(body).not.toHaveProperty('_id')
    await define({ code: 'GUDANG', kind: 'card' })
    await define({ facilityId: otherFacilityId, code: 'E' })

    const all = await call('GET', `/v1/attendance-devices?facilityId=${facilityId}`, readerToken)
    expect((all.body as { code: string }[]).map((device) => device.code)).toEqual(['GUDANG', 'LOBI-1'])
    const byKind = await call('GET', `/v1/attendance-devices?facilityId=${facilityId}&kind=card`, readerToken)
    expect((byKind.body as { code: string }[]).map((device) => device.code)).toEqual(['GUDANG'])

    const edited = await call('PATCH', `/v1/attendance-devices/${body.id}`, writerToken, { kind: 'face', version: body.version })
    expect(edited.status).toBe(200)
    expect(edited.body).toMatchObject({ code: 'LOBI-1', kind: 'face' })
    const retired = await call('POST', `/v1/attendance-devices/${body.id}/retire`, writerToken, {})
    expect(retired.status).toBe(201)
    expect(retired.body).toMatchObject({ status: 'retired' })
    const list = await call('GET', `/v1/attendance-devices?facilityId=${facilityId}&status=retired`, readerToken)
    expect((list.body as { code: string }[]).map((device) => device.code)).toEqual(['LOBI-1'])
    const again = await call('POST', `/v1/attendance-devices/${body.id}/retire`, writerToken, {})
    expect(again.status).toBe(422)
    expect(again.body).toMatchObject({ code: 'device_retired' })
    expect((await call('PATCH', `/v1/attendance-devices/${body.id}`, writerToken, { kind: 'card' })).body).toMatchObject({ code: 'device_retired' })
  })

  it('answers 404 for a missing, malformed or foreign device id', async () => {
    const created = (await define({ code: 'Q' })).body as Record<string, any>
    const unknown = new Types.ObjectId().toHexString()
    for (const id of [unknown, 'bad']) {
      expect((await call('PATCH', `/v1/attendance-devices/${id}`, writerToken, { kind: 'card' })).body).toMatchObject({ code: 'device_not_found' })
      expect((await call('POST', `/v1/attendance-devices/${id}/retire`, writerToken, {})).body).toMatchObject({ code: 'device_not_found' })
    }
    expect((await call('PATCH', `/v1/attendance-devices/${created.id}`, otherTenantToken, { kind: 'card' })).status).toBe(404)
    expect((await call('POST', `/v1/attendance-devices/${created.id}/retire`, otherTenantToken, {})).status).toBe(404)
    const own = await call('GET', '/v1/attendance-devices?limit=100', otherTenantToken)
    expect((own.body as { code: string }[]).map((device) => device.code)).not.toContain('Q')
  })

  it('answers 409 for a code that exists and a stale version, and 422 for the business rules', async () => {
    const created = (await define({ code: 'R' })).body as Record<string, any>

    const duplicate = await define({ code: 'r' })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body).toMatchObject({ code: 'device_exists' })
    const stale = await call('PATCH', `/v1/attendance-devices/${created.id}`, writerToken, { kind: 'card', version: created.version + 5 })
    expect(stale.status).toBe(409)
    expect(stale.body).toMatchObject({ code: 'stale_version' })

    expect((await define({ code: 'bad code' })).body).toMatchObject({ code: 'invalid_code' })
    expect((await define({ code: 'T1', name: [] })).body).toMatchObject({ code: 'invalid_name' })
    expect((await define({ code: 'T2', facilityId: new Types.ObjectId().toHexString() })).body).toMatchObject({ code: 'facility_not_found' })
    expect((await call('PATCH', `/v1/attendance-devices/${created.id}`, writerToken, {})).body).toMatchObject({ code: 'empty_update' })
  })

  it('validates the device request: 400 for shape, and list limits', async () => {
    expect((await call('POST', '/v1/attendance-devices', writerToken, {})).status).toBe(400)
    expect((await define({ facilityId: 'bad' })).status).toBe(400)
    expect((await define({ kind: 'retina' })).status).toBe(400)
    expect((await define({ code: 7 })).status).toBe(400)
    expect((await define({ name: [{ locale: 1 }] })).status).toBe(400)
    expect((await call('PATCH', `/v1/attendance-devices/${new Types.ObjectId().toHexString()}`, writerToken, { version: -1 })).status).toBe(400)
    for (const query of ['limit=0', 'limit=101', 'offset=-1', 'status=gone', 'kind=retina', 'facilityId=bad']) {
      expect((await call('GET', `/v1/attendance-devices?${query}`, readerToken)).status).toBe(400)
    }
  })

  it('enrols an employee, lists the enrolments with filters and ends one', async () => {
    const created = await enrol({ userNumber: ' 1001 ', reason: 'Baru' })

    expect(created.status).toBe(201)
    const body = created.body as Record<string, any>
    expect(body).toMatchObject({
      tenant_id: tenantId,
      employee_id: employeeId,
      facility_id: facilityId,
      user_number: '1001',
      status: 'active',
      ended_on: null,
    })
    expect(body).not.toHaveProperty('_id')
    const second = await addEmployee(tenantId)
    await enrol({ employeeId: second, userNumber: '0007' })
    await enrol({ employeeId, facilityId: otherFacilityId, userNumber: '1001' })

    const all = await call('GET', `/v1/attendance-enrolments?facilityId=${facilityId}`, readerToken)
    expect((all.body as { user_number: string }[]).map((item) => item.user_number)).toEqual(['0007', '1001'])
    const mine = await call('GET', `/v1/attendance-enrolments?employeeId=${employeeId}`, readerToken)
    expect((mine.body as unknown[]).length).toBe(2)

    const ended = await call('POST', `/v1/attendance-enrolments/${body.id}/end`, writerToken, { reason: 'Pindah' })
    expect(ended.status).toBe(201)
    expect(ended.body).toMatchObject({ status: 'ended', ended_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) })
    const history = await call('GET', `/v1/attendance-enrolments?facilityId=${facilityId}&status=ended`, readerToken)
    expect((history.body as { user_number: string }[]).map((item) => item.user_number)).toEqual(['1001'])
    const twice = await call('POST', `/v1/attendance-enrolments/${body.id}/end`, writerToken, {})
    expect(twice.status).toBe(422)
    expect(twice.body).toMatchObject({ code: 'enrolment_ended' })
    // The freed number can be used again.
    expect((await enrol({ employeeId: await addEmployee(tenantId), userNumber: '1001' })).status).toBe(201)
  })

  it('answers 404 for a missing, malformed or foreign enrolment id', async () => {
    const holder = await addEmployee(tenantId)
    const created = (await enrol({ employeeId: holder, userNumber: 'N404' })).body as Record<string, any>
    for (const id of [new Types.ObjectId().toHexString(), 'bad']) {
      expect((await call('POST', `/v1/attendance-enrolments/${id}/end`, writerToken, {})).body).toMatchObject({ code: 'enrolment_not_found' })
    }
    expect((await call('POST', `/v1/attendance-enrolments/${created.id}/end`, otherTenantToken, {})).status).toBe(404)
  })

  it('answers 409 and 422 for the enrolment rules', async () => {
    const holder = await addEmployee(tenantId)
    const created = (await enrol({ employeeId: holder, userNumber: 'R1' })).body as Record<string, any>

    const employeeTwice = await enrol({ employeeId: holder, userNumber: 'R2' })
    expect(employeeTwice.status).toBe(409)
    expect(employeeTwice.body).toMatchObject({ code: 'enrolment_exists' })
    const numberTaken = await enrol({ employeeId: await addEmployee(tenantId), userNumber: 'R1' })
    expect(numberTaken.status).toBe(409)
    expect(numberTaken.body).toMatchObject({ code: 'user_number_taken' })
    const stale = await call('POST', `/v1/attendance-enrolments/${created.id}/end`, writerToken, { version: created.version + 5 })
    expect(stale.status).toBe(409)
    expect(stale.body).toMatchObject({ code: 'stale_version' })

    expect((await enrol({ userNumber: ' ' })).body).toMatchObject({ code: 'invalid_user_number' })
    expect((await enrol({ employeeId: new Types.ObjectId().toHexString(), userNumber: 'R3' })).body).toMatchObject({ code: 'employee_not_found' })
    expect((await enrol({ employeeId: await addEmployee(otherTenantId), userNumber: 'R3' })).body).toMatchObject({ code: 'employee_not_found' })
    expect((await enrol({ employeeId: await addEmployee(tenantId, 'separated'), userNumber: 'R3' })).body).toMatchObject({ code: 'employee_separated' })
    expect((await enrol({ facilityId: new Types.ObjectId().toHexString(), userNumber: 'R3' })).body).toMatchObject({ code: 'facility_not_found' })
  })

  it('validates the enrolment request: 400 for shape, and list limits', async () => {
    expect((await call('POST', '/v1/attendance-enrolments', writerToken, {})).status).toBe(400)
    expect((await enrol({ employeeId: 'bad' })).status).toBe(400)
    expect((await enrol({ facilityId: 'bad' })).status).toBe(400)
    expect((await enrol({ userNumber: 5 })).status).toBe(400)
    for (const query of ['limit=0', 'limit=101', 'offset=-1', 'status=gone', 'employeeId=bad', 'facilityId=bad']) {
      expect((await call('GET', `/v1/attendance-enrolments?${query}`, readerToken)).status).toBe(400)
    }
  })

  it('writes no log entry when data is only read, except the access log of the request', async () => {
    const { written, restore } = captureLogs()
    try {
      const replies = [
        await call('GET', '/v1/attendance-devices', readerToken),
        await call('GET', '/v1/attendance-devices?facilityId=bad', readerToken),
        await call('GET', '/v1/attendance-enrolments', readerToken),
        await call('GET', '/v1/attendance-enrolments?status=gone', readerToken),
      ]
      expect(replies.map((reply) => reply.status)).toEqual([200, 400, 200, 400])
      await vi.waitFor(() =>
        expect(written.filter((entry) => entry.event === 'http_request')).toHaveLength(replies.length),
      )

      expect(written.filter((entry) => entry.event !== 'http_request')).toEqual([])
    } finally {
      restore()
    }
  })

  it('logs one entry per write, without names, codes, user numbers or reasons', async () => {
    const holder = await addEmployee(tenantId)
    const { written, restore } = captureLogs()
    try {
      const device = (await define({ code: 'LOGDEV', name: [{ locale: 'id-ID', text: 'Nama Rahasia' }], reason: 'Alasan Rahasia' })).body as Record<string, any>
      await call('PATCH', `/v1/attendance-devices/${device.id}`, writerToken, { kind: 'face', reason: 'Alasan Ubah Rahasia' })
      await call('POST', `/v1/attendance-devices/${device.id}/retire`, writerToken, { reason: 'Alasan Pensiun Rahasia' })
      const enrolment = (await enrol({ employeeId: holder, userNumber: 'NOMOR-RAHASIA', reason: 'Alasan Daftar Rahasia' })).body as Record<string, any>
      await call('POST', `/v1/attendance-enrolments/${enrolment.id}/end`, writerToken, { reason: 'Alasan Akhir Rahasia' })
      await vi.waitFor(() =>
        expect(written.filter((entry) => entry.event === 'http_request')).toHaveLength(5),
      )

      expect(written.filter((entry) => entry.event !== 'http_request').map((entry) => entry.event)).toEqual([
        'attendance_device_create',
        'attendance_device_update',
        'attendance_device_retire',
        'attendance_enrolment_create',
        'attendance_enrolment_end',
      ])
      for (const text of ['Nama Rahasia', 'LOGDEV', 'NOMOR-RAHASIA', 'Alasan Rahasia', 'Alasan Ubah Rahasia', 'Alasan Pensiun Rahasia', 'Alasan Daftar Rahasia', 'Alasan Akhir Rahasia']) {
        expect(JSON.stringify(written)).not.toContain(text)
      }
    } finally {
      restore()
    }
  })
})
