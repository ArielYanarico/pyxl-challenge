import { z } from 'zod';

export const demoUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['vendor', 'staff']),
});

export type DemoUser = z.infer<typeof demoUserSchema>;

export const pricingItemSchema = z.object({
  id: z.string(),
  vendor_record_id: z.string(),
  service_label: z.string(),
  basis: z.enum(['hourly', 'per_visit', 'starting_at', 'quote_required']),
  amount_cents: z.number().nullable(),
  amount_max_cents: z.number().nullable(),
  minimum_note: z.string().nullable(),
  qualifier_note: z.string().nullable(),
  source_excerpt: z.string(),
});

export const credentialSchema = z.object({
  id: z.string(),
  vendor_record_id: z.string(),
  type: z.enum(['insurance', 'license']),
  reference_code: z.string().nullable(),
  expires_on: z.string().nullable(),
  verification_status: z.enum(['unverified', 'verified', 'rejected']),
  verified_by: z.string().nullable(),
  verified_at: z.string().nullable(),
  claim_text: z.string().nullable(),
  source_excerpt: z.string(),
});

export const correctionSchema = z.object({
  id: z.string(),
  vendor_record_id: z.string(),
  field_name: z.string(),
  original_suggestion: z.string().nullable(),
  corrected_value: z.string(),
  source_excerpt: z.string().nullable(),
  reason: z.string(),
  actor_id: z.string(),
  created_at: z.string(),
});

export const vendorRecordSchema = z.object({
  id: z.string(),
  vendor_id: z.string(),
  packet_id: z.string().nullable(),
  source_type: z.string(),
  raw_text: z.string(),
  company_name: z.string().nullable(),
  contact_name: z.string().nullable(),
  contact_email: z.string().nullable(),
  contact_phone: z.string().nullable(),
  service_category: z.string().nullable(),
  service_area: z.string().nullable(),
  serves_harbor_island: z.number(),
  availability: z.string().nullable(),
  emergency_availability: z.string().nullable(),
  preferred_language: z.string().nullable(),
  rates_effective_date: z.string().nullable(),
  status: z.enum(['draft', 'pending_review', 'approved', 'rejected']),
  ai_source: z.enum(['live', 'fixture', 'manual']),
  prompt_version: z.string().nullable(),
  ai_flags_json: z.string(),
  approved_by: z.string().nullable(),
  approved_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type VendorRecord = z.infer<typeof vendorRecordSchema>;
export type PricingItem = z.infer<typeof pricingItemSchema>;
export type CredentialItem = z.infer<typeof credentialSchema>;
export type CorrectionItem = z.infer<typeof correctionSchema>;

export interface VendorDetail extends VendorRecord {
  pricing_items: PricingItem[];
  credentials: CredentialItem[];
  corrections: CorrectionItem[];
  policy_evaluation: {
    as_of_date: string;
    eligible: boolean;
    blockers: string[];
  };
}
