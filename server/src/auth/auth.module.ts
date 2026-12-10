import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { DemoAuthGuard } from './demo-auth.guard';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [DemoAuthGuard, RolesGuard],
  exports: [DemoAuthGuard, RolesGuard],
})
export class AuthModule {}
