import { Inject, Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import {
  DEFAULT_PAGE_SIZE,
  MONGO_MAIN_CONNECTION,
} from '@utility/database/constant'
import { RepositoryConflictError } from '@utility/database/error'
import { type NewEntity } from '@utility/database/interface'
import { translateMongoError } from '@utility/database/mongo.error'
import { toObjectId } from '@utility/database/mongo.query'
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@utility/database/transaction'
import { CHANGE_RECORDER, type ChangeRecorder } from '@utility/history/recorder'
import {
  type AppendResult,
  type ClockEventRepository,
  type UnmatchedEventQuery,
} from '@repository/interface/clock-event'
import { ClockEvent } from '@repository/model/clock-event'
import {
  CURRENT_SCHEMA_VERSION,
  LeanRecord,
  MANAGED_FIELDS,
  MongoRepositoryBase,
} from './base'
import { ClockEventEntity } from './schema/clock-event'

/**
 * Mongo implementation of `ClockEventRepository`. Events are append-only: update, delete and soft
 * delete are rejected, and the only change is `assignEmployee` on an unmatched event. Not recorded
 * in the change history (high volume, like `security_events`).
 */
@Injectable()
export class ClockEventRepositoryMongo
  extends MongoRepositoryBase<ClockEvent, ClockEventEntity>
  implements ClockEventRepository
{
  /**
   * @param eventModel - Mongoose model of the `clock_events` collection.
   * @param transactions - Transaction manager of the main connection.
   * @param changes - Recorder of the change history (unused: events are not recorded).
   */
  constructor(
    @InjectModel(ClockEventEntity.name, MONGO_MAIN_CONNECTION)
    eventModel: Model<ClockEventEntity>,
    @Inject(TRANSACTION_MANAGER) transactions: TransactionManager,
    @Inject(CHANGE_RECORDER) changes: ChangeRecorder,
  ) {
    super(eventModel, transactions, changes, {
      name: 'ClockEventRepository',
      entityType: 'clock_event',
      allowUpdate: false,
      allowDelete: false,
      allowSoftDelete: false,
      updatableFields: [],
    })
  }

  /**
   * Stores events, leaving out device events that are already stored and repeats in the batch.
   *
   * @param events - The events to store.
   * @returns The new events and the number of duplicates.
   */
  async appendMany(events: NewEntity<ClockEvent>[]): Promise<AppendResult> {
    const operation = 'ClockEventRepository.appendMany'
    const actor = this.requireActor(operation)
    if (events.length === 0) {
      return { stored: [], duplicates: 0 }
    }
    try {
      const fresh = await this.withoutDuplicates(events)
      if (fresh.length === 0) {
        return { stored: [], duplicates: events.length }
      }
      const documents = fresh.map((entity) =>
        this.asDocument({
          ...Object.fromEntries(
            Object.entries(entity).filter(
              ([key]) => !MANAGED_FIELDS.includes(key),
            ),
          ),
          schema_version: CURRENT_SCHEMA_VERSION,
          created_by: actor,
        }),
      )
      const created = await this.model.insertMany(documents)
      return {
        stored: created.map((document) =>
          this.toModel(
            (
              document as unknown as {
                toObject: () => LeanRecord<ClockEventEntity>
              }
            ).toObject(),
          ),
        ),
        duplicates: events.length - fresh.length,
      }
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Finds the events of an employee in a time window, oldest first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param from - Start of the window, included.
   * @param to - End of the window, excluded.
   * @returns The events.
   */
  async findByEmployeeBetween(
    tenantId: string,
    employeeId: string,
    from: Date,
    to: Date,
  ): Promise<ClockEvent[]> {
    const operation = 'ClockEventRepository.findByEmployeeBetween'
    if (!toObjectId(tenantId) || !toObjectId(employeeId)) {
      return []
    }
    try {
      const records = await this.model
        .find(
          this.toFilter({
            tenant_id: tenantId,
            employee_id: employeeId,
            at: { $gte: from, $lt: to },
            deleted_at: null,
          }),
        )
        .sort({ at: 1, _id: 1 })
        .lean<LeanRecord<ClockEventEntity>[]>()
        .exec()
      return records.map((record) => this.toModel(record))
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Finds events with no employee, oldest received first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The unmatched events.
   */
  async findUnmatched(
    tenantId: string,
    query: UnmatchedEventQuery = {},
  ): Promise<ClockEvent[]> {
    const operation = 'ClockEventRepository.findUnmatched'
    if (
      !toObjectId(tenantId) ||
      (query.facilityId !== undefined && !toObjectId(query.facilityId))
    ) {
      return []
    }
    try {
      const records = await this.model
        .find(
          this.toFilter({
            tenant_id: tenantId,
            // `$type: 'null'` matches the partial index of the unmatched events.
            employee_id: { $type: 'null' },
            deleted_at: null,
            ...(query.facilityId ? { facility_id: query.facilityId } : {}),
          }),
        )
        .sort({ received_at: 1, _id: 1 })
        .skip(query.offset ?? 0)
        .limit(query.limit ?? DEFAULT_PAGE_SIZE)
        .lean<LeanRecord<ClockEventEntity>[]>()
        .exec()
      return records.map((record) => this.toModel(record))
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Sets the employee of an unmatched event.
   *
   * @param id - Event identifier.
   * @param employeeId - The employee.
   * @returns The event after the change.
   */
  async assignEmployee(id: string, employeeId: string): Promise<ClockEvent> {
    const operation = 'ClockEventRepository.assignEmployee'
    this.requireActor(operation)
    const objectId = this.requireObjectId(id, operation)
    const employee = toObjectId(employeeId)
    if (!employee) {
      throw this.notFound(employeeId, operation)
    }
    try {
      return await this.transactions.run(async () => {
        const record = await this.model
          .findOneAndUpdate(
            this.toFilter({
              _id: objectId,
              employee_id: { $type: 'null' },
              deleted_at: null,
            }),
            {
              $set: { employee_id: employee, updated_at: new Date() },
              $inc: { version: 1 },
            },
            { returnDocument: 'after' },
          )
          .lean<LeanRecord<ClockEventEntity>>()
          .exec()
        if (record) {
          return this.toModel(record)
        }
        const existing = await this.model
          .findOne(this.toFilter({ _id: objectId, deleted_at: null }))
          .lean<LeanRecord<ClockEventEntity>>()
          .exec()
        if (!existing) {
          throw this.notFound(id, operation)
        }
        throw new RepositoryConflictError(
          `${operation}: the event already has an employee`,
          { operation },
        )
      })
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Leaves out the device events that are already stored and the repeats inside the batch.
   *
   * @param events - The events of a batch.
   * @returns The events that are new, in the order given.
   */
  private async withoutDuplicates(
    events: NewEntity<ClockEvent>[],
  ): Promise<NewEntity<ClockEvent>[]> {
    const seen = new Set<string>()
    const candidates: NewEntity<ClockEvent>[] = []
    for (const event of events) {
      if (event.source.kind !== 'device') {
        candidates.push(event)
        continue
      }
      const key = `${event.tenant_id}:${event.source.device_id}:${event.source.device_event_id}`
      if (!seen.has(key)) {
        seen.add(key)
        candidates.push(event)
      }
    }
    const devices = candidates.flatMap((event) =>
      event.source.kind === 'device' ? [event.source] : [],
    )
    if (devices.length === 0) {
      return candidates
    }
    const tenantId = candidates[0]?.tenant_id ?? ''
    const stored = await this.model
      .find(
        this.toFilter({
          tenant_id: tenantId,
          'source.kind': 'device',
          $or: devices.map((source) => ({
            'source.device_id': source.device_id,
            'source.device_event_id': source.device_event_id,
          })),
        }),
      )
      .select({ 'source.device_id': 1, 'source.device_event_id': 1 })
      .lean<LeanRecord<ClockEventEntity>[]>()
      .exec()
    const known = new Set(
      stored.map(
        (record) =>
          `${tenantId}:${record.source.device_id?.toHexString()}:${record.source.device_event_id}`,
      ),
    )
    return candidates.filter(
      (event) =>
        event.source.kind !== 'device' ||
        !known.has(
          `${event.tenant_id}:${event.source.device_id}:${event.source.device_event_id}`,
        ),
    )
  }

  /**
   * Maps a stored record to the model, copying only model fields.
   *
   * @param record - Stored record.
   * @returns The clock event.
   */
  protected toModel(record: LeanRecord<ClockEventEntity>): ClockEvent {
    const { source } = record
    return {
      id: record._id.toHexString(),
      tenant_id: record.tenant_id.toHexString(),
      schema_version: record.schema_version,
      version: record.version,
      facility_id: record.facility_id.toHexString(),
      employee_id: record.employee_id ? record.employee_id.toHexString() : null,
      user_number: record.user_number,
      at: record.at,
      direction: record.direction,
      source:
        source.kind === 'device'
          ? {
              kind: 'device',
              device_id: source.device_id?.toHexString() ?? '',
              device_event_id: source.device_event_id ?? '',
            }
          : source.kind === 'import'
            ? {
                kind: 'import',
                import_id: source.import_id?.toHexString() ?? '',
              }
            : {
                kind: 'correction',
                correction_id: source.correction_id?.toHexString() ?? '',
              },
      received_at: record.received_at,
      created_by: record.created_by,
      created_at: record.created_at,
      updated_at: record.updated_at,
      deleted_at: record.deleted_at,
    }
  }
}
