import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import { seedDatabase } from '../database/seed';
import { VendorsService } from './vendors.service';

const vendorA: AuthUser = {
  id: 'vendor-001',
  name: 'Taylor Demo',
  email: 'taylor@tide-hvac.example',
  role: 'vendor',
};

const vendorB: AuthUser = {
  id: 'vendor-002',
  name: 'Alex Demo',
  email: 'alex@marsh-garden.example',
  role: 'vendor',
};

describe('VendorsService (Slice 3.3a)', () => {
  let dbService: DatabaseService;
  let service: VendorsService;

  beforeEach(() => {
    dbService = new DatabaseService(':memory:');
    dbService.onModuleInit();
    seedDatabase(dbService.db);
    service = new VendorsService(dbService);
  });

  afterEach(() => {
    dbService.onModuleDestroy();
  });

  it('creates draft owned by actor and blocks other vendor reads', () => {
    const created = service.createDraft(vendorA, {
      vendor_id: 'vendor-002', // attempt to spoof should be ignored
      source_type: 'manual',
      raw_text: 'Tide HVAC Demo packet',
      company_name: 'Tide HVAC Demo LLC',
      serves_harbor_island: true,
      pricing_items: [
        {
          service_label: 'Standard labor',
          basis: 'hourly',
          amount_cents: 17500,
          source_excerpt: '$175 per hour',
        },
      ],
      credentials: [
        {
          type: 'insurance',
          reference_code: 'DEMO-COI-001',
          expires_on: '2027-03-31',
          source_excerpt: 'Insurance DEMO-COI-001',
        },
      ],
    });

    expect(created.vendor_id).toBe('vendor-001');
    expect(created.credentials[0].verification_status).toBe('unverified');
    expect(created.pricing_items[0].basis).toBe('hourly');
    expect(() => service.getByIdForUser(created.id, vendorB)).toThrow(
      ForbiddenException,
    );
  });
});
