import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaTypes, Types } from 'mongoose'
import { type LocalizedText } from '@repository/model/common/localized-text'
import { type AttendanceDeviceKind } from '@repository/model/attendance-device'
import { type ActorRef } from '@utility/history/actor'
import { ActorRefSchema } from './common/actor-ref'
import { LocalizedTextSchema } from './common/localized-text'

/**
 * Hydrated Mongoose document of an attendance device.
 */
export type AttendanceDeviceDocument = HydratedDocument<AttendanceDeviceEntity>

/**
 * Mongo storage shape of an `AttendanceDevice`, in the collection `attendance_devices`. Only the
 * Mongo repository uses it.
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property facility_id - Facility where the clock is.
 * @property code - Device code, unique per facility.
 * @property kind - Kind of clock.
 * @property name - Name per language.
 * @property status - `retired` devices' events are refused.
 * @property created_by - Who created the record.
 */
@Schema({
  collection: 'attendance_devices',
  versionKey: 'version',
  optimisticConcurrency: true,
})
export class AttendanceDeviceEntity {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  tenant_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.Number, required: true })
  schema_version!: number

  version!: number

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  facility_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.String, required: true })
  code!: string

  @Prop({
    type: SchemaTypes.String,
    enum: ['fingerprint', 'face', 'card', 'other'],
    required: true,
  })
  kind!: AttendanceDeviceKind

  @Prop({ type: [LocalizedTextSchema], default: [] })
  name!: LocalizedText[]

  @Prop({
    type: SchemaTypes.String,
    enum: ['active', 'retired'],
    required: true,
  })
  status!: 'active' | 'retired'

  @Prop({ type: ActorRefSchema, required: true })
  created_by!: ActorRef

  @Prop({ type: SchemaTypes.Date, default: () => new Date() })
  created_at?: Date

  @Prop({ type: SchemaTypes.Date, default: () => new Date() })
  updated_at?: Date

  @Prop({ type: SchemaTypes.Date, default: null })
  deleted_at?: Date | null
}

/**
 * Mongoose schema of the attendance device.
 */
export const AttendanceDeviceSchema =
  SchemaFactory.createForClass(AttendanceDeviceEntity)

// One code per facility, retired devices included (AT1).
AttendanceDeviceSchema.index(
  { tenant_id: 1, facility_id: 1, code: 1 },
  { unique: true },
)
AttendanceDeviceSchema.index({ tenant_id: 1, facility_id: 1, status: 1 })
