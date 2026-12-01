import { type Repository } from '@utility/database/interface'
import {
  type AttendanceDevice,
  type AttendanceDeviceKind,
} from '@repository/model/attendance-device'

/**
 * Filters and paging of the device list.
 *
 * @property facilityId - Only devices of this facility.
 * @property status - Only devices in this status.
 * @property kind - Only devices of this kind.
 * @property limit - Page size; the repository default applies when omitted.
 * @property offset - Records to skip.
 */
export interface AttendanceDeviceQuery {
  facilityId?: string
  status?: AttendanceDevice['status']
  kind?: AttendanceDeviceKind
  limit?: number
  offset?: number
}

/**
 * Attendance device data access. Inject it with `REPOSITORY_ATTENDANCE_DEVICE`. Devices are never
 * deleted: a clock that is no longer used is retired.
 */
export interface AttendanceDeviceRepository
  extends Repository<AttendanceDevice> {
  /**
   * Finds a device by its code in a facility, retired devices included.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param code - Device code.
   * @returns The device, or `null` when there is none.
   */
  findByCode(
    tenantId: string,
    facilityId: string,
    code: string,
  ): Promise<AttendanceDevice | null>

  /**
   * Finds devices, ordered by facility and code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The devices, possibly none.
   */
  findByFilter(
    tenantId: string,
    query?: AttendanceDeviceQuery,
  ): Promise<AttendanceDevice[]>
}
