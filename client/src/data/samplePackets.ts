export interface SamplePacket {
  id: string;
  label: string;
  vendorId: string;
  text: string;
}

export const SAMPLE_PACKETS: readonly SamplePacket[] = [
  {
    id: 'VN-001',
    label: 'VN-001 (Tide HVAC)',
    vendorId: 'vendor-001',
    text: 'Tide HVAC Demo LLC. Contact Taylor Demo, taylor@tide-hvac.example, 843-555-0101. HVAC maintenance and repair. We serve Harbor Island and Mainland District. Monday-Friday 8am-5pm; emergency availability by confirmation. English preferred. Standard labor $175 per hour, minimum one hour, plus $65 callout per visit. Emergency rates require a separate quote. Rates effective December 1, 2026. License DEMO-HVAC-001 expires December 31, 2027; evidence supplied for staff review. Insurance evidence DEMO-COI-001 expires March 31, 2027. W-9 received. Vendor agreement accepted.',
  },
  {
    id: 'VN-002',
    label: 'VN-002 (Marsh Garden)',
    vendorId: 'vendor-002',
    text: 'Marsh Garden Demo. Contact Alex Demo, alex@marsh-garden.example, 843-555-0102. Landscaping and garden maintenance on Harbor Island. Tuesdays and Thursdays; no emergency service. Maintenance starts at $95 per visit, minimum two visits per month. Irrigation repairs require a separate quote. Rates effective December 1, 2026. Insurance DEMO-COI-002 expires June 30, 2027; evidence supplied for staff review.',
  },
  {
    id: 'VN-003',
    label: 'VN-003 (Island Clean — Expired COI)',
    vendorId: 'vendor-003',
    text: 'Island Clean Demo. Contact Morgan Demo, morgan@island-clean.example, 843-555-0103. House cleaning on Harbor Island. Weekday availability; English. Typical clean estimated $290-$420 per visit, final price only after walkthrough; supplies included, no stated minimum. We are fully insured. Attached synthetic insurance record DEMO-COI-003 says expires November 30, 2026. W-9 received and agreement accepted. No current insurance renewal evidence supplied.',
  },
];
