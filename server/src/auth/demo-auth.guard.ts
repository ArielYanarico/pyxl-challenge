import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { AuthenticatedRequest, AuthUser } from './auth.types';

@Injectable()
export class DemoAuthGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const rawHeader = request.headers['x-demo-user-id'];
    const userId = Array.isArray(rawHeader)
      ? rawHeader[0]?.trim()
      : rawHeader?.trim();

    if (!userId) {
      throw new UnauthorizedException('Missing x-demo-user-id header');
    }

    const user = this.database.db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(userId) as AuthUser | undefined;

    if (!user) {
      throw new UnauthorizedException(`Unknown demo user: ${userId}`);
    }

    request.user = user;
    return true;
  }
}
