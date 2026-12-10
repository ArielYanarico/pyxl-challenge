import { Module } from '@nestjs/common';
import { AgentModule } from './agent/agent.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { PolicyModule } from './policy/policy.module';
import { VendorsModule } from './vendors/vendors.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    PolicyModule,
    VendorsModule,
    AgentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
