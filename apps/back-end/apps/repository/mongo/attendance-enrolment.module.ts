import { MongooseModule } from '@nestjs/mongoose'
import { MONGO_MAIN_CONNECTION } from '@utility/database/constant'
import { RepositoryModule } from '@utility/database/module'
import { ChangeHistoryModule } from '@utility/history/module'
import { REPOSITORY_ATTENDANCE_ENROLMENT } from '@repository/token'
import { AttendanceEnrolmentRepositoryMongo } from './attendance-enrolment'
import {
  AttendanceEnrolmentEntity,
  AttendanceEnrolmentSchema,
} from './schema/attendance-enrolment'

/**
 * Registers the attendance enrolment repository under `REPOSITORY_ATTENDANCE_ENROLMENT`.
 */
export const AttendanceEnrolmentRepositoryModule = RepositoryModule.forFeature({
  imports: [
    MongooseModule.forFeature(
      [{ name: AttendanceEnrolmentEntity.name, schema: AttendanceEnrolmentSchema }],
      MONGO_MAIN_CONNECTION,
    ),
    ChangeHistoryModule,
  ],
  repositories: [
    {
      provide: REPOSITORY_ATTENDANCE_ENROLMENT,
      useClass: AttendanceEnrolmentRepositoryMongo,
    },
  ],
})
