import { Global, Module } from '@nestjs/common';
import { DB_PATH_TOKEN, DatabaseService } from './database.service';

@Global()
@Module({
  providers: [
    {
      provide: DB_PATH_TOKEN,
      useFactory: () => process.env.DB_PATH ?? './data/newco.db',
    },
    DatabaseService,
  ],
  exports: [DatabaseService],
})
export class DatabaseModule {}
