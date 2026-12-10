import { DatabaseService } from './database.service';
import { SEED_USERS, seedDatabase } from './seed';

describe('seedDatabase', () => {
  let service: DatabaseService;

  beforeEach(() => {
    service = new DatabaseService(':memory:');
    service.onModuleInit();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('inserts the 3 demo users and stays idempotent on re-run', () => {
    const first = seedDatabase(service.db);
    const second = seedDatabase(service.db);

    const rows = service.db
      .prepare('SELECT id, role FROM users ORDER BY id ASC')
      .all() as Array<{ id: string; role: string }>;

    expect(first.inserted).toBe(SEED_USERS.length);
    expect(second.inserted).toBe(0);
    expect(rows).toEqual([
      { id: 'staff-001', role: 'staff' },
      { id: 'vendor-001', role: 'vendor' },
      { id: 'vendor-002', role: 'vendor' },
    ]);
  });
});
