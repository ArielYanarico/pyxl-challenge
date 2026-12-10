import { BadRequestException, ForbiddenException } from '@nestjs/common';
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

const staff: AuthUser = {
  id: 'staff-001',
  name: 'NewCo Staff Reviewer',
  email: 'reviewer@newco-demo.example',
  role: 'staff',
};

describe('VendorsService', () => {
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

  it('logs staff corrections, requires verification, and approves when eligible', () => {
    const draft = service.createDraft(vendorB, {
      source_type: 'manual',
      raw_text: 'Marsh Garden Demo, Alex Demo, alex@marsh-garden.example',
      company_name: 'Marsh Garden',
      contact_name: 'Alex Demo',
      contact_email: 'alex@marsh-garden.example',
      service_category: 'Landscaping',
      serves_harbor_island: true,
      pricing_items: [
        {
          service_label: 'Maintenance',
          basis: 'starting_at',
          amount_cents: 9500,
          source_excerpt: 'starts at $95 per visit',
        },
      ],
      credentials: [
        {
          type: 'insurance',
          reference_code: 'DEMO-COI-002',
          expires_on: '2027-06-30',
          source_excerpt: 'Insurance DEMO-COI-002 expires June 30, 2027',
        },
      ],
    });

    const reviewed = service.reviewRecord(draft.id, staff, {
      company_name: 'Marsh Garden Demo',
      reason: 'Match legal demo name in packet',
    });
    expect(reviewed.corrections).toHaveLength(1);
    expect(reviewed.corrections[0].original_suggestion).toBe('Marsh Garden');
    expect(reviewed.corrections[0].corrected_value).toBe('Marsh Garden Demo');

    expect(() => service.approveRecord(draft.id, staff)).toThrow(
      BadRequestException,
    );

    service.verifyCredential(draft.id, reviewed.credentials[0].id, staff, {
      verification_status: 'verified',
    });
    const approved = service.approveRecord(draft.id, staff);

    expect(approved.status).toBe('approved');
    expect(service.listApproved().map((r) => r.id)).toContain(draft.id);
  });
});
