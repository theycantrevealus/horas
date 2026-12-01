import { Inject, Injectable } from '@nestjs/common'
import {
  RepositoryConflictError,
  RepositoryNotFoundError,
} from '@utility/database/error'
import { type NewEntity } from '@utility/database/interface'
import { withChangeReason } from '@utility/history/reason'
import { AppLogger } from '@utility/logger/service'
import { type AttendanceDeviceRepository } from '@repository/interface/attendance-device'
import { type AttendanceEnrolmentRepository } from '@repository/interface/attendance-enrolment'
import {
  type ClockEventRepository,
  type UnmatchedEventQuery,
} from '@repository/interface/clock-event'
import { type EmployeeRepository } from '@repository/interface/employee'
import { type FacilityRepository } from '@repository/interface/facility'
import { type AttendanceDevice } from '@repository/model/attendance-device'
import {
  type ClockDirection,
  type ClockEvent,
} from '@repository/model/clock-event'
import {
  REPOSITORY_ATTENDANCE_DEVICE,
  REPOSITORY_ATTENDANCE_ENROLMENT,
  REPOSITORY_CLOCK_EVENT,
  REPOSITORY_EMPLOYEE,
  REPOSITORY_FACILITY,
} from '@repository/token'
import { observe } from '../observe'
import { InvalidRequestError, NotFoundError } from '../workforce.error'
import {
  BATCH_LIMITS,
  normalizeDeviceCode,
  normalizeDeviceEventId,
  normalizeUserNumber,
  parseDirection,
  parseInstant,
} from './attendance-rules'

const NAME = 'ClockEventService'

/**
 * One event of a device batch, as the device gateway sends it.
 *
 * @property deviceCode - Code of the clock that reported it.
 * @property deviceEventId - Identifier the clock gave the event, unique per clock.
 * @property userNumber - The number on the clock.
 * @property at - The instant, ISO 8601 with a time zone.
 * @property direction - In, out or unknown; missing is unknown.
 */
export interface ClockEventInput {
  deviceCode: string
  deviceEventId: string
  userNumber: string
  at: string
  direction?: ClockDirection
}

/**
 * A batch of events of one facility.
 *
 * @property events - The events, 1 to 500.
 */
export interface IngestBatch {
  events: ClockEventInput[]
}

/**
 * What a batch did (plan 10 AT3).
 *
 * @property stored - Events that were new.
 * @property duplicates - Events that were already stored; not an error.
 * @property unmatched - Stored events whose user number has no active enrolment.
 * @property refused - Events refused one by one, by position in the batch and a code.
 */
export interface IngestResult {
  stored: number
  duplicates: number
  unmatched: number
  refused: { index: number; code: string }[]
}

/**
 * Data of a resolution.
 *
 * @property employeeId - The employee the event belongs to.
 * @property reason - Why, kept in the change history.
 */
export interface ResolveEventInput {
  employeeId: string
  reason?: string
}

/**
 * The clock events of a tenant (plan 10 AT3): takes batches from the device gateway, lists the
 * events nobody could be matched to and lets HR assign one. Events hold the user number, the
 * instant and the origin only (`HR-ATT-001`); a device event is stored once (`HR-ATT-002`) and an
 * unknown user number stays unmatched (`HR-ATT-003`).
 */
@Injectable()
export class ClockEventService {
  /**
   * @param events - Clock event repository.
   * @param devices - Attendance device repository.
   * @param enrolments - Attendance enrolment repository.
   * @param employees - Employee repository.
   * @param facilities - Facility repository.
   * @param logger - Logger of this service.
   */
  constructor(
    @Inject(REPOSITORY_CLOCK_EVENT)
    private readonly events: ClockEventRepository,
    @Inject(REPOSITORY_ATTENDANCE_DEVICE)
    private readonly devices: AttendanceDeviceRepository,
    @Inject(REPOSITORY_ATTENDANCE_ENROLMENT)
    private readonly enrolments: AttendanceEnrolmentRepository,
    @Inject(REPOSITORY_EMPLOYEE)
    private readonly employees: EmployeeRepository,
    @Inject(REPOSITORY_FACILITY)
    private readonly facilities: FacilityRepository,
    @Inject(AppLogger) private readonly logger: AppLogger,
  ) {}

