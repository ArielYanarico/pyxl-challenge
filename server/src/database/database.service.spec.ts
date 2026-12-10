import { DatabaseService } from './database.service';

describe('DatabaseService', () => {
  let service: DatabaseService;

  beforeEach(() => {
    service = new DatabaseService(':memory:');
    service.onModuleInit();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('creates all core tables on init', () => {
    const rows = service.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name ASC",
      )
      .all() as Array<{ name: string }>;

    expect(rows.map((r) => r.name)).toEqual([
      'corrections',
      'credentials',
      'pricing_items',
      'users',
      'vendor_records',
    ]);
  });

  it('rejects invalid user roles via SQLite CHECK constraint', () => {
    const insert = service.db.prepare(
      'INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)',
    );

    expect(() =>
      insert.run('u-1', 'Bad Role', 'bad@example.com', 'admin'),
    ).toThrow();
  });
});
