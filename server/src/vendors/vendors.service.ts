import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import { evaluateApprovalPolicy } from '../policy/approval-policy';
import type { CreateVendorDto } from './vendors.schemas';
import type {
  CredentialRow,
  PricingItemRow,
  VendorDetail,
  VendorRecordRow,
} from './vendors.types';

@Injectable()
export class VendorsService {
  constructor(private readonly database: DatabaseService) {}

  createDraft(actor: AuthUser, dto: CreateVendorDto): VendorDetail {
    const recordId = randomUUID();
    const ownerVendorId =
      actor.role === 'staff' && dto.vendor_id ? dto.vendor_id : actor.id;
    const db = this.database.db;

    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO vendor_records (
          id, vendor_id, packet_id, source_type, raw_text,
          company_name, contact_name, contact_email, contact_phone,
          service_category, service_area, serves_harbor_island,
          availability, emergency_availability, preferred_language,
          rates_effective_date, status, ai_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 'manual')`,
      ).run(
        recordId,
        ownerVendorId,
        dto.packet_id ?? null,
        dto.source_type,
        dto.raw_text,
        dto.company_name ?? null,
        dto.contact_name ?? null,
        dto.contact_email ?? null,
        dto.contact_phone ?? null,
        dto.service_category ?? null,
        dto.service_area ?? null,
        dto.serves_harbor_island ? 1 : 0,
        dto.availability ?? null,
        dto.emergency_availability ?? null,
        dto.preferred_language ?? null,
        dto.rates_effective_date ?? null,
      );

      const insertPricing = db.prepare(
        `INSERT INTO pricing_items (
          id, vendor_record_id, service_label, basis,
          amount_cents, amount_max_cents, minimum_note, qualifier_note, source_excerpt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      for (const item of dto.pricing_items) {
        insertPricing.run(
          randomUUID(),
          recordId,
          item.service_label,
          item.basis,
          item.amount_cents ?? null,
          item.amount_max_cents ?? null,
          item.minimum_note ?? null,
          item.qualifier_note ?? null,
          item.source_excerpt,
        );
      }

      const insertCred = db.prepare(
        `INSERT INTO credentials (
          id, vendor_record_id, type, reference_code, expires_on,
          verification_status, claim_text, source_excerpt
        ) VALUES (?, ?, ?, ?, ?, 'unverified', ?, ?)`,
      );
      for (const cred of dto.credentials) {
        insertCred.run(
          randomUUID(),
          recordId,
          cred.type,
          cred.reference_code ?? null,
          cred.expires_on ?? null,
          cred.claim_text ?? null,
          cred.source_excerpt,
        );
      }

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return this.getByIdForUser(recordId, actor);
  }

  listForUser(actor: AuthUser): VendorRecordRow[] {
    if (actor.role === 'staff') {
      return this.database.db
        .prepare('SELECT * FROM vendor_records ORDER BY created_at DESC')
        .all() as unknown as VendorRecordRow[];
    }
    return this.database.db
      .prepare(
        'SELECT * FROM vendor_records WHERE vendor_id = ? ORDER BY created_at DESC',
      )
      .all(actor.id) as unknown as VendorRecordRow[];
  }

  getByIdForUser(id: string, actor: AuthUser): VendorDetail {
    const record = this.database.db
      .prepare('SELECT * FROM vendor_records WHERE id = ?')
      .get(id) as VendorRecordRow | undefined;

    if (!record) {
      throw new NotFoundException(`Vendor record ${id} not found`);
    }
    if (actor.role !== 'staff' && record.vendor_id !== actor.id) {
      throw new ForbiddenException('Access denied to another vendor record');
    }

    const pricingItems = this.database.db
      .prepare('SELECT * FROM pricing_items WHERE vendor_record_id = ?')
      .all(id) as unknown as PricingItemRow[];

    const credentials = this.database.db
      .prepare('SELECT * FROM credentials WHERE vendor_record_id = ?')
      .all(id) as unknown as CredentialRow[];

    return {
      ...record,
      pricing_items: pricingItems,
      credentials,
      policy_evaluation: evaluateApprovalPolicy({
        company_name: record.company_name,
        contact_name: record.contact_name,
        contact_email: record.contact_email,
        contact_phone: record.contact_phone,
        service_category: record.service_category,
        serves_harbor_island: record.serves_harbor_island === 1,
        pricing_items: pricingItems,
        credentials,
      }),
    };
  }
}
