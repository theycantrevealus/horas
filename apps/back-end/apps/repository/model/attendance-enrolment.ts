import { type Entity } from '@utility/database/interface'
import { type ActorRef } from '@utility/history/actor'
import { type LocalDate } from './common/calendar'
import { Timestamp } from './timestamp'

/**
 * Links an employee to the number the clocks of a facility know them by
 * (`human-resource-collections.md` 11.2).
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property employee_id - The employee.
 * @property facility_id - Facility whose clocks use the number.
 * @property user_number - Number on the clocks, 1 to 32 characters.
 * @property status - An ended enrolment frees its user number; past events keep their employee.
 * @property ended_on - Local date of the facility the enrolment ended, or `null`.
 * @property created_by - Who created the record.
 */
export class AttendanceEnrolment extends Timestamp implements Entity {
  id!: string
  tenant_id!: string
  schema_version!: number
  version!: number
  employee_id!: string
  facility_id!: string
  user_number!: string
  status!: 'active' | 'ended'
  ended_on!: LocalDate | null
  created_by!: ActorRef
}
