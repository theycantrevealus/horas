import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaTypes, Types } from 'mongoose'
import { type ActorRef } from '@utility/history/actor'
import { ActorRefSchema } from './common/actor-ref'

/**
 * Hydrated Mongoose document of an attendance enrolment.
 */
export type AttendanceEnrolmentDocument =
  HydratedDocument<AttendanceEnrolmentEntity>

/**
 * Mongo storage shape of an `AttendanceEnrolment`, in the collection `attendance_enrolments`. Only
 * the Mongo repository uses it.
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property employee_id - The employee.
 * @property facility_id - Facility whose clocks use the number.
 * @property user_number - Number on the clocks.
 * @property status - `ended` enrolments free their user number.
 * @property ended_on - Local date the enrolment ended, or `null`.
 * @property created_by - Who created the record.
 */
@Schema({
  collection: 'attendance_enrolments',
  versionKey: 'version',
  optimisticConcurrency: true,
})
export class AttendanceEnrolmentEntity {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  tenant_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.Number, required: true })
  schema_version!: number

  version!: number

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  employee_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  facility_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.String, required: true })
  user_number!: string

  @Prop({
    type: SchemaTypes.String,
    enum: ['active', 'ended'],
    required: true,
  })
  status!: 'active' | 'ended'

  @Prop({ type: SchemaTypes.String, default: null })
  ended_on!: string | null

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
 * Mongoose schema of the attendance enrolment.
 */
export const AttendanceEnrolmentSchema = SchemaFactory.createForClass(
  AttendanceEnrolmentEntity,
)

// One active number per facility, and one active enrolment per employee and facility (AT2).
AttendanceEnrolmentSchema.index(
  { tenant_id: 1, facility_id: 1, user_number: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } },
)
AttendanceEnrolmentSchema.index(
  { tenant_id: 1, employee_id: 1, facility_id: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } },
)
