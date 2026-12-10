import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import { evaluateApprovalPolicy } from '../policy/approval-policy';
import type {
  CreateVendorDto,
  ReviewVendorDto,
  VerifyCredentialDto,
} from './vendors.schemas';
import type {
  CorrectionRow,
  CredentialRow,
  PricingItemRow,
  VendorDetail,
  VendorRecordRow,
} from './vendors.types';

const SCALAR_REVIEW_FIELDS = [
  'company_name',
  'contact_name',
  'contact_email',
  'contact_phone',
  'service_category',
  'service_area',
  'availability',
  'emergency_availability',
  'preferred_language',
  'rates_effective_date',
] as const;

@Injectable()
export class VendorsService {
  constructor(private readonly database: DatabaseService) {}

  private insertPricingItems(
    db: DatabaseSync,
    recordId: string,
    items: CreateVendorDto['pricing_items'],
  ): void {
    const stmt = db.prepare(
      `INSERT INTO pricing_items (
        id, vendor_record_id, service_label, basis,
        amount_cents, amount_max_cents, minimum_note, qualifier_note, source_excerpt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of items) {
      stmt.run(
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
  }

  private insertCredentials(
    db: DatabaseSync,
    recordId: string,
    credentials: CreateVendorDto['credentials'],
  ): void {
    const stmt = db.prepare(
      `INSERT INTO credentials (
        id, vendor_record_id, type, reference_code, expires_on,
        verification_status, claim_text, source_excerpt
      ) VALUES (?, ?, ?, ?, ?, 'unverified', ?, ?)`,
    );
    for (const cred of credentials) {
      stmt.run(
        randomUUID(),
        recordId,
        cred.type,
        cred.reference_code ?? null,
        cred.expires_on ?? null,
        cred.claim_text ?? null,
        cred.source_excerpt,
      );
    }
  }

  createDraft(
    actor: AuthUser,
    dto: CreateVendorDto,
    aiMeta?: {
      ai_source: 'live' | 'fixture' | 'manual';
      prompt_version?: string | null;
      flags?: unknown[];
    },
  ): VendorDetail {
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
          rates_effective_date, status, ai_source, prompt_version, ai_flags_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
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
        aiMeta?.ai_source ?? 'manual',
        aiMeta?.prompt_version ?? null,
        JSON.stringify(aiMeta?.flags ?? []),
      );

      this.insertPricingItems(db, recordId, dto.pricing_items);
      this.insertCredentials(db, recordId, dto.credentials);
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

    const corrections = this.database.db
      .prepare(
        'SELECT * FROM corrections WHERE vendor_record_id = ? ORDER BY created_at DESC',
      )
      .all(id) as unknown as CorrectionRow[];

    return {
      ...record,
      pricing_items: pricingItems,
      credentials,
      corrections,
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

  listApproved(): VendorRecordRow[] {
    return this.database.db
      .prepare(
        "SELECT * FROM vendor_records WHERE status = 'approved' ORDER BY approved_at DESC",
      )
      .all() as unknown as VendorRecordRow[];
  }

  reviewRecord(
    id: string,
    actor: AuthUser,
    dto: ReviewVendorDto,
  ): VendorDetail {
    const current = this.getByIdForUser(id, actor);
    const db = this.database.db;
    const excerpt = dto.source_excerpt ?? current.raw_text.slice(0, 200);
    const insertCorrection = db.prepare(
      `INSERT INTO corrections (
        id, vendor_record_id, field_name, original_suggestion,
        corrected_value, source_excerpt, reason, actor_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    db.exec('BEGIN');
    try {
      for (const field of SCALAR_REVIEW_FIELDS) {
        const next = dto[field];
        if (next !== undefined && next !== current[field]) {
          insertCorrection.run(
            randomUUID(),
            id,
            field,
            current[field],
            String(next),
            excerpt,
            dto.reason,
            actor.id,
          );
        }
      }

      if (
        dto.serves_harbor_island !== undefined &&
        (dto.serves_harbor_island ? 1 : 0) !== current.serves_harbor_island
      ) {
        insertCorrection.run(
          randomUUID(),
          id,
          'serves_harbor_island',
          String(current.serves_harbor_island === 1),
          String(dto.serves_harbor_island),
          excerpt,
          dto.reason,
          actor.id,
        );
      }

      db.prepare(
        `UPDATE vendor_records SET
          company_name = ?, contact_name = ?, contact_email = ?, contact_phone = ?,
          service_category = ?, service_area = ?, serves_harbor_island = ?,
          availability = ?, emergency_availability = ?, preferred_language = ?,
          rates_effective_date = ?, status = 'pending_review',
          approved_by = NULL, approved_at = NULL, updated_at = datetime('now')
        WHERE id = ?`,
      ).run(
        dto.company_name !== undefined
          ? dto.company_name
          : current.company_name,
        dto.contact_name !== undefined
          ? dto.contact_name
          : current.contact_name,
        dto.contact_email !== undefined
          ? dto.contact_email
          : current.contact_email,
        dto.contact_phone !== undefined
          ? dto.contact_phone
          : current.contact_phone,
        dto.service_category !== undefined
          ? dto.service_category
          : current.service_category,
        dto.service_area !== undefined
          ? dto.service_area
          : current.service_area,
        dto.serves_harbor_island !== undefined
          ? dto.serves_harbor_island
            ? 1
            : 0
          : current.serves_harbor_island,
        dto.availability !== undefined
          ? dto.availability
          : current.availability,
        dto.emergency_availability !== undefined
          ? dto.emergency_availability
          : current.emergency_availability,
        dto.preferred_language !== undefined
          ? dto.preferred_language
          : current.preferred_language,
        dto.rates_effective_date !== undefined
          ? dto.rates_effective_date
          : current.rates_effective_date,
        id,
      );

      if (dto.pricing_items !== undefined) {
        db.prepare('DELETE FROM pricing_items WHERE vendor_record_id = ?').run(
          id,
        );
        this.insertPricingItems(db, id, dto.pricing_items);
        insertCorrection.run(
          randomUUID(),
          id,
          'pricing_items',
          JSON.stringify(current.pricing_items),
          JSON.stringify(dto.pricing_items),
          excerpt,
          dto.reason,
          actor.id,
        );
      }

      if (dto.credentials !== undefined) {
        db.prepare('DELETE FROM credentials WHERE vendor_record_id = ?').run(
          id,
        );
        this.insertCredentials(db, id, dto.credentials);
        insertCorrection.run(
          randomUUID(),
          id,
          'credentials',
          JSON.stringify(current.credentials),
          JSON.stringify(dto.credentials),
          excerpt,
          dto.reason,
          actor.id,
        );
      }

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return this.getByIdForUser(id, actor);
  }

  verifyCredential(
    recordId: string,
    credId: string,
    actor: AuthUser,
    dto: VerifyCredentialDto,
  ): VendorDetail {
    this.getByIdForUser(recordId, actor);
    const result = this.database.db
      .prepare(
        `UPDATE credentials SET
          verification_status = ?, verified_by = ?, verified_at = datetime('now')
        WHERE id = ? AND vendor_record_id = ?`,
      )
      .run(dto.verification_status, actor.id, credId, recordId);

    if (result.changes === 0) {
      throw new NotFoundException(`Credential ${credId} not found`);
    }
    this.database.db
      .prepare(
        "UPDATE vendor_records SET updated_at = datetime('now') WHERE id = ?",
      )
      .run(recordId);

    return this.getByIdForUser(recordId, actor);
  }

  approveRecord(id: string, actor: AuthUser): VendorDetail {
    const detail = this.getByIdForUser(id, actor);
    if (!detail.policy_evaluation.eligible) {
      throw new BadRequestException({
        message: 'Approval blocked by policy',
        blockers: detail.policy_evaluation.blockers,
      });
    }

    this.database.db
      .prepare(
        `UPDATE vendor_records SET
          status = 'approved', approved_by = ?, approved_at = datetime('now'),
          updated_at = datetime('now')
        WHERE id = ?`,
      )
      .run(actor.id, id);

    return this.getByIdForUser(id, actor);
  }
}
