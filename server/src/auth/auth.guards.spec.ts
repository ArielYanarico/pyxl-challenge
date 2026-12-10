import {
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { seedDatabase } from '../database/seed';
import { DemoAuthGuard } from './demo-auth.guard';

function mockHttpContext(
  headers: Record<string, string>,
  user?: { id: string; role: 'vendor' | 'staff' },
): ExecutionContext {
  const req: Record<string, unknown> = { headers, user };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('DemoAuthGuard & RolesGuard', () => {
  let dbService: DatabaseService;
  let authGuard: DemoAuthGuard;

  beforeEach(() => {
    dbService = new DatabaseService(':memory:');
    dbService.onModuleInit();
    seedDatabase(dbService.db);
    authGuard = new DemoAuthGuard(dbService);
  });

  afterEach(() => {
    dbService.onModuleDestroy();
  });

  it('attaches user when x-demo-user-id matches a seeded user', () => {
    const ctx = mockHttpContext({ 'x-demo-user-id': 'vendor-001' });
    expect(authGuard.canActivate(ctx)).toBe(true);
    const req = ctx.switchToHttp().getRequest<{ user?: { id: string } }>();
    expect(req.user?.id).toBe('vendor-001');
  });

  it('rejects missing or unknown x-demo-user-id with UnauthorizedException', () => {
    expect(() => authGuard.canActivate(mockHttpContext({}))).toThrow(
      UnauthorizedException,
    );
    expect(() =>
      authGuard.canActivate(mockHttpContext({ 'x-demo-user-id': 'ghost-999' })),
    ).toThrow(UnauthorizedException);
  });
});
