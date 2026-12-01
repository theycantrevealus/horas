import { Inject, Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import {
  DEFAULT_PAGE_SIZE,
  MONGO_MAIN_CONNECTION,
} from '@utility/database/constant'
import { translateMongoError } from '@utility/database/mongo.error'
import { toObjectId } from '@utility/database/mongo.query'
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@utility/database/transaction'
import { CHANGE_RECORDER, type ChangeRecorder } from '@utility/history/recorder'
import {
  type AttendanceDeviceQuery,
  type AttendanceDeviceRepository,
} from '@repository/interface/attendance-device'
import { AttendanceDevice } from '@repository/model/attendance-device'
import { AttendanceDeviceClassification } from '@repository/model/attendance-device.classification'
import { LeanRecord, MongoRepositoryBase } from './base'
import { AttendanceDeviceEntity } from './schema/attendance-device'

/**
 * Mongo implementation of `AttendanceDeviceRepository`. Devices are never deleted. The facility
 * and the code are fixed after creation; the name, the kind and the status can change.
 */
@Injectable()
export class AttendanceDeviceRepositoryMongo
  extends MongoRepositoryBase<AttendanceDevice, AttendanceDeviceEntity>
  implements AttendanceDeviceRepository
{
  /**
   * @param deviceModel - Mongoose model of the `attendance_devices` collection.
   * @param transactions - Transaction manager of the main connection.
   * @param changes - Records every write in the change history.
   */
  constructor(
    @InjectModel(AttendanceDeviceEntity.name, MONGO_MAIN_CONNECTION)
    deviceModel: Model<AttendanceDeviceEntity>,
    @Inject(TRANSACTION_MANAGER) transactions: TransactionManager,
    @Inject(CHANGE_RECORDER) changes: ChangeRecorder,
  ) {
    super(deviceModel, transactions, changes, {
      name: 'AttendanceDeviceRepository',
      entityType: 'attendance_device',
      classification: AttendanceDeviceClassification,
      allowUpdate: true,
      allowDelete: false,
      allowSoftDelete: false,
      updatableFields: ['name', 'kind', 'status'],
    })
  }

  /**
   * Finds a device by its code in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param code - Device code.
   * @returns The device, or `null`.
   */
  async findByCode(
    tenantId: string,
    facilityId: string,
    code: string,
  ): Promise<AttendanceDevice | null> {
    const operation = 'AttendanceDeviceRepository.findByCode'
    if (!toObjectId(tenantId) || !toObjectId(facilityId)) {
      return null
    }
    try {
      const record = await this.model
        .findOne(
          this.toFilter({
            tenant_id: tenantId,
            facility_id: facilityId,
            code,
            deleted_at: null,
          }),
        )
        .lean<LeanRecord<AttendanceDeviceEntity>>()
        .exec()
      return record ? this.toModel(record) : null
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Finds devices, ordered by facility and code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The devices.
   */
  async findByFilter(
    tenantId: string,
    query: AttendanceDeviceQuery = {},
  ): Promise<AttendanceDevice[]> {
    const operation = 'AttendanceDeviceRepository.findByFilter'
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
            deleted_at: null,
            ...(query.facilityId ? { facility_id: query.facilityId } : {}),
            ...(query.status ? { status: query.status } : {}),
            ...(query.kind ? { kind: query.kind } : {}),
          }),
        )
        .sort({ facility_id: 1, code: 1 })
        .skip(query.offset ?? 0)
        .limit(query.limit ?? DEFAULT_PAGE_SIZE)
        .lean<LeanRecord<AttendanceDeviceEntity>[]>()
        .exec()
      return records.map((record) => this.toModel(record))
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Maps a stored record to the model, copying only model fields.
   *
   * @param record - Stored record.
   * @returns The device.
   */
  protected toModel(
    record: LeanRecord<AttendanceDeviceEntity>,
  ): AttendanceDevice {
    return {
      id: record._id.toHexString(),
      tenant_id: record.tenant_id.toHexString(),
      schema_version: record.schema_version,
      version: record.version,
      facility_id: record.facility_id.toHexString(),
      code: record.code,
      kind: record.kind,
      name: record.name.map(({ locale, text }) => ({ locale, text })),
      status: record.status,
      created_by: record.created_by,
      created_at: record.created_at,
      updated_at: record.updated_at,
      deleted_at: record.deleted_at,
    }
  }
}
