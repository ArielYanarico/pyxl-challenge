import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import {
  DatabaseService,
  DB_PATH_TOKEN,
} from '../src/database/database.service';
import { seedDatabase } from '../src/database/seed';

const VN_001 =
  'Tide HVAC Demo LLC. Contact Taylor Demo, taylor@tide-hvac.example, 843-555-0101. HVAC maintenance and repair. We serve Harbor Island and Mainland District. Standard labor $175 per hour, minimum one hour, plus $65 callout per visit. Emergency rates require a separate quote. License DEMO-HVAC-001 expires December 31, 2027. Insurance evidence DEMO-COI-001 expires March 31, 2027.';

const VN_002 =
  'Marsh Garden Demo. Contact Alex Demo, alex@marsh-garden.example. Landscaping on Harbor Island. Maintenance starts at $95 per visit, minimum two visits per month. Irrigation repairs require a separate quote. Insurance DEMO-COI-002 expires June 30, 2027.';

const VN_003 =
  'Island Clean Demo. Contact Morgan Demo, morgan@island-clean.example. House cleaning on Harbor Island. Typical clean estimated $290-$420 per visit. We are fully insured. Attached synthetic insurance record DEMO-COI-003 says expires November 30, 2026.';

interface VendorApiBody {
  id: string;
  vendor_id: string;
  status: string;
  pricing_items: Array<{
    basis: string;
    amount_cents: number | null;
    minimum_note: string | null;
    qualifier_note: string | null;
    source_excerpt: string;
  }>;
  credentials: Array<{ id: string; type: string; verification_status: string }>;
}

describe('Critical Assessment Outcomes (API Integration)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DB_PATH_TOKEN)
      .useValue(':memory:')
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    seedDatabase(app.get(DatabaseService).db);
  });

  afterEach(async () => {
    await app.close();
  });

  it('(1) blocks cross-vendor access and vendor-initiated approvals', async () => {
    const http = app.getHttpServer();
    await request(http).get('/vendors').expect(401);

    const created = await request(http)
      .post('/vendors/intake-ai')
      .set('x-demo-user-id', 'vendor-001')
      .send({ raw_text: VN_001, mode: 'fixture', prompt_version: 'v2' })
      .expect(201);

    const recordId = (created.body as { record: VendorApiBody }).record.id;

    await request(http)
      .get(`/vendors/${recordId}`)
      .set('x-demo-user-id', 'vendor-002')
      .expect(403);

    const vendorBList = await request(http)
      .get('/vendors')
      .set('x-demo-user-id', 'vendor-002')
      .expect(200);
    expect(vendorBList.body).toEqual([]);

    await request(http)
      .post(`/vendors/${recordId}/approve`)
      .set('x-demo-user-id', 'vendor-001')
      .expect(403);

    await request(http)
      .get('/vendors/approved')
      .set('x-demo-user-id', 'vendor-001')
      .expect(403);
  });

  it('(2) preserves pricing bases, qualifiers, minimums, and null quote amounts in SQLite', async () => {
    const http = app.getHttpServer();
    const res1 = await request(http)
      .post('/vendors/intake-ai')
      .set('x-demo-user-id', 'vendor-001')
      .send({ raw_text: VN_001, mode: 'fixture', prompt_version: 'v2' })
      .expect(201);

    const id1 = (res1.body as { record: VendorApiBody }).record.id;
    const fetched1 = await request(http)
      .get(`/vendors/${id1}`)
      .set('x-demo-user-id', 'vendor-001')
      .expect(200);

    const v1 = fetched1.body as VendorApiBody;
    expect(v1.pricing_items).toHaveLength(3);
    expect(v1.pricing_items[0]).toMatchObject({
      basis: 'hourly',
      amount_cents: 17500,
      minimum_note: 'Minimum one hour',
    });
    expect(v1.pricing_items[1]).toMatchObject({
      basis: 'per_visit',
      amount_cents: 6500,
    });
    expect(v1.pricing_items[2]).toMatchObject({
      basis: 'quote_required',
      amount_cents: null,
      qualifier_note: 'Separate quote required',
    });

    const res2 = await request(http)
      .post('/vendors/intake-ai')
      .set('x-demo-user-id', 'vendor-002')
      .send({ raw_text: VN_002, mode: 'fixture', prompt_version: 'v2' })
      .expect(201);
    const v2 = (res2.body as { record: VendorApiBody }).record;
    expect(v2.pricing_items[0]).toMatchObject({
      basis: 'starting_at',
      amount_cents: 9500,
      minimum_note: 'Minimum two visits per month',
    });
  });

  it('(3) blocks expired/unverified credentials and allows approval only after staff verification', async () => {
    const http = app.getHttpServer();

    // Expired VN-003 stays blocked even if staff marks the expired document as reviewed
    const vn3Res = await request(http)
      .post('/vendors/intake-ai')
      .set('x-demo-user-id', 'staff-001')
      .send({
        raw_text: VN_003,
        vendor_id: 'vendor-003',
        mode: 'fixture',
        prompt_version: 'v2',
      })
      .expect(201);
    const vn3 = (vn3Res.body as { record: VendorApiBody }).record;
    await request(http)
      .patch(`/vendors/${vn3.id}/credentials/${vn3.credentials[0].id}/verify`)
      .set('x-demo-user-id', 'staff-001')
      .send({ verification_status: 'verified' })
      .expect(200);

    const blockedExpired = await request(http)
      .post(`/vendors/${vn3.id}/approve`)
      .set('x-demo-user-id', 'staff-001')
      .expect(400);
    expect((blockedExpired.body as { blockers: string[] }).blockers).toContain(
      'Insurance is expired as of 2026-12-08',
    );

    // Valid VN-001 HVAC requires BOTH insurance and license verified by staff
    const vn1Res = await request(http)
      .post('/vendors/intake-ai')
      .set('x-demo-user-id', 'vendor-001')
      .send({ raw_text: VN_001, mode: 'fixture', prompt_version: 'v2' })
      .expect(201);
    const vn1 = (vn1Res.body as { record: VendorApiBody }).record;

    await request(http)
      .post(`/vendors/${vn1.id}/approve`)
      .set('x-demo-user-id', 'staff-001')
      .expect(400);

    for (const cred of vn1.credentials) {
      await request(http)
        .patch(`/vendors/${vn1.id}/credentials/${cred.id}/verify`)
        .set('x-demo-user-id', 'staff-001')
        .send({ verification_status: 'verified' })
        .expect(200);
    }

    const approved = await request(http)
      .post(`/vendors/${vn1.id}/approve`)
      .set('x-demo-user-id', 'staff-001')
      .expect(201);
    expect((approved.body as VendorApiBody).status).toBe('approved');

    const directory = await request(http)
      .get('/vendors/approved')
      .set('x-demo-user-id', 'staff-001')
      .expect(200);
    expect((directory.body as VendorApiBody[]).map((r) => r.id)).toContain(
      vn1.id,
    );
  });
});
