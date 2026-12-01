import { Types } from 'mongoose'
import { runWithRequestContext } from '@utility/logger/context'
import { type AppLogger } from '@utility/logger/service'
import { type Employee } from '@repository/model/employee'
import {
  InMemoryAttendanceEnrolments,
  InMemoryEmployees,
  InMemoryFacilities,
} from '../testing/in-memory'
import { AttendanceEnrolmentService } from './enrolment.service'

describe('AttendanceEnrolmentService', () => {
  const tenantId = new Types.ObjectId().toHexString()
  const otherTenantId = new Types.ObjectId().toHexString()
  const organizationId = new Types.ObjectId().toHexString()
  const log = vi.fn()
  const warn = vi.fn()
  const error = vi.fn()
  const debug = vi.fn()
  let enrolments: InMemoryAttendanceEnrolments
  let employees: InMemoryEmployees
  let facilities: InMemoryFacilities
  let service: AttendanceEnrolmentService
  let facilityId: string
  let employeeId: string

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
   * @param override - Status, tenant and time zone.
   * @returns The facility identifier.
   */
  async function addFacility(
    override: {
      status?: 'active' | 'inactive'
      tenant?: string
      timezone?: string
    } = {},
  ): Promise<string> {
    const facility = await asAdmin(() =>
      facilities.create({
        tenant_id: override.tenant ?? tenantId,
        organization_id: organizationId,
        code: `f-${new Types.ObjectId().toHexString()}`,
        name: [{ locale: 'en', text: 'RS' }],
        address: null,
        timezone: override.timezone ?? 'Asia/Jakarta',
        holiday_calendar_codes: [],
        external_ids: [],
        status: override.status ?? 'active',
      }),
    )
    return facility.id
  }

  /**
   * Adds an employee.
   *
   * @param override - Fields that replace the defaults.
   * @returns The employee identifier.
   */
  async function addEmployee(override: Partial<Employee> = {}): Promise<string> {
    const employee = await asAdmin(() =>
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
    return employee.id
  }

  /**
   * Enrols an employee through the service.
   *
   * @param override - Fields that replace the defaults.
   * @returns The enrolment.
   */
  function enrol(
    override: Partial<Parameters<AttendanceEnrolmentService['create']>[1]> = {},
  ) {
    return asAdmin(() =>
      service.create(tenantId, {
        employeeId,
        facilityId,
        userNumber: '1001',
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
    enrolments = new InMemoryAttendanceEnrolments()
    employees = new InMemoryEmployees()
    facilities = new InMemoryFacilities()
    const logger = { log, warn, error, debug } as unknown as AppLogger
    service = new AttendanceEnrolmentService(
      enrolments,
      employees,
      facilities,
      logger,
    )
    facilityId = await addFacility()
    employeeId = await addEmployee()
  })

  describe('create', () => {
    it('links an employee to a user number and logs one entry without values', async () => {
      const created = await enrol({ userNumber: ' 1001 ', reason: 'Rahasia' })

      expect(created).toMatchObject({
        tenant_id: tenantId,
        employee_id: employeeId,
        facility_id: facilityId,
        user_number: '1001',
        status: 'active',
        ended_on: null,
      })
      expect(log).toHaveBeenCalledTimes(1)
      expect(log.mock.calls[0][0]).toMatchObject({
        event: 'attendance_enrolment_create',
        outcome: 'success',
      })
      expect(JSON.stringify(log.mock.calls)).not.toContain('1001')
      expect(JSON.stringify(log.mock.calls)).not.toContain('Rahasia')
    })

    it.each(['', '   ', 'x'.repeat(33), 'a\tb'])(
      'refuses the user number %j (422 invalid_user_number)',
      async (userNumber) => {
        expect(await rejection(() => enrol({ userNumber }))).toMatchObject({
          code: 'invalid_user_number',
        })
      },
    )

    it('refuses a missing, foreign and malformed employee alike (422 employee_not_found)', async () => {
      const { id: _id, ...base } = (await employees.findOne(employeeId))!
      const foreign = await asAdmin(() =>
        employees.create({
          ...base,
          tenant_id: otherTenantId,
          employee_number: 'F1',
        }),
      )
      for (const id of [new Types.ObjectId().toHexString(), foreign.id, 'nope']) {
        expect(
          await rejection(() => enrol({ employeeId: id })),
        ).toMatchObject({ code: 'employee_not_found' })
      }
    })

    it('refuses an employee who has separated (422 employee_separated)', async () => {
      const gone = await addEmployee({ employment_status: 'separated' })
      expect(await rejection(() => enrol({ employeeId: gone }))).toMatchObject({
        code: 'employee_separated',
      })
    })

    it('refuses a missing, foreign and inactive facility', async () => {
      const foreign = await addFacility({ tenant: otherTenantId })
      const inactive = await addFacility({ status: 'inactive' })
      expect(
        await rejection(() => enrol({ facilityId: foreign })),
      ).toMatchObject({ code: 'facility_not_found' })
      expect(
        await rejection(() => enrol({ facilityId: 'nope' })),
      ).toMatchObject({ code: 'facility_not_found' })
      expect(
        await rejection(() => enrol({ facilityId: inactive })),
      ).toMatchObject({ code: 'facility_inactive' })
    })

    it('refuses a second active enrolment for the employee in a facility (409 enrolment_exists)', async () => {
      await enrol()
      expect(
        await rejection(() => enrol({ userNumber: '2002' })),
      ).toMatchObject({ code: 'enrolment_exists' })
      const other = await addFacility()
      expect(await enrol({ facilityId: other, userNumber: '1001' })).toMatchObject({
        facility_id: other,
      })
    })

    it('refuses a user number that another employee holds in the facility (409 user_number_taken)', async () => {
      await enrol()
      const second = await addEmployee()
      expect(
        await rejection(() => enrol({ employeeId: second })),
      ).toMatchObject({ code: 'user_number_taken' })
    })
  })

  describe('end', () => {
    it('ends an enrolment on today in the facility zone and frees the number', async () => {
      const created = await enrol()
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-06-30T18:30:00Z'))
      try {
        const ended = await asAdmin(() =>
          service.end(tenantId, created.id, { reason: 'Pindah' }),
        )
        expect(ended).toMatchObject({ status: 'ended', ended_on: '2026-07-01' })
      } finally {
        vi.useRealTimers()
      }

      const second = await addEmployee()
      expect(await enrol({ employeeId: second })).toMatchObject({
        user_number: '1001',
      })
      expect(await enrol({ userNumber: '2002' })).toMatchObject({
        employee_id: employeeId,
      })
    })

    it('refuses an enrolment that has ended (422 enrolment_ended)', async () => {
      const created = await enrol()
      await asAdmin(() => service.end(tenantId, created.id, {}))
      expect(
        await rejection(() => asAdmin(() => service.end(tenantId, created.id, {}))),
      ).toMatchObject({ code: 'enrolment_ended' })
    })

    it('refuses a stale version (409 stale_version)', async () => {
      const created = await enrol()
      expect(
        await rejection(() =>
          asAdmin(() => service.end(tenantId, created.id, { version: 99 })),
        ),
      ).toMatchObject({ code: 'stale_version' })
    })

    it('answers 404 enrolment_not_found for a missing, foreign and malformed id', async () => {
      const created = await enrol()
      for (const [tenant, id] of [
        [tenantId, new Types.ObjectId().toHexString()],
        [tenantId, 'nope'],
        [otherTenantId, created.id],
      ]) {
        expect(
          await rejection(() => asAdmin(() => service.end(tenant, id, {}))),
        ).toMatchObject({ code: 'enrolment_not_found' })
      }
    })
  })

  describe('list', () => {
    it('lists the tenant enrolments with filters and writes no log entry', async () => {
      const second = await addEmployee()
      await enrol({ userNumber: '2' })
      await enrol({ employeeId: second, userNumber: '1' })
      const ended = await addEmployee()
      const old = await enrol({ employeeId: ended, userNumber: '3' })
      await asAdmin(() => service.end(tenantId, old.id, {}))
      await asAdmin(() =>
        enrolments.create({
          tenant_id: otherTenantId,
          employee_id: employeeId,
          facility_id: facilityId,
          user_number: '9',
          status: 'active',
          ended_on: null,
        }),
      )
      vi.clearAllMocks()

      expect(
        (await service.list(tenantId, { facilityId })).map((item) => item.user_number),
      ).toEqual(['1', '2', '3'])
      expect(
        (await service.list(tenantId, { status: 'ended' })).map((item) => item.user_number),
      ).toEqual(['3'])
      expect(
        (await service.list(tenantId, { employeeId: second })).map((item) => item.user_number),
      ).toEqual(['1'])
      expect([log, warn, error, debug].flatMap((spy) => spy.mock.calls)).toEqual([])
    })
  })
})
