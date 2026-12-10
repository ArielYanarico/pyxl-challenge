import { DatabaseSync } from 'node:sqlite';
import { DatabaseService } from './database.service';

export interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: 'vendor' | 'staff';
}

export const SEED_USERS: readonly SeedUser[] = [
  {
    id: 'vendor-001',
    name: 'Taylor Demo (Tide HVAC)',
    email: 'taylor@tide-hvac.example',
    role: 'vendor',
  },
  {
    id: 'vendor-002',
    name: 'Alex Demo (Marsh Garden)',
    email: 'alex@marsh-garden.example',
    role: 'vendor',
  },
  {
    id: 'staff-001',
    name: 'NewCo Staff Reviewer',
    email: 'reviewer@newco-demo.example',
    role: 'staff',
  },
];

export function seedDatabase(db: DatabaseSync): { inserted: number } {
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO users (id, name, email, role) VALUES (?, ?, ?, ?)',
  );
  let inserted = 0;
  for (const user of SEED_USERS) {
    const result = stmt.run(user.id, user.name, user.email, user.role);
    inserted += Number(result.changes);
  }
  return { inserted };
}

if (require.main === module) {
  const dbService = new DatabaseService();
  dbService.onModuleInit();
  try {
    const { inserted } = seedDatabase(dbService.db);
    console.log(
      `Seed complete: ${inserted} new user(s) inserted (${SEED_USERS.length} total seed users).`,
    );
  } finally {
    dbService.onModuleDestroy();
  }
}
