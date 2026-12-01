import { Inject, Injectable } from '@nestjs/common'
import {
  RepositoryConflictError,
  RepositoryNotFoundError,
} from '@utility/database/error'
import { withChangeReason } from '@utility/history/reason'
import { AppLogger } from '@utility/logger/service'
import {
  type AttendanceDeviceQuery,
  type AttendanceDeviceRepository,
} from '@repository/interface/attendance-device'
import { type FacilityRepository } from '@repository/interface/facility'
import {
  type AttendanceDevice,
  type AttendanceDeviceKind,
} from '@repository/model/attendance-device'
import { type LocalizedText } from '@repository/model/common/localized-text'
import {
  REPOSITORY_ATTENDANCE_DEVICE,
  REPOSITORY_FACILITY,
} from '@repository/token'
import { observe } from '../observe'
import { normalizeLocalizedTexts } from '../structure/localized-texts'
import {
  ConflictError,
  InvalidRequestError,
  NotFoundError,
} from '../workforce.error'
import {
  ATTENDANCE_LIMITS,
  isDeviceKind,
  normalizeDeviceCode,
} from './attendance-rules'

const NAME = 'AttendanceDeviceService'

/**
 * Limits of the name of a device.
 */
const NAME_LIMITS = {
  maxItems: ATTENDANCE_LIMITS.nameItems,
  maxLength: ATTENDANCE_LIMITS.nameLength,
}

/**
 * Data of a new device.
 *
 * @property facilityId - Facility where the clock is.
 * @property code - Device code, for example `LOBI-1`.
 * @property kind - Kind of clock.
 * @property name - Name per language.
 * @property reason - Why, kept in the change history.
 */
export interface CreateDeviceInput {
  facilityId: string
  code: string
  kind: AttendanceDeviceKind
  name: LocalizedText[]
  reason?: string
}

/**
 * Fields of an edit; each is optional and a field that is sent replaces the old value.
 *
 * @property kind - New kind of clock.
 * @property name - New name per language.
 * @property version - Version the caller read.
 * @property reason - Why, kept in the change history.
 */
export interface UpdateDeviceInput {
  kind?: AttendanceDeviceKind
  name?: LocalizedText[]
  version?: number
  reason?: string
}

/**
 * Data of a retirement.
 *
 * @property version - Version the caller read.
 * @property reason - Why, kept in the change history.
 */
export interface RetireDeviceInput {
  version?: number
  reason?: string
}

/**
 * The clocks of a tenant's facilities (plan 10 AT1): list, define, edit and retire. Never deletes;
 * the facility and the code are fixed after creation and a code is never reused. A device holds no
 * biometric data (`HR-ATT-001`).
 */
@Injectable()
export class AttendanceDeviceService {
  /**
   * @param devices - Attendance device repository.
   * @param facilities - Facility repository.
   * @param logger - Logger of this service.
   */
  constructor(
    @Inject(REPOSITORY_ATTENDANCE_DEVICE)
    private readonly devices: AttendanceDeviceRepository,
    @Inject(REPOSITORY_FACILITY)
    private readonly facilities: FacilityRepository,
    @Inject(AppLogger) private readonly logger: AppLogger,
  ) {}

  /**
   * Lists devices ordered by facility and code. Writes no log entry (a read).
   *
   * @param tenantId - Tenant of the caller.
   * @param query - Optional filters and paging.
   * @returns The devices.
   */
  list(
    tenantId: string,
    query: AttendanceDeviceQuery,
  ): Promise<AttendanceDevice[]> {
    return this.devices.findByFilter(tenantId, query)
  }

  /**
   * Defines a device (AT1).
   *
   * @param tenantId - Tenant of the caller.
   * @param input - The device.
   * @returns The created device.
   * @throws InvalidRequestError `invalid_code`, `invalid_kind`, `invalid_name`,
   * `facility_not_found` or `facility_inactive`.
   * @throws ConflictError `device_exists`.
   */
  create(
    tenantId: string,
    input: CreateDeviceInput,
  ): Promise<AttendanceDevice> {
    return observe(
      this.logger,
      'attendance_device_create',
      `${NAME}.create`,
      async () => {
        const code = normalizeDeviceCode(input.code ?? '')
        if (code === null) {
          throw new InvalidRequestError(
            'invalid_code',
            'The code must have 1 to 32 letters, digits or hyphens, for example LOBI-1.',
          )
        }
        this.assertKind(input.kind)
        const name = this.cleanName(input.name)
        await this.assertFacility(tenantId, input.facilityId)
        if (await this.devices.findByCode(tenantId, input.facilityId, code)) {
          throw this.exists()
        }
        const write = (): Promise<AttendanceDevice> =>
          this.devices.create({
            tenant_id: tenantId,
            facility_id: input.facilityId,
            code,
            kind: input.kind,
            name,
            status: 'active',
          })
        try {
          return await (input.reason
            ? withChangeReason(input.reason, write)
            : write())
        } catch (error: unknown) {
          // Two requests with the same code at once: the unique index decided.
          throw error instanceof RepositoryConflictError ? this.exists() : error
        }
      },
    )
  }

