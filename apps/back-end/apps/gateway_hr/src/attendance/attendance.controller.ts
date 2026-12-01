import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  ValidationPipe,
} from '@nestjs/common'
import { type ClockEvent } from '@repository/model/clock-event'
import { type HrImport } from '@repository/model/hr-import'
import { type AuthenticatedUser } from '@identity/authenticated-user'
import { CurrentUser, RequirePermissions } from '@identity/guard/decorators'
import { PERMISSIONS } from '@identity/permission'
import { AttendanceImportService } from '@workforce/attendance/attendance-import.service'
import {
  ClockEventService,
  type IngestResult,
} from '@workforce/attendance/clock-event.service'
import {
  ImportEventsQueryDto,
  IngestEventsDto,
  ListUnmatchedEventsDto,
  ResolveEventDto,
} from './attendance.dto'

/**
 * Checks a batch body strictly: a field that the DTOs do not name answers 400. The application's
 * global pipe only strips such fields; a batch has to refuse them, because a clock must never be
 * able to send biometric data or a location (`HR-ATT-001`). The route takes the body as `unknown`
 * so the global pipe leaves it alone and this pipe is the one that checks it.
 */
const STRICT_BATCH = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  expectedType: IngestEventsDto,
})

/**
 * The clock events of the signed-in user's tenant: batches from the device gateway, CSV imports and
 * the events nobody could be matched to.
 */
@Controller({ path: 'attendance', version: '1' })
export class AttendanceController {
  /**
   * @param events - Clock event service.
   * @param imports - Clock event import service.
   */
  constructor(
    private readonly events: ClockEventService,
    private readonly imports: AttendanceImportService,
  ) {}

  /**
   * Handles `POST /v1/attendance/events`: stores a batch of events from the devices of a facility.
   * A repeated event is a duplicate, not an error; a bad event is refused on its own.
   *
   * @param user - Signed-in account of the device gateway.
   * @param body - The facility and its events.
   * @returns What the batch did.
   */
  @Post('events')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_INGEST)
  ingest(
    @CurrentUser() user: AuthenticatedUser,
    @Body(STRICT_BATCH) body: unknown,
  ): Promise<IngestResult> {
    const batch = body as IngestEventsDto
    return this.events.ingest(user.tenant_id, batch.facilityId, {
      events: batch.events as never,
    })
  }

  /**
   * Handles `POST /v1/attendance/imports`: checks a CSV file of clock events (the request body,
   * content type `text/csv`), or applies a file that was checked.
   *
   * @param user - Signed-in user.
   * @param query - The facility, whether to apply, the check and the reason.
   * @param body - The CSV text; anything else is refused by the service.
   * @returns The import record, with its counts and row errors.
   */
  @Post('imports')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_IMPORT)
  importFile(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ImportEventsQueryDto,
    @Body() body: unknown,
  ): Promise<HrImport> {
    return this.imports.importFile(user.tenant_id, query.facilityId, {
      content: body,
      apply: query.apply,
      checkId: query.checkId,
      reason: query.reason,
    })
  }

  /**
   * Handles `GET /v1/attendance/unmatched-events`: lists the events whose user number has no
   * active enrolment, oldest received first.
   *
   * @param user - Signed-in user.
   * @param query - Optional facility and paging.
   * @returns The unmatched events.
   */
  @Get('unmatched-events')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_READ)
  listUnmatched(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListUnmatchedEventsDto,
  ): Promise<ClockEvent[]> {
    return this.events.listUnmatched(user.tenant_id, {
      facilityId: query.facilityId,
      limit: query.limit,
      offset: query.offset,
    })
  }

  /**
   * Handles `POST /v1/attendance/unmatched-events/:id/resolve`: assigns an employee to an
   * unmatched event.
   *
   * @param user - Signed-in user.
   * @param id - Event identifier.
   * @param body - The employee and an optional reason.
   * @returns The event with its employee.
   */
  @Post('unmatched-events/:id/resolve')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_RESOLVE)
  resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: ResolveEventDto,
  ): Promise<ClockEvent> {
    return this.events.resolve(user.tenant_id, id, {
      employeeId: body.employeeId,
      reason: body.reason,
    })
  }
}
