import { createHash } from 'node:crypto'
import { Inject, Injectable } from '@nestjs/common'
import { RepositoryConflictError } from '@utility/database/error'
import { type NewEntity } from '@utility/database/interface'
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@utility/database/transaction'
import { type ActorRef } from '@utility/history/actor'
import { withChangeReason } from '@utility/history/reason'
import { getRequestContext } from '@utility/logger/context'
import { AppLogger } from '@utility/logger/service'
import { type AttendanceDeviceRepository } from '@repository/interface/attendance-device'
import { type AttendanceEnrolmentRepository } from '@repository/interface/attendance-enrolment'
import { type ClockEventRepository } from '@repository/interface/clock-event'
import { type FacilityRepository } from '@repository/interface/facility'
import { type HrImportRepository } from '@repository/interface/hr-import'
import { type ClockEvent } from '@repository/model/clock-event'
import { type HrImport } from '@repository/model/hr-import'
import {
  REPOSITORY_ATTENDANCE_DEVICE,
  REPOSITORY_ATTENDANCE_ENROLMENT,
  REPOSITORY_CLOCK_EVENT,
  REPOSITORY_FACILITY,
  REPOSITORY_HR_IMPORT,
} from '@repository/token'
import { observe } from '../observe'
import { ParameterService } from '../parameter/parameter.service'
import { readCsvBody } from '../rostering/read-csv-body'
import {
  ConflictError,
  ForbiddenError,
  InvalidRequestError,
} from '../workforce.error'
import { parseClockFile, type ParsedClockFile } from './attendance-import'

const NAME = 'AttendanceImportService'

/**
 * Data of a clock event import.
 *
 * @property content - The CSV text of the request body.
 * @property apply - False or missing checks the file; true applies a file that was checked.
 * @property checkId - The `validated` import that checked this same file (needed to apply).
 * @property reason - Why, kept in the change history (applying only).
 */
export interface ImportClockEventsInput {
  content: unknown
  apply?: boolean
  checkId?: string
  reason?: string
}

/**
 * What reading the file found, with the limits that applied.
 *
 * @property sha256 - SHA-256 of the file.
 * @property parsed - The rows and their errors.
 * @property maxErrors - How many row errors a check keeps.
 */
interface FileAnalysis {
  sha256: string
  parsed: ParsedClockFile
  maxErrors: number
}

/**
 * The CSV import of clock events (plan 10 AT4). A check reads the whole file and records the result
 * without storing an event. Applying needs a check of the same file: the client sends the file
 * again with the check's id, because no file is stored, and the service compares the hashes, as
 * the holiday and roster imports do (HR plan 5.2, 5.6).
 */
@Injectable()
export class AttendanceImportService {
  /**
   * @param events - Clock event repository.
   * @param devices - Attendance device repository, to know the clocks a file may name.
   * @param enrolments - Attendance enrolment repository, to match user numbers.
   * @param facilities - Facility repository.
   * @param imports - HR import repository.
   * @param parameters - HR parameters, for the import limits.
   * @param transactions - Transaction manager of the main connection.
   * @param logger - Logger of this service.
   */
  constructor(
    @Inject(REPOSITORY_CLOCK_EVENT)
    private readonly events: ClockEventRepository,
    @Inject(REPOSITORY_ATTENDANCE_DEVICE)
    private readonly devices: AttendanceDeviceRepository,
    @Inject(REPOSITORY_ATTENDANCE_ENROLMENT)
    private readonly enrolments: AttendanceEnrolmentRepository,
    @Inject(REPOSITORY_FACILITY)
    private readonly facilities: FacilityRepository,
    @Inject(REPOSITORY_HR_IMPORT)
    private readonly imports: HrImportRepository,
    @Inject(ParameterService) private readonly parameters: ParameterService,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactions: TransactionManager,
    @Inject(AppLogger) private readonly logger: AppLogger,
  ) {}

  /**
   * Checks a clock event file, or applies a file that was checked.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility the events belong to.
   * @param input - The file and what to do with it.
   * @returns The import record, with its counts and row errors.
   * @throws InvalidRequestError `facility_not_found`, `csv_required`, `empty_file`,
   * `invalid_encoding`, `invalid_csv`, `invalid_header`, `no_rows`, `too_many_rows`,
   * `check_required`, and `check_not_valid` or `check_mismatch` when applying.
   * @throws ConflictError `import_already_applied`.
   * @throws ForbiddenError `actor_required`.
   */
  importFile(
    tenantId: string,
    facilityId: string,
    input: ImportClockEventsInput,
  ): Promise<HrImport> {
    const apply = input.apply === true
    return observe(
      this.logger,
      apply ? 'attendance_import_apply' : 'attendance_import_check',
      `${NAME}.${apply ? 'apply' : 'check'}`,
      async () => {
        await this.assertFacility(tenantId, facilityId)
        const analysis = await this.analyze(tenantId, facilityId, input.content)
        return apply
          ? this.apply(tenantId, facilityId, analysis, input)
          : this.check(tenantId, facilityId, analysis, input.reason)
      },
      'log',
      (result) => ({
        status: result.status,
        rows: result.counts.rows,
        invalid: result.counts.invalid,
        created: result.counts.created,
      }),
    )
  }

