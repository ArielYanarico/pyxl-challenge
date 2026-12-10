import { evaluateApprovalPolicy, PolicyVendorInput } from './approval-policy';

function makeValidVendor(
  overrides: Partial<PolicyVendorInput> = {},
): PolicyVendorInput {
  return {
    company_name: 'Marsh Garden Demo',
    contact_name: 'Alex Demo',
    contact_email: 'alex@marsh-garden.example',
    contact_phone: null,
    service_category: 'Landscaping',
    serves_harbor_island: true,
    pricing_items: [{ basis: 'starting_at' }],
    credentials: [
      {
        type: 'insurance',
        expires_on: '2027-06-30',
        verification_status: 'verified',
      },
    ],
    ...overrides,
  };
}

describe('evaluateApprovalPolicy', () => {
  it('approves a complete non-HVAC vendor with verified unexpired insurance', () => {
    const result = evaluateApprovalPolicy(
      makeValidVendor({ pricing_items: [{ basis: 'quote_required' }] }),
    );
    expect(result.eligible).toBe(true);
    expect(result.blockers).toEqual([]);
  });

  it('treats expiry on as_of_date (2026-12-08) as valid inclusive', () => {
    const result = evaluateApprovalPolicy(
      makeValidVendor({
        credentials: [
          {
            type: 'insurance',
            expires_on: '2026-12-08',
            verification_status: 'verified',
          },
        ],
      }),
    );
    expect(result.eligible).toBe(true);
  });

  it('blocks approval when insurance is expired or unverified', () => {
    const expired = evaluateApprovalPolicy(
      makeValidVendor({
        credentials: [
          {
            type: 'insurance',
            expires_on: '2026-11-30',
            verification_status: 'verified',
          },
        ],
      }),
    );
    expect(expired.eligible).toBe(false);
    expect(expired.blockers).toContain('Insurance is expired as of 2026-12-08');

    const unverified = evaluateApprovalPolicy(
      makeValidVendor({
        credentials: [
          {
            type: 'insurance',
            expires_on: '2027-06-30',
            verification_status: 'unverified',
          },
        ],
      }),
    );
    expect(unverified.eligible).toBe(false);
    expect(unverified.blockers).toContain(
      'Insurance evidence has not been verified by staff',
    );
  });

  it('requires verified unexpired license for HVAC category', () => {
    const hvacMissingLicense = evaluateApprovalPolicy(
      makeValidVendor({ service_category: 'HVAC' }),
    );
    expect(hvacMissingLicense.eligible).toBe(false);
    expect(hvacMissingLicense.blockers).toContain(
      'License evidence is missing',
    );
  });
});
