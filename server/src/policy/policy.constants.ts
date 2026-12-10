export const AS_OF_DATE = '2026-12-08';
export const TARGET_SERVICE_AREA = 'Harbor Island';

export const SERVICE_CATEGORIES = ['HVAC', 'Cleaning', 'Landscaping'] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const LICENSE_REQUIRED_CATEGORIES: readonly ServiceCategory[] = ['HVAC'];

export const PRICING_BASES = [
  'hourly',
  'per_visit',
  'starting_at',
  'quote_required',
] as const;
export type PricingBasis = (typeof PRICING_BASES)[number];

export type CredentialType = 'insurance' | 'license';
export type VerificationStatus = 'unverified' | 'verified' | 'rejected';
