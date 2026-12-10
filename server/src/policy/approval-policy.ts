import {
  AS_OF_DATE,
  CredentialType,
  LICENSE_REQUIRED_CATEGORIES,
  PRICING_BASES,
  SERVICE_CATEGORIES,
  VerificationStatus,
} from './policy.constants';

export interface PolicyPricingItem {
  basis: string;
}

export interface PolicyCredential {
  type: CredentialType;
  expires_on: string | null;
  verification_status: VerificationStatus;
}

export interface PolicyVendorInput {
  company_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  service_category: string | null;
  serves_harbor_island: boolean;
  pricing_items: PolicyPricingItem[];
  credentials: PolicyCredential[];
}

export interface PolicyEvaluationResult {
  as_of_date: string;
  eligible: boolean;
  blockers: string[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmpty(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function checkCredential(
  credentials: PolicyCredential[],
  type: CredentialType,
  asOfDate: string,
): string | null {
  const matching = credentials.filter((c) => c.type === type);
  const label = type === 'insurance' ? 'Insurance' : 'License';

  if (matching.length === 0) {
    return `${label} evidence is missing`;
  }

  const verified = matching.filter((c) => c.verification_status === 'verified');
  if (verified.length === 0) {
    return `${label} evidence has not been verified by staff`;
  }

  const withExpiry = verified.filter(
    (c) => c.expires_on !== null && ISO_DATE_RE.test(c.expires_on),
  );
  if (withExpiry.length === 0) {
    return `${label} expiry date is missing and requires review`;
  }

  // Inclusive through as_of_date per demo_policy.json
  const unexpired = withExpiry.some((c) => c.expires_on! >= asOfDate);
  if (!unexpired) {
    return `${label} is expired as of ${asOfDate}`;
  }

  return null;
}

export function evaluateApprovalPolicy(
  input: PolicyVendorInput,
  asOfDate: string = AS_OF_DATE,
): PolicyEvaluationResult {
  const blockers: string[] = [];

  if (!isNonEmpty(input.company_name)) {
    blockers.push('Company name is required');
  }
  if (
    !isNonEmpty(input.contact_name) ||
    (!isNonEmpty(input.contact_email) && !isNonEmpty(input.contact_phone))
  ) {
    blockers.push('Contact name and email or phone are required');
  }

  const validCategory =
    input.service_category !== null &&
    (SERVICE_CATEGORIES as readonly string[]).includes(input.service_category);
  if (!validCategory) {
    blockers.push('Valid service category is required');
  }

  if (!input.serves_harbor_island) {
    blockers.push('Explicit Harbor Island service coverage is required');
  }

  const hasValidPricing = input.pricing_items.some((item) =>
    (PRICING_BASES as readonly string[]).includes(item.basis),
  );
  if (!hasValidPricing) {
    blockers.push('At least one pricing basis is required');
  }

  const insuranceBlocker = checkCredential(
    input.credentials,
    'insurance',
    asOfDate,
  );
  if (insuranceBlocker) {
    blockers.push(insuranceBlocker);
  }

  if (
    validCategory &&
    (LICENSE_REQUIRED_CATEGORIES as readonly string[]).includes(
      input.service_category!,
    )
  ) {
    const licenseBlocker = checkCredential(
      input.credentials,
      'license',
      asOfDate,
    );
    if (licenseBlocker) {
      blockers.push(licenseBlocker);
    }
  }

  return {
    as_of_date: asOfDate,
    eligible: blockers.length === 0,
    blockers,
  };
}
