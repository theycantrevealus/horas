import { type Entity } from '@utility/database/interface'
import { type ActorRef } from '@utility/history/actor'
import { type LocalizedText } from './common/localized-text'
import { Timestamp } from './timestamp'

/**
 * Kind of clock (HR spec 9.3).
 */
export type AttendanceDeviceKind = 'fingerprint' | 'face' | 'card' | 'other'

/**
 * A clock of a facility that sends clock events (`human-resource-collections.md` 11.1). It holds
 * no biometric data (`HR-ATT-001`).
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property facility_id - Facility where the clock is.
 * @property code - Unique per facility and never reused.
 * @property kind - Kind of clock.
 * @property name - Name per language.
 * @property status - A retired clock's events are refused.
 * @property created_by - Who created the record.
 */
export class AttendanceDevice extends Timestamp implements Entity {
  id!: string
  tenant_id!: string
  schema_version!: number
  version!: number
  facility_id!: string
  code!: string
  kind!: AttendanceDeviceKind
  name!: LocalizedText[]
  status!: 'active' | 'retired'
  created_by!: ActorRef
}
