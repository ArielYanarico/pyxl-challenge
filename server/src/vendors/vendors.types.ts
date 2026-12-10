import type { PolicyEvaluationResult } from '../policy/approval-policy';
import type {
  CredentialType,
  VerificationStatus,
} from '../policy/policy.constants';

export interface VendorRecordRow {
  id: string;
  vendor_id: string;
  packet_id: string | null;
  source_type: string;
  raw_text: string;
  company_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  service_category: string | null;
  service_area: string | null;
  serves_harbor_island: number;
  availability: string | null;
  emergency_availability: string | null;
  preferred_language: string | null;
  rates_effective_date: string | null;
  status: 'draft' | 'pending_review' | 'approved' | 'rejected';
  ai_source: 'live' | 'fixture' | 'manual';
  prompt_version: string | null;
  ai_flags_json: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PricingItemRow {
  id: string;
  vendor_record_id: string;
  service_label: string;
  basis: string;
  amount_cents: number | null;
  amount_max_cents: number | null;
  minimum_note: string | null;
  qualifier_note: string | null;
  source_excerpt: string;
}

export interface CredentialRow {
  id: string;
  vendor_record_id: string;
  type: CredentialType;
  reference_code: string | null;
  expires_on: string | null;
  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  claim_text: string | null;
  source_excerpt: string;
}

export interface CorrectionRow {
  id: string;
  vendor_record_id: string;
  field_name: string;
  original_suggestion: string | null;
  corrected_value: string;
  source_excerpt: string | null;
  reason: string;
  actor_id: string;
  created_at: string;
}

export interface VendorDetail extends VendorRecordRow {
  pricing_items: PricingItemRow[];
  credentials: CredentialRow[];
  corrections: CorrectionRow[];
  policy_evaluation: PolicyEvaluationResult;
}
