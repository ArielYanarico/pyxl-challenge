import {
  AS_OF_DATE,
  LICENSE_REQUIRED_CATEGORIES,
  PRICING_BASES,
  SERVICE_CATEGORIES,
  TARGET_SERVICE_AREA,
} from '../policy/policy.constants';

export const OLLAMA_TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'check_credential_expiry',
      description:
        'Check insurance and license expiry dates against the fixed evaluation date (2026-12-08) and category license rules.',
      parameters: {
        type: 'object',
        properties: {
          category: {
            type: ['string', 'null'],
            description: 'One of HVAC, Cleaning, Landscaping, or null',
          },
          insurance_expires_on: {
            type: ['string', 'null'],
            description:
              'Insurance expiry date converted to YYYY-MM-DD (e.g. "2026-11-30"), or null',
          },
          license_expires_on: {
            type: ['string', 'null'],
            description:
              'License expiry date converted to YYYY-MM-DD (e.g. "2027-12-31"), or null',
          },
        },
        required: ['category'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'lookup_policy_requirements',
      description:
        'Return allowed service categories, target service area, and pricing basis values.',
      parameters: {
        type: 'object',
        properties: {
          category: { type: ['string', 'null'] },
        },
      },
    },
  },
];

export function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
): Record<string, unknown> {
  if (name === 'lookup_policy_requirements') {
    const category = typeof args.category === 'string' ? args.category : null;
    return {
      as_of_date: AS_OF_DATE,
      target_service_area: TARGET_SERVICE_AREA,
      allowed_categories: SERVICE_CATEGORIES,
      allowed_pricing_bases: PRICING_BASES,
      license_required_for_category:
        category !== null &&
        (LICENSE_REQUIRED_CATEGORIES as readonly string[]).includes(category),
    };
  }

  if (name === 'check_credential_expiry') {
    const category = typeof args.category === 'string' ? args.category : null;
    const insExp =
      typeof args.insurance_expires_on === 'string'
        ? args.insurance_expires_on
        : null;
    const licExp =
      typeof args.license_expires_on === 'string'
        ? args.license_expires_on
        : null;
    const licenseRequired =
      category !== null &&
      (LICENSE_REQUIRED_CATEGORIES as readonly string[]).includes(category);

    const flags: string[] = [];
    const insuranceExpired = insExp !== null && insExp < AS_OF_DATE;
    if (insExp === null) flags.push('Insurance expiry date is missing');
    else if (insuranceExpired)
      flags.push(`Insurance expired on ${insExp} (as of ${AS_OF_DATE})`);

    const licenseExpired = licExp !== null && licExp < AS_OF_DATE;
    if (licenseRequired && licExp === null) {
      flags.push('HVAC license expiry date is missing');
    } else if (licenseRequired && licenseExpired) {
      flags.push(`License expired on ${licExp} (as of ${AS_OF_DATE})`);
    }

    const insuranceStatus =
      insExp === null ? 'missing' : insuranceExpired ? 'expired' : 'valid';
    const licenseStatus = !licenseRequired
      ? 'not_required'
      : licExp === null
        ? 'missing'
        : licenseExpired
          ? 'expired'
          : 'valid';

    return {
      as_of_date: AS_OF_DATE,
      insurance_status: insuranceStatus,
      insurance_expired: insuranceExpired,
      license_required: licenseRequired,
      license_status: licenseStatus,
      license_expired: licExp === null ? null : licenseExpired,
      flags,
      policy_note:
        flags.length === 0
          ? 'All checked dates are VALID (on or after 2026-12-08). Do not emit expiry or conflict flags.'
          : 'Report only the issues listed in flags.',
    };
  }

  return { error: `Unknown tool: ${name}` };
}
