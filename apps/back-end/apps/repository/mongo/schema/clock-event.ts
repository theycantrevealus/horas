import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaTypes, Types } from 'mongoose'
import { type ClockDirection } from '@repository/model/clock-event'
import { type ActorRef } from '@utility/history/actor'
import { ActorRefSchema } from './common/actor-ref'

/**
 * Hydrated Mongoose document of a clock event.
 */
export type ClockEventDocument = HydratedDocument<ClockEventEntity>

/**
 * Storage shape of the origin of a clock event.
 *
 * @property kind - `device`, `import` or `correction`.
 * @property device_id - Device of a device event.
 * @property device_event_id - Identifier the device gave the event.
 * @property import_id - Import of an imported event.
 * @property correction_id - Correction of a corrected event.
 */
@Schema({ _id: false })
export class ClockEventSourceEntity {
  @Prop({
    type: SchemaTypes.String,
    enum: ['device', 'import', 'correction'],
    required: true,
  })
  kind!: 'device' | 'import' | 'correction'

  @Prop({ type: SchemaTypes.ObjectId })
  device_id?: Types.ObjectId

  @Prop({ type: SchemaTypes.String })
  device_event_id?: string

  @Prop({ type: SchemaTypes.ObjectId })
  import_id?: Types.ObjectId

  @Prop({ type: SchemaTypes.ObjectId })
  correction_id?: Types.ObjectId
}

/**
 * Mongoose schema of the origin of a clock event.
 */
export const ClockEventSourceSchema = SchemaFactory.createForClass(
  ClockEventSourceEntity,
)

/**
 * Mongo storage shape of a `ClockEvent`, in the collection `clock_events`. Only the Mongo
 * repository uses it. Not recorded in the change history.
 *
 * @property tenant_id - Tenant that owns the record.
 * @property schema_version - Version of the stored shape.
 * @property version - Optimistic-concurrency counter.
 * @property facility_id - Facility whose clock reported it.
 * @property employee_id - The employee, or `null` while unmatched.
 * @property user_number - The number as the clock sent it.
 * @property at - The instant of the event, UTC.
 * @property direction - In, out or unknown.
 * @property source - Where it came from.
 * @property received_at - When the platform received it, UTC.
 * @property created_by - Who stored it.
 */
@Schema({
  collection: 'clock_events',
  versionKey: 'version',
  optimisticConcurrency: true,
})
export class ClockEventEntity {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  tenant_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.Number, required: true })
  schema_version!: number

  version!: number

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  facility_id!: Types.ObjectId

  @Prop({ type: SchemaTypes.ObjectId, default: null })
  employee_id!: Types.ObjectId | null

  @Prop({ type: SchemaTypes.String, required: true })
  user_number!: string

  @Prop({ type: SchemaTypes.Date, required: true })
  at!: Date

  @Prop({
    type: SchemaTypes.String,
    enum: ['in', 'out', 'unknown'],
    required: true,
  })
  direction!: ClockDirection

  @Prop({ type: ClockEventSourceSchema, required: true })
  source!: ClockEventSourceEntity

  @Prop({ type: SchemaTypes.Date, required: true })
  received_at!: Date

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
 * Mongoose schema of the clock event.
 */
export const ClockEventSchema = SchemaFactory.createForClass(ClockEventEntity)

// A device event is stored once (HR-ATT-002).
ClockEventSchema.index(
  { tenant_id: 1, 'source.device_id': 1, 'source.device_event_id': 1 },
  { unique: true, partialFilterExpression: { 'source.kind': 'device' } },
)
// Reconciliation reads the events of an employee in a time window.
ClockEventSchema.index({ tenant_id: 1, employee_id: 1, at: 1 })
// The unmatched events of a facility, oldest first (HR-ATT-003).
ClockEventSchema.index(
  { tenant_id: 1, facility_id: 1, received_at: 1 },
  { partialFilterExpression: { employee_id: { $type: 'null' } } },
)
