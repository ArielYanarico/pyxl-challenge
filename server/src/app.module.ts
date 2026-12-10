import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { PolicyModule } from './policy/policy.module';

@Module({
  imports: [DatabaseModule, AuthModule, PolicyModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