  /**
   * Edits an active device: its kind and its name. The facility and the code never change.
   *
   * @param tenantId - Tenant of the caller.
   * @param id - Device identifier.
   * @param input - Fields to change, optional version and reason.
   * @returns The updated device.
   * @throws NotFoundError `device_not_found`.
   * @throws InvalidRequestError `empty_update`, `device_retired`, `invalid_kind` or `invalid_name`.
   * @throws ConflictError `stale_version`.
   */
  update(
    tenantId: string,
    id: string,
    input: UpdateDeviceInput,
  ): Promise<AttendanceDevice> {
    return observe(
      this.logger,
      'attendance_device_update',
      `${NAME}.update`,
      async () => {
        const device = await this.loadActive(tenantId, id)
        if (input.kind === undefined && input.name === undefined) {
          throw new InvalidRequestError(
            'empty_update',
            'Send at least one field to change.',
          )
        }
        if (input.kind !== undefined) {
          this.assertKind(input.kind)
        }
        const name =
          input.name === undefined ? undefined : this.cleanName(input.name)
        this.assertVersion(device, input.version)
        return this.write(input.reason, () =>
          this.devices.update(
            device.id,
            {
              ...(input.kind === undefined ? {} : { kind: input.kind }),
              ...(name === undefined ? {} : { name }),
            },
            { expectedVersion: input.version },
          ),
        )
      },
    )
  }

  /**
   * Retires a device: its events are refused from then on. Final; the code is never reused.
   *
   * @param tenantId - Tenant of the caller.
   * @param id - Device identifier.
   * @param input - Optional version and reason.
   * @returns The retired device.
   * @throws NotFoundError `device_not_found`.
   * @throws InvalidRequestError `device_retired`.
   * @throws ConflictError `stale_version`.
   */
  retire(
    tenantId: string,
    id: string,
    input: RetireDeviceInput,
  ): Promise<AttendanceDevice> {
    return observe(
      this.logger,
      'attendance_device_retire',
      `${NAME}.retire`,
      async () => {
        const device = await this.loadActive(tenantId, id)
        this.assertVersion(device, input.version)
        return this.write(input.reason, () =>
          this.devices.update(
            device.id,
            { status: 'retired' },
            { expectedVersion: input.version },
          ),
        )
      },
    )
  }

  /**
   * Checks a kind of clock.
   *
   * @param kind - Kind as sent.
   * @throws InvalidRequestError `invalid_kind`.
   */
  private assertKind(kind: unknown): asserts kind is AttendanceDeviceKind {
    if (!isDeviceKind(kind)) {
      throw new InvalidRequestError(
        'invalid_kind',
        'The kind must be fingerprint, face, card or other.',
      )
    }
  }

  /**
   * Cleans the name of a device.
   *
   * @param name - Name as sent.
   * @returns The cleaned texts.
   * @throws InvalidRequestError `invalid_name`.
   */
  private cleanName(name: LocalizedText[]): LocalizedText[] {
    const cleaned = normalizeLocalizedTexts(name ?? [], NAME_LIMITS)
    if (cleaned === null) {
      throw new InvalidRequestError(
        'invalid_name',
        'The name needs 1 to 10 texts of 1 to 200 characters, one per language.',
      )
    }
    return cleaned
  }

  /**
   * Checks that a facility exists in the tenant and is active. A missing, foreign and malformed
   * facility give one answer, so nothing leaks across tenants.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility identifier.
   * @throws InvalidRequestError `facility_not_found` or `facility_inactive`.
   */
  private async assertFacility(
    tenantId: string,
    facilityId: string,
  ): Promise<void> {
    const facility = await this.facilities.findOne(facilityId)
    if (!facility || facility.tenant_id !== tenantId || facility.deleted_at) {
      throw new InvalidRequestError(
        'facility_not_found',
        'The facility was not found.',
      )
    }
    if (facility.status !== 'active') {
      throw new InvalidRequestError(
        'facility_inactive',
        'The facility is not active.',
      )
    }
  }

  /**
   * Loads a device that is still active.
   *
   * @param tenantId - Tenant of the caller.
   * @param id - Device identifier.
   * @returns The device.
   * @throws NotFoundError `device_not_found`.
   * @throws InvalidRequestError `device_retired`.
   */
  private async loadActive(
    tenantId: string,
    id: string,
  ): Promise<AttendanceDevice> {
    const device = await this.devices.findOne(id)
    if (!device || device.tenant_id !== tenantId || device.deleted_at) {
      throw this.notFound()
    }
    if (device.status === 'retired') {
      throw new InvalidRequestError(
        'device_retired',
        'The device is retired and cannot be changed.',
      )
    }
    return device
  }

  /**
   * Refuses a stale version before any write.
   *
   * @param device - The device as read.
   * @param version - Version the caller read.
   * @throws ConflictError `stale_version`.
   */
  private assertVersion(
    device: AttendanceDevice,
    version: number | undefined,
  ): void {
    if (version !== undefined && version !== device.version) {
      throw this.stale()
    }
  }

  /**
   * Runs a repository write, with the change reason when given, and turns repository rejections
   * into workforce errors.
   *
   * @param reason - Optional reason for the change history.
   * @param write - The repository call.
   * @returns What the call returns.
   */
  private async write(
    reason: string | undefined,
    write: () => Promise<AttendanceDevice>,
  ): Promise<AttendanceDevice> {
    try {
      return await (reason ? withChangeReason(reason, write) : write())
    } catch (error: unknown) {
      if (error instanceof RepositoryConflictError) {
        throw this.stale()
      }
      if (error instanceof RepositoryNotFoundError) {
        throw this.notFound()
      }
      throw error
    }
  }

  /**
   * @returns The not-found error for a device.
   */
  private notFound(): NotFoundError {
    return new NotFoundError('device_not_found', 'The device was not found.')
  }

  /**
   * @returns The conflict for a second device with the same code in a facility.
   */
  private exists(): ConflictError {
    return new ConflictError(
      'device_exists',
      'A device with this code already exists in the facility.',
    )
  }

  /**
   * @returns The conflict for a stale version.
   */
  private stale(): ConflictError {
    return new ConflictError(
      'stale_version',
      'The device was changed by someone else. Reload it and try again.',
    )
  }
}
