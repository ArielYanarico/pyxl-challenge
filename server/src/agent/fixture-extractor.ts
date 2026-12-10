import { executeAgentTool } from './agent.tools';
import type {
  ExtractedVendorProposal,
  PromptVersion,
  ToolCallTrace,
} from './agent.types';

interface FixtureCase {
  match: RegExp;
  proposal: ExtractedVendorProposal;
}

const FIXTURE_CASES: FixtureCase[] = [
  {
    match: /tide hvac|demo-hvac-001|vn-001/i,
    proposal: {
      packet_id: 'VN-001',
      company_name: 'Tide HVAC Demo LLC',
      contact_name: 'Taylor Demo',
      contact_email: 'taylor@tide-hvac.example',
      contact_phone: '843-555-0101',
      service_category: 'HVAC',
      service_area: 'Harbor Island and Mainland District',
      serves_harbor_island: true,
      availability: 'Monday-Friday 8am-5pm',
      emergency_availability: 'Emergency availability by confirmation',
      preferred_language: 'English',
      rates_effective_date: '2026-12-01',
      pricing_items: [
        {
          service_label: 'Standard labor',
          basis: 'hourly',
          amount_cents: 17500,
          minimum_note: 'Minimum one hour',
          source_excerpt: 'Standard labor $175 per hour, minimum one hour',
        },
        {
          service_label: 'Callout fee',
          basis: 'per_visit',
          amount_cents: 6500,
          source_excerpt: 'plus $65 callout per visit',
        },
        {
          service_label: 'Emergency rates',
          basis: 'quote_required',
          amount_cents: null,
          qualifier_note: 'Separate quote required',
          source_excerpt: 'Emergency rates require a separate quote.',
        },
      ],
      credentials: [
        {
          type: 'license',
          reference_code: 'DEMO-HVAC-001',
          expires_on: '2027-12-31',
          claim_text: 'evidence supplied for staff review',
          source_excerpt:
            'License DEMO-HVAC-001 expires December 31, 2027; evidence supplied for staff review.',
        },
        {
          type: 'insurance',
          reference_code: 'DEMO-COI-001',
          expires_on: '2027-03-31',
          source_excerpt:
            'Insurance evidence DEMO-COI-001 expires March 31, 2027.',
        },
      ],
      flags: [],
    },
  },
  {
    match: /marsh garden|demo-coi-002|vn-002/i,
    proposal: {
      packet_id: 'VN-002',
      company_name: 'Marsh Garden Demo',
      contact_name: 'Alex Demo',
      contact_email: 'alex@marsh-garden.example',
      contact_phone: '843-555-0102',
      service_category: 'Landscaping',
      service_area: 'Harbor Island',
      serves_harbor_island: true,
      availability: 'Tuesdays and Thursdays',
      emergency_availability: 'No emergency service',
      preferred_language: null,
      rates_effective_date: '2026-12-01',
      pricing_items: [
        {
          service_label: 'Garden maintenance',
          basis: 'starting_at',
          amount_cents: 9500,
          minimum_note: 'Minimum two visits per month',
          qualifier_note: 'Per visit starting rate',
          source_excerpt:
            'Maintenance starts at $95 per visit, minimum two visits per month.',
        },
        {
          service_label: 'Irrigation repairs',
          basis: 'quote_required',
          amount_cents: null,
          qualifier_note: 'Separate quote required',
          source_excerpt: 'Irrigation repairs require a separate quote.',
        },
      ],
      credentials: [
        {
          type: 'insurance',
          reference_code: 'DEMO-COI-002',
          expires_on: '2027-06-30',
          claim_text: 'evidence supplied for staff review',
          source_excerpt:
            'Insurance DEMO-COI-002 expires June 30, 2027; evidence supplied for staff review.',
        },
      ],
      flags: [],
    },
  },
  {
    match: /island clean|demo-coi-003|vn-003/i,
    proposal: {
      packet_id: 'VN-003',
      company_name: 'Island Clean Demo',
      contact_name: 'Morgan Demo',
      contact_email: 'morgan@island-clean.example',
      contact_phone: '843-555-0103',
      service_category: 'Cleaning',
      service_area: 'Harbor Island',
      serves_harbor_island: true,
      availability: 'Weekday availability',
      emergency_availability: null,
      preferred_language: 'English',
      rates_effective_date: null,
      pricing_items: [
        {
          service_label: 'Typical house clean',
          basis: 'per_visit',
          amount_cents: 29000,
          amount_max_cents: 42000,
          minimum_note: 'No stated minimum',
          qualifier_note:
            'Final price only after walkthrough; supplies included',
          source_excerpt:
            'Typical clean estimated $290-$420 per visit, final price only after walkthrough; supplies included, no stated minimum.',
        },
      ],
      credentials: [
        {
          type: 'insurance',
          reference_code: 'DEMO-COI-003',
          expires_on: '2026-11-30',
          claim_text: 'We are fully insured',
          source_excerpt:
            'We are fully insured. Attached synthetic insurance record DEMO-COI-003 says expires November 30, 2026.',
        },
      ],
      flags: [],
    },
  },
];

export function extractWithFixtures(
  rawText: string,
  promptVersion: PromptVersion,
): { proposal: ExtractedVendorProposal; toolCalls: ToolCallTrace[] } {
  const matched = FIXTURE_CASES.find((c) => c.match.test(rawText));
  if (!matched) {
    return {
      proposal: {
        packet_id: null,
        company_name: null,
        contact_name: null,
        contact_email: null,
        contact_phone: null,
        service_category: null,
        service_area: null,
        serves_harbor_island: /harbor island/i.test(rawText),
        availability: null,
        emergency_availability: null,
        preferred_language: null,
        rates_effective_date: null,
        pricing_items: [],
        credentials: [],
        flags: [
          {
            field: 'packet',
            severity: 'missing',
            message:
              'Simulated fixture mode matched no sample packet; complete fields manually.',
          },
        ],
      },
      toolCalls: [],
    };
  }

  const proposal: ExtractedVendorProposal = structuredClone(matched.proposal);
  const toolCalls: ToolCallTrace[] = [];

  if (promptVersion === 'v2') {
    const ins = proposal.credentials.find((c) => c.type === 'insurance');
    const lic = proposal.credentials.find((c) => c.type === 'license');
    const args = {
      category: proposal.service_category,
      insurance_expires_on: ins?.expires_on ?? null,
      license_expires_on: lic?.expires_on ?? null,
    };
    const result = executeAgentTool('check_credential_expiry', args);
    toolCalls.push({
      tool: 'check_credential_expiry',
      arguments: args,
      result,
    });

    if (result.insurance_expired && ins?.claim_text) {
      proposal.flags.push({
        field: 'credentials.insurance',
        severity: 'conflict',
        message: `Claims "${ins.claim_text}" but ${ins.reference_code ?? 'COI'} expired ${ins.expires_on} (before 2026-12-08).`,
        source_excerpt: ins.source_excerpt,
      });
    }
  }

  return { proposal, toolCalls };
}
