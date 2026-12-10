import { z } from 'zod';
import type { ManualDraftPayload } from '../api/vendors';

export const manualFormSchema = z.object({
  company_name: z.string().trim().min(1, 'Company name is required'),
  contact_name: z.string().trim().min(1, 'Contact name is required'),
  contact_email: z.string().trim().min(1, 'Contact email is required'),
  service_category: z.enum(['HVAC', 'Cleaning', 'Landscaping']),
});

export interface ManualFormFields {
  company: string;
  contact: string;
  email: string;
  category: 'HVAC' | 'Cleaning' | 'Landscaping';
  harbor: boolean;
  basis: 'hourly' | 'per_visit' | 'starting_at' | 'quote_required';
  dollars: string;
  insRef: string;
  insExp: string;
}

export function toManualPayload(
  fields: ManualFormFields,
  rawText: string,
  vendorId?: string,
): { payload?: ManualDraftPayload; error?: string } {
  const parsed = manualFormSchema.safeParse({
    company_name: fields.company,
    contact_name: fields.contact,
    contact_email: fields.email,
    service_category: fields.category,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const cents =
    fields.basis === 'quote_required' || !fields.dollars.trim()
      ? null
      : Math.round(Number(fields.dollars) * 100);
  return {
    payload: {
      vendor_id: vendorId,
      source_type: 'manual_form',
      raw_text: rawText.trim() || `${fields.company} — manual entry`,
      ...parsed.data,
      serves_harbor_island: fields.harbor,
      pricing_items: [
        {
          service_label: 'Primary rate',
          basis: fields.basis,
          amount_cents: cents,
          source_excerpt: 'Manual intake entry',
        },
      ],
      credentials: fields.insRef.trim()
        ? [
            {
              type: 'insurance',
              reference_code: fields.insRef.trim(),
              expires_on: fields.insExp.trim() || null,
              source_excerpt: 'Manual intake entry',
            },
          ]
        : [],
    },
  };
}
