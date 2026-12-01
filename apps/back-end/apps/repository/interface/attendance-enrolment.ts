import { type Repository } from '@utility/database/interface'
import { type AttendanceEnrolment } from '@repository/model/attendance-enrolment'

/**
 * Filters and paging of the enrolment list.
 *
 * @property facilityId - Only enrolments of this facility.
 * @property employeeId - Only enrolments of this employee.
 * @property status - Only enrolments in this status.
 * @property limit - Page size; the repository default applies when omitted.
 * @property offset - Records to skip.
 */
export interface AttendanceEnrolmentQuery {
  facilityId?: string
  employeeId?: string
  status?: AttendanceEnrolment['status']
  limit?: number
  offset?: number
}

/**
 * Attendance enrolment data access. Inject it with `REPOSITORY_ATTENDANCE_ENROLMENT`. Enrolments
 * are never deleted: an enrolment that stops is ended.
 */
export interface AttendanceEnrolmentRepository
  extends Repository<AttendanceEnrolment> {
  /**
   * Finds the active enrolment that holds a user number in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param userNumber - Number on the clocks.
   * @returns The enrolment, or `null` when the number is free.
   */
  findActiveByUserNumber(
    tenantId: string,
    facilityId: string,
    userNumber: string,
  ): Promise<AttendanceEnrolment | null>

  /**
   * Finds the active enrolment of an employee in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param facilityId - The facility.
   * @returns The enrolment, or `null` when the employee has none there.
   */
  findActiveByEmployee(
    tenantId: string,
    employeeId: string,
    facilityId: string,
  ): Promise<AttendanceEnrolment | null>

  /**
   * Finds enrolments, ordered by facility and user number.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The enrolments, possibly none.
   */
  findByFilter(
    tenantId: string,
    query?: AttendanceEnrolmentQuery,
  ): Promise<AttendanceEnrolment[]>
}