  /**
   * Stores a batch of events of one facility. A bad event is refused on its own and never fails
   * the batch; a repeated device event counts as a duplicate.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility of the batch.
   * @param batch - The events.
   * @returns What the batch did.
   * @throws InvalidRequestError `invalid_batch` or `facility_not_found`.
   */
  ingest(
    tenantId: string,
    facilityId: string,
    batch: IngestBatch,
  ): Promise<IngestResult> {
    return observe(
      this.logger,
      'attendance_events_ingest',
      `${NAME}.ingest`,
      async () => {
        const sent = batch.events
        if (
          !Array.isArray(sent) ||
          sent.length < 1 ||
          sent.length > BATCH_LIMITS.maxBatch
        ) {
          throw new InvalidRequestError(
            'invalid_batch',
            `A batch has 1 to ${BATCH_LIMITS.maxBatch} events.`,
          )
        }
        await this.assertFacility(tenantId, facilityId)
        const result = await this.store(tenantId, facilityId, sent)
        return result
      },
      'log',
      (result) => ({
        stored: result.stored,
        duplicates: result.duplicates,
        unmatched: result.unmatched,
        refused: result.refused.length,
      }),
    )
  }

  /**
   * Lists the events that have no employee, oldest received first. Writes no log entry (a read).
   *
   * @param tenantId - Tenant of the caller.
   * @param query - Optional facility filter and paging.
   * @returns The unmatched events.
   */
  listUnmatched(
    tenantId: string,
    query: UnmatchedEventQuery,
  ): Promise<ClockEvent[]> {
    return this.events.findUnmatched(tenantId, query)
  }

  /**
   * Assigns an employee to an unmatched event (plan 10 AT3). The employee may have separated: an
   * old event can still be resolved.
   *
   * @param tenantId - Tenant of the caller.
   * @param id - Event identifier.
   * @param input - The employee and an optional reason.
   * @returns The event with its employee.
   * @throws NotFoundError `event_not_found`.
   * @throws InvalidRequestError `employee_not_found` or `event_matched`.
   */
  resolve(
    tenantId: string,
    id: string,
    input: ResolveEventInput,
  ): Promise<ClockEvent> {
    return observe(
      this.logger,
      'attendance_event_resolve',
      `${NAME}.resolve`,
      async () => {
        const event = await this.events.findOne(id)
        if (!event || event.tenant_id !== tenantId || event.deleted_at) {
          throw new NotFoundError(
            'event_not_found',
            'The clock event was not found.',
          )
        }
        if (event.employee_id !== null) {
          throw this.matched()
        }
        const employee = await this.employees.findOne(input.employeeId)
        if (
          !employee ||
          employee.tenant_id !== tenantId ||
          employee.deleted_at
        ) {
          throw new InvalidRequestError(
            'employee_not_found',
            'The employee was not found.',
          )
        }
        const write = (): Promise<ClockEvent> =>
          this.events.assignEmployee(event.id, employee.id)
        try {
          return await (input.reason
            ? withChangeReason(input.reason, write)
            : write())
        } catch (error: unknown) {
          if (error instanceof RepositoryConflictError) {
            throw this.matched()
          }
          if (error instanceof RepositoryNotFoundError) {
            throw new NotFoundError(
              'event_not_found',
              'The clock event was not found.',
            )
          }
          throw error
        }
      },
    )
  }

