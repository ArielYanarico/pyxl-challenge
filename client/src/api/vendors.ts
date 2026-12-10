import { apiFetch } from './http';
import type { VendorDetail, VendorRecord } from '../schemas/vendor';

export interface IntakeAiPayload {
  raw_text: string;
  source_type?: string;
  vendor_id?: string;
  mode?: 'fixture' | 'ollama';
  prompt_version?: 'v1' | 'v2';
}

export interface IntakeAiResponse {
  record: VendorDetail;
  trace: {
    mode: 'fixture' | 'ollama';
    model: string;
    prompt_version: 'v1' | 'v2';
    simulated: boolean;
    ai_status: 'ok' | 'fallback_manual';
    fallback_reason: string | null;
    tool_calls: Array<{ tool: string; arguments: unknown; result: unknown }>;
  };
}

export interface ManualDraftPayload {
  vendor_id?: string;
  source_type: string;
  raw_text: string;
  company_name?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  service_category?: 'HVAC' | 'Cleaning' | 'Landscaping' | null;
  service_area?: string | null;
  serves_harbor_island: boolean;
  pricing_items: Array<{
    service_label: string;
    basis: 'hourly' | 'per_visit' | 'starting_at' | 'quote_required';
    amount_cents?: number | null;
    source_excerpt: string;
  }>;
  credentials: Array<{
    type: 'insurance' | 'license';
    reference_code?: string | null;
    expires_on?: string | null;
    source_excerpt: string;
  }>;
}

export function intakeWithAi(userId: string, body: IntakeAiPayload) {
  return apiFetch<IntakeAiResponse>('/vendors/intake-ai', {
    method: 'POST',
    userId,
    body: JSON.stringify(body),
  });
}

export function createManualDraft(userId: string, body: ManualDraftPayload) {
  return apiFetch<VendorDetail>('/vendors', {
    method: 'POST',
    userId,
    body: JSON.stringify(body),
  });
}

export function listVendors(userId: string) {
  return apiFetch<VendorRecord[]>('/vendors', { userId });
}

export function getVendorDetail(userId: string, id: string) {
  return apiFetch<VendorDetail>(`/vendors/${id}`, { userId });
}

export function listApprovedVendors(userId: string) {
  return apiFetch<VendorRecord[]>('/vendors/approved', { userId });
}

export function reviewVendor(
  userId: string,
  id: string,
  body: Record<string, unknown>,
) {
  return apiFetch<VendorDetail>(`/vendors/${id}/review`, {
    method: 'PATCH',
    userId,
    body: JSON.stringify(body),
  });
}

export function verifyCredential(
  userId: string,
  recordId: string,
  credId: string,
  verification_status: 'verified' | 'rejected',
) {
  return apiFetch<VendorDetail>(
    `/vendors/${recordId}/credentials/${credId}/verify`,
    {
      method: 'PATCH',
      userId,
      body: JSON.stringify({ verification_status }),
    },
  );
}

export function approveVendor(userId: string, id: string) {
  return apiFetch<VendorDetail>(`/vendors/${id}/approve`, {
    method: 'POST',
    userId,
  });
}
