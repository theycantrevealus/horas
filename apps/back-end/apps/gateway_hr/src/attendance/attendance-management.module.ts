import { Module } from '@nestjs/common'
import { WorkforceModule } from '@workforce/workforce.module'
import { CsvBodyParser } from '../http/csv-body'
import { AttendanceController } from './attendance.controller'

/**
 * HTTP side of group 10.1: clock events from devices and files, and the unmatched ones.
 */
@Module({
  imports: [WorkforceModule],
  controllers: [AttendanceController],
  providers: [CsvBodyParser],
})
export class AttendanceManagementModule {}