  /**
   * Checks each event, matches it to an enrolment and stores the good ones.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility of the batch.
   * @param sent - The events as sent.
   * @returns What the batch did.
   */
  private async store(
    tenantId: string,
    facilityId: string,
    sent: ClockEventInput[],
  ): Promise<IngestResult> {
    const now = new Date()
    const oldest = now.getTime() - BATCH_LIMITS.maxAgeDays * 86_400_000
    const latest = now.getTime() + BATCH_LIMITS.maxFutureMinutes * 60_000
    const deviceCache = new Map<string, AttendanceDevice | null>()
    const employeeCache = new Map<string, string | null>()
    const refused: IngestResult['refused'] = []
    const accepted: NewEntity<ClockEvent>[] = []
    for (const [index, item] of sent.entries()) {
      const checked = await this.check(item, {
        tenantId,
        facilityId,
        oldest,
        latest,
        devices: deviceCache,
      })
      if ('code' in checked) {
        refused.push({ index, code: checked.code })
        continue
      }
      if (!employeeCache.has(checked.userNumber)) {
        employeeCache.set(
          checked.userNumber,
          (
            await this.enrolments.findActiveByUserNumber(
              tenantId,
              facilityId,
              checked.userNumber,
            )
          )?.employee_id ?? null,
        )
      }
      accepted.push({
        tenant_id: tenantId,
        facility_id: facilityId,
        employee_id: employeeCache.get(checked.userNumber) ?? null,
        user_number: checked.userNumber,
        at: checked.at,
        direction: checked.direction,
        source: {
          kind: 'device',
          device_id: checked.device.id,
          device_event_id: checked.deviceEventId,
        },
        received_at: now,
      })
    }
    const appended = await this.append(accepted)
    return {
      stored: appended.stored.length,
      duplicates: appended.duplicates,
      unmatched: appended.stored.filter((event) => event.employee_id === null)
        .length,
      refused,
    }
  }

  /**
   * Stores events; when another request stored the same device event meanwhile, sends them once
   * more so the repeats are counted as duplicates.
   *
   * @param events - The events to store.
   * @returns The new events and the number of duplicates.
   */
  private async append(
    events: NewEntity<ClockEvent>[],
  ): Promise<{ stored: ClockEvent[]; duplicates: number }> {
    try {
      return await this.events.appendMany(events)
    } catch (error: unknown) {
      if (error instanceof RepositoryConflictError) {
        return this.events.appendMany(events)
      }
      throw error
    }
  }

  /**
   * Checks one event of a batch.
   *
   * @param item - The event as sent.
   * @param context - The batch's tenant and facility, the time limits and the device cache.
   * @returns The cleaned event with its device, or the code that refuses it.
   */
  private async check(
    item: ClockEventInput,
    context: {
      tenantId: string
      facilityId: string
      oldest: number
      latest: number
      devices: Map<string, AttendanceDevice | null>
    },
  ): Promise<
    | { code: string }
    | {
        userNumber: string
        deviceEventId: string
        at: Date
        direction: ClockDirection
        device: AttendanceDevice
      }
  > {
    const code = normalizeDeviceCode(
      typeof item?.deviceCode === 'string' ? item.deviceCode : '',
    )
    const userNumber = normalizeUserNumber(
      typeof item?.userNumber === 'string' ? item.userNumber : '',
    )
    const deviceEventId = normalizeDeviceEventId(item?.deviceEventId)
    const at = parseInstant(item?.at)
    const direction = parseDirection(item?.direction)
    if (
      userNumber === null ||
      deviceEventId === null ||
      at === null ||
      direction === null
    ) {
      return { code: 'invalid_event' }
    }
    if (at.getTime() < context.oldest) {
      return { code: 'event_too_old' }
    }
    if (at.getTime() > context.latest) {
      return { code: 'event_in_future' }
    }
    if (code === null) {
      return { code: 'device_unknown' }
    }
    if (!context.devices.has(code)) {
      const device = await this.devices.findByCode(
        context.tenantId,
        context.facilityId,
        code,
      )
      context.devices.set(code, device?.status === 'active' ? device : null)
    }
    const device = context.devices.get(code)
    return device
      ? { userNumber, deviceEventId, at, direction, device }
      : { code: 'device_unknown' }
  }

  /**
   * Checks that a facility exists in the tenant. A missing, foreign and malformed facility give
   * one answer, so nothing leaks across tenants.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility identifier.
   * @throws InvalidRequestError `facility_not_found`.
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
  }

  /**
   * @returns The rejection for an event that already has an employee.
   */
  private matched(): InvalidRequestError {
    return new InvalidRequestError(
      'event_matched',
      'The clock event already belongs to an employee.',
    )
  }
}
