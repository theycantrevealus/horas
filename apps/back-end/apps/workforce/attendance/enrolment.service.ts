import { Inject, Injectable } from '@nestjs/common'
import {
  RepositoryConflictError,
  RepositoryNotFoundError,
} from '@utility/database/error'
import { withChangeReason } from '@utility/history/reason'
import { AppLogger } from '@utility/logger/service'
import { todayInZone, todayUtc } from '@utility/validation/local-date'
import {
  type AttendanceEnrolmentQuery,
  type AttendanceEnrolmentRepository,
} from '@repository/interface/attendance-enrolment'
import { type EmployeeRepository } from '@repository/interface/employee'
import { type FacilityRepository } from '@repository/interface/facility'
import { type AttendanceEnrolment } from '@repository/model/attendance-enrolment'
import { type Facility } from '@repository/model/facility'
import {
  REPOSITORY_ATTENDANCE_ENROLMENT,
  REPOSITORY_EMPLOYEE,
  REPOSITORY_FACILITY,
} from '@repository/token'
import { observe } from '../observe'
import {
  ConflictError,
  InvalidRequestError,
  NotFoundError,
} from '../workforce.error'
import { normalizeUserNumber } from './attendance-rules'

const NAME = 'AttendanceEnrolmentService'

/**
 * Data of a new enrolment.
 *
 * @property employeeId - The employee.
 * @property facilityId - Facility whose clocks use the number.
 * @property userNumber - Number on the clocks.
 * @property reason - Why, kept in the change history.
 */
export interface CreateEnrolmentInput {
  employeeId: string
  facilityId: string
  userNumber: string
  reason?: string
}

/**
 * Data of an end.
 *
 * @property version - Version the caller read.
 * @property reason - Why, kept in the change history.
 */
export interface EndEnrolmentInput {
  version?: number
  reason?: string
}

/**
 * Links employees to the numbers the clocks of a facility know them by (plan 10 AT2): list, enrol
 * and end. Never deletes: ending an enrolment frees its number and keeps the past events with
 * their employee.
 */
@Injectable()
export class AttendanceEnrolmentService {
  /**
   * @param enrolments - Attendance enrolment repository.
   * @param employees - Employee repository.
   * @param facilities - Facility repository.
   * @param logger - Logger of this service.
   */
  constructor(
    @Inject(REPOSITORY_ATTENDANCE_ENROLMENT)
    private readonly enrolments: AttendanceEnrolmentRepository,
    @Inject(REPOSITORY_EMPLOYEE)
    private readonly employees: EmployeeRepository,
    @Inject(REPOSITORY_FACILITY)
    private readonly facilities: FacilityRepository,
    @Inject(AppLogger) private readonly logger: AppLogger,
  ) {}

  /**
   * Lists enrolments ordered by facility and user number. Writes no log entry (a read).
   *
   * @param tenantId - Tenant of the caller.
   * @param query - Optional filters and paging.
   * @returns The enrolments.
   */
  list(
    tenantId: string,
    query: AttendanceEnrolmentQuery,
  ): Promise<AttendanceEnrolment[]> {
    return this.enrolments.findByFilter(tenantId, query)
  }

  /**
   * Enrols an employee under a user number in a facility (AT2).
   *
   * @param tenantId - Tenant of the caller.
   * @param input - The enrolment.
   * @returns The created enrolment.
   * @throws InvalidRequestError `invalid_user_number`, `employee_not_found`,
   * `employee_separated`, `facility_not_found` or `facility_inactive`.
   * @throws ConflictError `enrolment_exists` or `user_number_taken`.
   */
  create(
    tenantId: string,
    input: CreateEnrolmentInput,
  ): Promise<AttendanceEnrolment> {
    return observe(
      this.logger,
      'attendance_enrolment_create',
      `${NAME}.create`,
      async () => {
        const userNumber = normalizeUserNumber(input.userNumber ?? '')
        if (userNumber === null) {
          throw new InvalidRequestError(
            'invalid_user_number',
            'The user number must have 1 to 32 characters.',
          )
        }
        await this.assertEmployee(tenantId, input.employeeId)
        const facility = await this.loadFacility(tenantId, input.facilityId)
        if (!facility) {
          throw new InvalidRequestError(
            'facility_not_found',
            'The facility was not found.',
          )
        }
        if (facility.status !== 'active') {
          throw new InvalidRequestError(
            'facility_inactive',
            'The facility is not active.',
          )
        }
        if (
          await this.enrolments.findActiveByEmployee(
            tenantId,
            input.employeeId,
            input.facilityId,
          )
        ) {
          throw this.employeeEnrolled()
        }
        if (
          await this.enrolments.findActiveByUserNumber(
            tenantId,
            input.facilityId,
            userNumber,
          )
        ) {
          throw this.numberTaken()
        }
        const write = (): Promise<AttendanceEnrolment> =>
          this.enrolments.create({
            tenant_id: tenantId,
            employee_id: input.employeeId,
            facility_id: input.facilityId,
            user_number: userNumber,
            status: 'active',
            ended_on: null,
          })
        try {
          return await (input.reason
            ? withChangeReason(input.reason, write)
            : write())
        } catch (error: unknown) {
          if (error instanceof RepositoryConflictError) {
            // Two requests at once: a partial unique index decided. Say which rule was broken.
            throw (await this.enrolments.findActiveByEmployee(
              tenantId,
              input.employeeId,
              input.facilityId,
            ))
              ? this.employeeEnrolled()
              : this.numberTaken()
          }
          throw error
        }
      },
    )
  }

