import { MongooseModule } from '@nestjs/mongoose'
import { MONGO_MAIN_CONNECTION } from '@utility/database/constant'
import { RepositoryModule } from '@utility/database/module'
import { ChangeHistoryModule } from '@utility/history/module'
import { REPOSITORY_ATTENDANCE_DEVICE } from '@repository/token'
import { AttendanceDeviceRepositoryMongo } from './attendance-device'
import {
  AttendanceDeviceEntity,
  AttendanceDeviceSchema,
} from './schema/attendance-device'

/**
 * Registers the attendance device repository under `REPOSITORY_ATTENDANCE_DEVICE`.
 */
export const AttendanceDeviceRepositoryModule = RepositoryModule.forFeature({
  imports: [
    MongooseModule.forFeature(
      [{ name: AttendanceDeviceEntity.name, schema: AttendanceDeviceSchema }],
      MONGO_MAIN_CONNECTION,
    ),
    ChangeHistoryModule,
  ],
  repositories: [
    {
      provide: REPOSITORY_ATTENDANCE_DEVICE,
      useClass: AttendanceDeviceRepositoryMongo,
    },
  ],
})
