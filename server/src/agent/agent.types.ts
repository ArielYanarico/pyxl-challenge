import type { CreateVendorDto } from '../vendors/vendors.schemas';

export type PromptVersion = 'v1' | 'v2';
export type ModelMode = 'fixture' | 'ollama';

export interface ExtractionFlag {
  field: string;
  severity: 'missing' | 'conflict' | 'warning';
  message: string;
  source_excerpt?: string;
}

export interface ToolCallTrace {
  tool: string;
  arguments: Record<string, unknown>;
  result: unknown;
}

export interface ExtractedVendorProposal {
  packet_id: string | null;
  company_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  service_category: 'HVAC' | 'Cleaning' | 'Landscaping' | null;
  service_area: string | null;
  serves_harbor_island: boolean;
  availability: string | null;
  emergency_availability: string | null;
  preferred_language: string | null;
  rates_effective_date: string | null;
  pricing_items: CreateVendorDto['pricing_items'];
  credentials: CreateVendorDto['credentials'];
  flags: ExtractionFlag[];
}
