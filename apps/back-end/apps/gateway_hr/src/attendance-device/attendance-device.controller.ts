import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common'
import { type AttendanceDevice } from '@repository/model/attendance-device'
import { type AttendanceEnrolment } from '@repository/model/attendance-enrolment'
import { type AuthenticatedUser } from '@identity/authenticated-user'
import { CurrentUser, RequirePermissions } from '@identity/guard/decorators'
import { PERMISSIONS } from '@identity/permission'
import { AttendanceDeviceService } from '@workforce/attendance/device.service'
import { AttendanceEnrolmentService } from '@workforce/attendance/enrolment.service'
import {
  CreateAttendanceDeviceDto,
  CreateAttendanceEnrolmentDto,
  ListAttendanceDevicesDto,
  ListAttendanceEnrolmentsDto,
  UpdateAttendanceDeviceDto,
  VersionedReasonDto,
} from './attendance-device.dto'

/**
 * The attendance devices (clocks) of the signed-in user's tenant.
 */
@Controller({ path: 'attendance-devices', version: '1' })
export class AttendanceDeviceController {
  /**
   * @param devices - Attendance device service.
   */
  constructor(private readonly devices: AttendanceDeviceService) {}

  /**
   * Handles `GET /v1/attendance-devices`: lists devices, ordered by facility and code.
   *
   * @param user - Signed-in user.
   * @param query - Optional filters and paging.
   * @returns The devices.
   */
  @Get()
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_READ)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListAttendanceDevicesDto,
  ): Promise<AttendanceDevice[]> {
    return this.devices.list(user.tenant_id, {
      facilityId: query.facilityId,
      status: query.status,
      kind: query.kind,
      limit: query.limit,
      offset: query.offset,
    })
  }

  /**
   * Handles `POST /v1/attendance-devices`: defines a device.
   *
   * @param user - Signed-in user.
   * @param body - The device.
   * @returns The created device.
   */
  @Post()
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateAttendanceDeviceDto,
  ): Promise<AttendanceDevice> {
    return this.devices.create(user.tenant_id, {
      facilityId: body.facilityId,
      code: body.code,
      kind: body.kind,
      name: body.name ?? [],
      reason: body.reason,
    })
  }

  /**
   * Handles `PATCH /v1/attendance-devices/:id`: edits the kind or the name of a device.
   *
   * @param user - Signed-in user.
   * @param id - Device identifier.
   * @param body - Fields to change.
   * @returns The updated device.
   */
  @Patch(':id')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateAttendanceDeviceDto,
  ): Promise<AttendanceDevice> {
    return this.devices.update(user.tenant_id, id, {
      kind: body.kind,
      name: body.name,
      version: body.version,
      reason: body.reason,
    })
  }

  /**
   * Handles `POST /v1/attendance-devices/:id/retire`: retires a device for good.
   *
   * @param user - Signed-in user.
   * @param id - Device identifier.
   * @param body - Optional version and reason.
   * @returns The retired device.
   */
  @Post(':id/retire')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE)
  retire(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: VersionedReasonDto,
  ): Promise<AttendanceDevice> {
    return this.devices.retire(user.tenant_id, id, body)
  }
}

/**
 * The attendance enrolments (employee to user number links) of the signed-in user's tenant.
 */
@Controller({ path: 'attendance-enrolments', version: '1' })
export class AttendanceEnrolmentController {
  /**
   * @param enrolments - Attendance enrolment service.
   */
  constructor(private readonly enrolments: AttendanceEnrolmentService) {}

  /**
   * Handles `GET /v1/attendance-enrolments`: lists enrolments, ordered by facility and user number.
   *
   * @param user - Signed-in user.
   * @param query - Optional filters and paging.
   * @returns The enrolments.
   */
  @Get()
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_READ)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListAttendanceEnrolmentsDto,
  ): Promise<AttendanceEnrolment[]> {
    return this.enrolments.list(user.tenant_id, {
      facilityId: query.facilityId,
      employeeId: query.employeeId,
      status: query.status,
      limit: query.limit,
      offset: query.offset,
    })
  }

  /**
   * Handles `POST /v1/attendance-enrolments`: enrols an employee under a user number.
   *
   * @param user - Signed-in user.
   * @param body - The enrolment.
   * @returns The created enrolment.
   */
  @Post()
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateAttendanceEnrolmentDto,
  ): Promise<AttendanceEnrolment> {
    return this.enrolments.create(user.tenant_id, {
      employeeId: body.employeeId,
      facilityId: body.facilityId,
      userNumber: body.userNumber,
      reason: body.reason,
    })
  }

  /**
   * Handles `POST /v1/attendance-enrolments/:id/end`: ends an enrolment and frees its number.
   *
   * @param user - Signed-in user.
   * @param id - Enrolment identifier.
   * @param body - Optional version and reason.
   * @returns The ended enrolment.
   */
  @Post(':id/end')
  @RequirePermissions(PERMISSIONS.WORKFORCE_ATTENDANCE_DEVICE_WRITE)
  end(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: VersionedReasonDto,
  ): Promise<AttendanceEnrolment> {
    return this.enrolments.end(user.tenant_id, id, body)
  }
}
