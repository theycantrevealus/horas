import { type Entity } from '@utility/database/interface'
import { type ActorRef } from '@utility/history/actor'
import { Timestamp } from './timestamp'

/**
 * Which way a clock event went; a clock that cannot tell sends `unknown`.
 */
export type ClockDirection = 'in' | 'out' | 'unknown'

/**
 * Where a clock event came from: a device, a file import or an approved correction.
 *
 * @property kind - The origin.
 * @property device_id - Device of a `device` event.
 * @property device_event_id - Identifier the device gave the event, unique per device.
 * @property import_id - Import of an `import` event.
 * @property correction_id - Correction of a `correction` event.
 */
export type ClockEventSource =
  | { kind: 'device'; device_id: string; device_event_id: string }
  | { kind: 'import'; import_id: string }
  | { kind: 'correction'; correction_id: string }

/**
 * One event a clock reported (`human-resource-collections.md` 11.3). It holds the user number, the
 * instant and the origin only: no biometric data and no location (`HR-ATT-001`). Events are
 * append-only and not recorded in the change history (high volume); the only change is setting
 * `employee_id` on an unmatched event when HR resolves it.
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property facility_id - Facility whose clock reported it.
 * @property employee_id - The employee, or `null` while unmatched (`HR-ATT-003`).
 * @property user_number - The number as the clock sent it.
 * @property at - The instant of the event, UTC.
 * @property direction - In, out or unknown.
 * @property source - Where it came from.
 * @property received_at - When the platform received it, UTC.
 * @property created_by - Who stored it.
 */
export class ClockEvent extends Timestamp implements Entity {
  id!: string
  tenant_id!: string
  schema_version!: number
  version!: number
  facility_id!: string
  employee_id!: string | null
  user_number!: string
  at!: Date
  direction!: ClockDirection
  source!: ClockEventSource
  received_at!: Date
  created_by!: ActorRef
}
