import { MongooseModule } from '@nestjs/mongoose'
import { MONGO_MAIN_CONNECTION } from '@utility/database/constant'
import { RepositoryModule } from '@utility/database/module'
import { ChangeHistoryModule } from '@utility/history/module'
import { REPOSITORY_CLOCK_EVENT } from '@repository/token'
import { ClockEventRepositoryMongo } from './clock-event'
import { ClockEventEntity, ClockEventSchema } from './schema/clock-event'

/**
 * Registers the clock event repository under `REPOSITORY_CLOCK_EVENT`.
 */
export const ClockEventRepositoryModule = RepositoryModule.forFeature({
  imports: [
    MongooseModule.forFeature(
      [{ name: ClockEventEntity.name, schema: ClockEventSchema }],
      MONGO_MAIN_CONNECTION,
    ),
    ChangeHistoryModule,
  ],
  repositories: [
    {
      provide: REPOSITORY_CLOCK_EVENT,
      useClass: ClockEventRepositoryMongo,
    },
  ],
})
