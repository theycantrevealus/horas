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
  type AttendanceEnrolmentQuery,
  type AttendanceEnrolmentRepository,
} from '@repository/interface/attendance-enrolment'
import { AttendanceEnrolment } from '@repository/model/attendance-enrolment'
import { AttendanceEnrolmentClassification } from '@repository/model/attendance-enrolment.classification'
import { LeanRecord, MongoRepositoryBase } from './base'
import { AttendanceEnrolmentEntity } from './schema/attendance-enrolment'

/**
 * Mongo implementation of `AttendanceEnrolmentRepository`. Enrolments are never deleted; only the
 * status and the end date change.
 */
@Injectable()
export class AttendanceEnrolmentRepositoryMongo
  extends MongoRepositoryBase<AttendanceEnrolment, AttendanceEnrolmentEntity>
  implements AttendanceEnrolmentRepository
{
  /**
   * @param enrolmentModel - Mongoose model of the `attendance_enrolments` collection.
   * @param transactions - Transaction manager of the main connection.
   * @param changes - Records every write in the change history.
   */
  constructor(
    @InjectModel(AttendanceEnrolmentEntity.name, MONGO_MAIN_CONNECTION)
    enrolmentModel: Model<AttendanceEnrolmentEntity>,
    @Inject(TRANSACTION_MANAGER) transactions: TransactionManager,
    @Inject(CHANGE_RECORDER) changes: ChangeRecorder,
  ) {
    super(enrolmentModel, transactions, changes, {
      name: 'AttendanceEnrolmentRepository',
      entityType: 'attendance_enrolment',
      classification: AttendanceEnrolmentClassification,
      allowUpdate: true,
      allowDelete: false,
      allowSoftDelete: false,
      updatableFields: ['status', 'ended_on'],
    })
  }

  /**
   * Finds the active enrolment that holds a user number in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param userNumber - Number on the clocks.
   * @returns The enrolment, or `null`.
   */
  async findActiveByUserNumber(
    tenantId: string,
    facilityId: string,
    userNumber: string,
  ): Promise<AttendanceEnrolment | null> {
    const operation = 'AttendanceEnrolmentRepository.findActiveByUserNumber'
    if (!toObjectId(tenantId) || !toObjectId(facilityId)) {
      return null
    }
    try {
      const record = await this.model
        .findOne(
          this.toFilter({
            tenant_id: tenantId,
            facility_id: facilityId,
            user_number: userNumber,
            status: 'active',
            deleted_at: null,
          }),
        )
        .lean<LeanRecord<AttendanceEnrolmentEntity>>()
        .exec()
      return record ? this.toModel(record) : null
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Finds the active enrolment of an employee in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param facilityId - The facility.
   * @returns The enrolment, or `null`.
   */
  async findActiveByEmployee(
    tenantId: string,
    employeeId: string,
    facilityId: string,
  ): Promise<AttendanceEnrolment | null> {
    const operation = 'AttendanceEnrolmentRepository.findActiveByEmployee'
    if (
      !toObjectId(tenantId) ||
      !toObjectId(employeeId) ||
      !toObjectId(facilityId)
    ) {
      return null
    }
    try {
      const record = await this.model
        .findOne(
          this.toFilter({
            tenant_id: tenantId,
            employee_id: employeeId,
            facility_id: facilityId,
            status: 'active',
            deleted_at: null,
          }),
        )
        .lean<LeanRecord<AttendanceEnrolmentEntity>>()
        .exec()
      return record ? this.toModel(record) : null
    } catch (error: unknown) {
      throw translateMongoError(error, operation)
    }
  }

  /**
   * Finds enrolments, ordered by facility and user number.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The enrolments.
   */
  async findByFilter(
    tenantId: string,
    query: AttendanceEnrolmentQuery = {},
  ): Promise<AttendanceEnrolment[]> {
    const operation = 'AttendanceEnrolmentRepository.findByFilter'
    if (
      !toObjectId(tenantId) ||
      (query.facilityId !== undefined && !toObjectId(query.facilityId)) ||
      (query.employeeId !== undefined && !toObjectId(query.employeeId))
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
            ...(query.employeeId ? { employee_id: query.employeeId } : {}),
            ...(query.status ? { status: query.status } : {}),
          }),
        )
        .sort({ facility_id: 1, user_number: 1, _id: 1 })
        .skip(query.offset ?? 0)
        .limit(query.limit ?? DEFAULT_PAGE_SIZE)
        .lean<LeanRecord<AttendanceEnrolmentEntity>[]>()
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
   * @returns The enrolment.
   */
  protected toModel(
    record: LeanRecord<AttendanceEnrolmentEntity>,
  ): AttendanceEnrolment {
    return {
      id: record._id.toHexString(),
      tenant_id: record.tenant_id.toHexString(),
      schema_version: record.schema_version,
      version: record.version,
      employee_id: record.employee_id.toHexString(),
      facility_id: record.facility_id.toHexString(),
      user_number: record.user_number,
      status: record.status,
      ended_on: record.ended_on,
      created_by: record.created_by,
      created_at: record.created_at,
      updated_at: record.updated_at,
      deleted_at: record.deleted_at,
    }
  }
}
