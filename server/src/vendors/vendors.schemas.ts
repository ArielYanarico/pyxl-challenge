import { z } from 'zod';
import { PRICING_BASES, SERVICE_CATEGORIES } from '../policy/policy.constants';

export const pricingItemInputSchema = z.object({
  service_label: z.string().trim().min(1),
  basis: z.enum(PRICING_BASES),
  amount_cents: z.number().int().nonnegative().nullable().optional(),
  amount_max_cents: z.number().int().nonnegative().nullable().optional(),
  minimum_note: z.string().trim().nullable().optional(),
  qualifier_note: z.string().trim().nullable().optional(),
  source_excerpt: z.string().trim().min(1),
});

export const credentialInputSchema = z.object({
  type: z.enum(['insurance', 'license']),
  reference_code: z.string().trim().nullable().optional(),
  expires_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .nullable()
    .optional(),
  claim_text: z.string().trim().nullable().optional(),
  source_excerpt: z.string().trim().min(1),
});

export const createVendorSchema = z.object({
  vendor_id: z.string().trim().min(1).optional(),
  packet_id: z.string().trim().nullable().optional(),
  source_type: z.string().trim().min(1).default('manual'),
  raw_text: z.string().trim().min(1),
  company_name: z.string().trim().nullable().optional(),
  contact_name: z.string().trim().nullable().optional(),
  contact_email: z.string().trim().nullable().optional(),
  contact_phone: z.string().trim().nullable().optional(),
  service_category: z.enum(SERVICE_CATEGORIES).nullable().optional(),
  service_area: z.string().trim().nullable().optional(),
  serves_harbor_island: z.boolean().default(false),
  availability: z.string().trim().nullable().optional(),
  emergency_availability: z.string().trim().nullable().optional(),
  preferred_language: z.string().trim().nullable().optional(),
  rates_effective_date: z.string().trim().nullable().optional(),
  pricing_items: z.array(pricingItemInputSchema).default([]),
  credentials: z.array(credentialInputSchema).default([]),
});

export type CreateVendorDto = z.infer<typeof createVendorSchema>;

export const reviewVendorSchema = z.object({
  company_name: z.string().trim().nullable().optional(),
  contact_name: z.string().trim().nullable().optional(),
  contact_email: z.string().trim().nullable().optional(),
  contact_phone: z.string().trim().nullable().optional(),
  service_category: z.enum(SERVICE_CATEGORIES).nullable().optional(),
  service_area: z.string().trim().nullable().optional(),
  serves_harbor_island: z.boolean().optional(),
  availability: z.string().trim().nullable().optional(),
  emergency_availability: z.string().trim().nullable().optional(),
  preferred_language: z.string().trim().nullable().optional(),
  rates_effective_date: z.string().trim().nullable().optional(),
  pricing_items: z.array(pricingItemInputSchema).optional(),
  credentials: z.array(credentialInputSchema).optional(),
  reason: z.string().trim().min(1),
  source_excerpt: z.string().trim().min(1).optional(),
});

export type ReviewVendorDto = z.infer<typeof reviewVendorSchema>;

export const verifyCredentialSchema = z.object({
  verification_status: z.enum(['verified', 'rejected']),
});

export type VerifyCredentialDto = z.infer<typeof verifyCredentialSchema>;
