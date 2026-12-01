import { Module } from '@nestjs/common'
import { WorkforceModule } from '@workforce/workforce.module'
import {
  AttendanceDeviceController,
  AttendanceEnrolmentController,
} from './attendance-device.controller'

/**
 * HTTP side of group 10.1: attendance devices and enrolments.
 */
@Module({
  imports: [WorkforceModule],
  controllers: [AttendanceDeviceController, AttendanceEnrolmentController],
})
export class AttendanceDeviceManagementModule {}