  /**
   * Ends an active enrolment on today in the facility's zone (UTC when the facility cannot be
   * read). The number is free from then on; past events keep their employee.
   *
   * @param tenantId - Tenant of the caller.
   * @param id - Enrolment identifier.
   * @param input - Optional version and reason.
   * @returns The ended enrolment.
   * @throws NotFoundError `enrolment_not_found`.
   * @throws InvalidRequestError `enrolment_ended`.
   * @throws ConflictError `stale_version`.
   */
  end(
    tenantId: string,
    id: string,
    input: EndEnrolmentInput,
  ): Promise<AttendanceEnrolment> {
    return observe(
      this.logger,
      'attendance_enrolment_end',
      `${NAME}.end`,
      async () => {
        const enrolment = await this.enrolments.findOne(id)
        if (
          !enrolment ||
          enrolment.tenant_id !== tenantId ||
          enrolment.deleted_at
        ) {
          throw this.notFound()
        }
        if (enrolment.status === 'ended') {
          throw new InvalidRequestError(
            'enrolment_ended',
            'The enrolment has already ended.',
          )
        }
        if (input.version !== undefined && input.version !== enrolment.version) {
          throw this.stale()
        }
        const facility = await this.loadFacility(tenantId, enrolment.facility_id)
        const endedOn = facility ? todayInZone(facility.timezone) : todayUtc()
        const write = (): Promise<AttendanceEnrolment> =>
          this.enrolments.update(
            enrolment.id,
            { status: 'ended', ended_on: endedOn },
            { expectedVersion: input.version },
          )
        try {
          return await (input.reason
            ? withChangeReason(input.reason, write)
            : write())
        } catch (error: unknown) {
          if (error instanceof RepositoryConflictError) {
            throw this.stale()
          }
          if (error instanceof RepositoryNotFoundError) {
            throw this.notFound()
          }
          throw error
        }
      },
    )
  }

  /**
   * Checks that an employee exists in the tenant and has not separated. A missing, foreign and
   * malformed employee give one answer, so nothing leaks across tenants.
   *
   * @param tenantId - Tenant of the caller.
   * @param employeeId - Employee identifier.
   * @throws InvalidRequestError `employee_not_found` or `employee_separated`.
   */
  private async assertEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<void> {
    const employee = await this.employees.findOne(employeeId)
    if (!employee || employee.tenant_id !== tenantId || employee.deleted_at) {
      throw new InvalidRequestError(
        'employee_not_found',
        'The employee was not found.',
      )
    }
    if (employee.employment_status === 'separated') {
      throw new InvalidRequestError(
        'employee_separated',
        'The employee has separated.',
      )
    }
  }

  /**
   * Loads a facility of the tenant.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility identifier.
   * @returns The facility, or `null` when it is missing, foreign, malformed or deleted.
   */
  private async loadFacility(
    tenantId: string,
    facilityId: string,
  ): Promise<Facility | null> {
    const facility = await this.facilities.findOne(facilityId)
    return facility && facility.tenant_id === tenantId && !facility.deleted_at
      ? facility
      : null
  }

  /**
   * @returns The not-found error for an enrolment.
   */
  private notFound(): NotFoundError {
    return new NotFoundError(
      'enrolment_not_found',
      'The enrolment was not found.',
    )
  }

  /**
   * @returns The conflict for a second active enrolment of an employee in a facility.
   */
  private employeeEnrolled(): ConflictError {
    return new ConflictError(
      'enrolment_exists',
      'The employee already has an active enrolment in the facility.',
    )
  }

  /**
   * @returns The conflict for a user number another employee holds in a facility.
   */
  private numberTaken(): ConflictError {
    return new ConflictError(
      'user_number_taken',
      'The user number is already used in the facility.',
    )
  }

  /**
   * @returns The conflict for a stale version.
   */
  private stale(): ConflictError {
    return new ConflictError(
      'stale_version',
      'The enrolment was changed by someone else. Reload it and try again.',
    )
  }
}