  /**
   * Reads and checks the file text: the limits, the CSV, the header and every row.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility the events belong to.
   * @param content - The body of the request.
   * @returns The hash of the file, its rows and the error limit.
   */
  private async analyze(
    tenantId: string,
    facilityId: string,
    content: unknown,
  ): Promise<FileAnalysis> {
    const table = readCsvBody(content)
    const maxRows = Number(
      (await this.parameters.resolve(tenantId, { key: 'IMPORT_MAX_ROWS' })).value,
    )
    const maxErrors = Number(
      (await this.parameters.resolve(tenantId, { key: 'IMPORT_MAX_ERRORS' }))
        .value,
    )
    if (table.rows.length > maxRows) {
      throw new InvalidRequestError(
        'too_many_rows',
        `The file has more than ${maxRows} rows.`,
      )
    }
    const active = await this.devices.findByFilter(tenantId, {
      facilityId,
      status: 'active',
      limit: 1000,
    })
    return {
      sha256: createHash('sha256').update(content as string, 'utf8').digest('hex'),
      parsed: parseClockFile(table, {
        activeDeviceCodes: new Set(active.map((device) => device.code)),
        now: new Date(),
      }),
      maxErrors,
    }
  }

  /**
   * Records the check of a file. No event is stored.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility the events belong to.
   * @param analysis - What reading the file found.
   * @param reason - Optional reason for the change history.
   * @returns The recorded import, `validated` or `invalid`.
   */
  private async check(
    tenantId: string,
    facilityId: string,
    analysis: FileAnalysis,
    reason: string | undefined,
  ): Promise<HrImport> {
    const { parsed } = analysis
    const valid = parsed.errors.length === 0
    const actor = this.actor()
    const write = (): Promise<HrImport> =>
      this.imports.create({
        tenant_id: tenantId,
        kind: 'clock_events',
        target: { facility_id: facilityId },
        file: {
          file_id: `inline:${analysis.sha256.slice(0, 16)}`,
          content_type: 'text/csv',
          sha256: analysis.sha256,
        },
        status: valid ? 'validated' : 'invalid',
        counts: {
          rows: parsed.rows,
          valid: parsed.events.length,
          invalid: parsed.invalidRows,
          created: valid ? parsed.events.length : 0,
          updated: 0,
          skipped: 0,
        },
        errors: parsed.errors.slice(0, analysis.maxErrors),
        uploaded: { by: actor, at: new Date() },
        applied: null,
        failure: null,
      })
    return reason ? withChangeReason(reason, write) : write()
  }

  /**
   * Applies a file that was checked: the events and the import record change in one transaction.
   *
   * @param tenantId - Tenant of the caller.
   * @param facilityId - Facility the events belong to.
   * @param analysis - What reading the file found.
   * @param input - Check id and reason.
   * @returns The applied import.
   */
  private async apply(
    tenantId: string,
    facilityId: string,
    analysis: FileAnalysis,
    input: ImportClockEventsInput,
  ): Promise<HrImport> {
    const actor = this.actor()
    if (!input.checkId) {
      throw new InvalidRequestError(
        'check_required',
        'Applying needs the id of the check of this same file.',
      )
    }
    const check = await this.imports.findOne(input.checkId)
    if (
      !check ||
      check.tenant_id !== tenantId ||
      check.deleted_at ||
      check.kind !== 'clock_events' ||
      !('facility_id' in check.target) ||
      check.target.facility_id !== facilityId ||
      check.status !== 'validated'
    ) {
      throw new InvalidRequestError(
        'check_not_valid',
        'The check was not found for this facility, or it was not valid or was already applied.',
      )
    }
    if (check.file.sha256 !== analysis.sha256) {
      throw new InvalidRequestError(
        'check_mismatch',
        'The file is not the one that was checked.',
      )
    }
    const earlier = await this.imports.findByFilter(tenantId, {
      kind: 'clock_events',
      facilityId,
      status: 'applied',
      sha256: analysis.sha256,
      limit: 1,
    })
    if (earlier.length > 0) {
      throw this.alreadyApplied()
    }
    if (analysis.parsed.errors.length > 0) {
      throw new InvalidRequestError(
        'check_not_valid',
        'The file is no longer valid.',
      )
    }
    const received = new Date()
    const enrolled = new Map<string, string | null>()
    const events: NewEntity<ClockEvent>[] = []
    for (const row of analysis.parsed.events) {
      if (!enrolled.has(row.userNumber)) {
        enrolled.set(
          row.userNumber,
          (
            await this.enrolments.findActiveByUserNumber(
              tenantId,
              facilityId,
              row.userNumber,
            )
          )?.employee_id ?? null,
        )
      }
      events.push({
        tenant_id: tenantId,
        facility_id: facilityId,
        employee_id: enrolled.get(row.userNumber) ?? null,
        user_number: row.userNumber,
        at: row.at,
        direction: row.direction,
        source: { kind: 'import', import_id: check.id },
        received_at: received,
      })
    }
    const write = (): Promise<HrImport> =>
      this.transactions.run(async () => {
        const appended = await this.events.appendMany(events)
        try {
          return await this.imports.update(
            check.id,
            {
              status: 'applied',
              counts: {
                rows: analysis.parsed.rows,
                valid: analysis.parsed.events.length,
                invalid: 0,
                created: appended.stored.length,
                updated: 0,
                skipped: appended.duplicates,
              },
              applied: { by: actor, at: received },
            },
            { expectedVersion: check.version },
          )
        } catch (error: unknown) {
          throw error instanceof RepositoryConflictError
            ? this.alreadyApplied()
            : error
        }
      })
    return input.reason ? withChangeReason(input.reason, write) : write()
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
   * @returns The signed-in actor.
   * @throws ForbiddenError `actor_required`.
   */
  private actor(): ActorRef {
    const actor = getRequestContext()?.actor
    if (!actor) {
      throw new ForbiddenError(
        'actor_required',
        'A signed-in actor is required.',
      )
    }
    return actor
  }

  /**
   * @returns The conflict for a file that was applied before.
   */
  private alreadyApplied(): ConflictError {
    return new ConflictError(
      'import_already_applied',
      'This file was already applied to this facility.',
    )
  }
}
