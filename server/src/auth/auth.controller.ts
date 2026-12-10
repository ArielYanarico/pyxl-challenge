import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { AuthUser } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly database: DatabaseService) {}

  @Get('demo-users')
  listDemoUsers(): AuthUser[] {
    return this.database.db
      .prepare('SELECT id, name, email, role FROM users ORDER BY id ASC')
      .all() as unknown as AuthUser[];
  }
}
