import { extractWithFixtures } from './fixture-extractor';

const VN_001_TEXT =
  'Tide HVAC Demo LLC. Contact Taylor Demo. Standard labor $175 per hour, minimum one hour, plus $65 callout per visit. Emergency rates require a separate quote.';

const VN_003_TEXT =
  'Island Clean Demo. Contact Morgan Demo. We are fully insured. Attached synthetic insurance record DEMO-COI-003 says expires November 30, 2026.';

describe('extractWithFixtures (deterministic + v1 vs v2)', () => {
  it('preserves VN-001 pricing bases, qualifiers, and null quote amount', () => {
    const { proposal } = extractWithFixtures(VN_001_TEXT, 'v2');

    expect(proposal.service_category).toBe('HVAC');
    expect(proposal.pricing_items).toHaveLength(3);
    expect(proposal.pricing_items[0].basis).toBe('hourly');
    expect(proposal.pricing_items[0].amount_cents).toBe(17500);
    expect(proposal.pricing_items[1].basis).toBe('per_visit');
    expect(proposal.pricing_items[1].amount_cents).toBe(6500);
    expect(proposal.pricing_items[2].basis).toBe('quote_required');
    expect(proposal.pricing_items[2].amount_cents).toBeNull();
  });

  it('demonstrates v1 -> v2 learning improvement on VN-003 expired insurance', () => {
    const v1 = extractWithFixtures(VN_003_TEXT, 'v1');
    const v2 = extractWithFixtures(VN_003_TEXT, 'v2');

    expect(v1.toolCalls).toHaveLength(0);
    expect(v1.proposal.flags).toHaveLength(0);

    expect(v2.toolCalls[0].tool).toBe('check_credential_expiry');
    expect(v2.proposal.flags).toHaveLength(1);
    expect(v2.proposal.flags[0].severity).toBe('conflict');
    expect(v2.proposal.flags[0].message).toContain('2026-11-30');
  });

  it('flags unmatched packets for manual completion', () => {
    const res = extractWithFixtures('New Harbor Island handyman note', 'v2');
    expect(res.proposal.serves_harbor_island).toBe(true);
    expect(res.proposal.flags[0].severity).toBe('missing');
  });
});
