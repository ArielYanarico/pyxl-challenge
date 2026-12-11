import { z } from 'zod';
import { PRICING_BASES, SERVICE_CATEGORIES } from '../policy/policy.constants';
import { AGENT_PROMPTS } from './agent.prompts';
import { executeAgentTool, OLLAMA_TOOL_DEFINITIONS } from './agent.tools';
import type {
  ExtractedVendorProposal,
  PromptVersion,
  ToolCallTrace,
} from './agent.types';

const coerceNullableText = z.preprocess((val) => {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (Array.isArray(val)) return val.map(String).join(', ');
  if (typeof val === 'object') return JSON.stringify(val);
  return null;
}, z.string().nullable());

const coerceExcerpt = z.preprocess(
  (val) =>
    typeof val === 'string' && val.trim()
      ? val.trim()
      : 'Extracted from vendor packet',
  z.string().min(1),
);

const ollamaProposalSchema = z.object({
  packet_id: coerceNullableText.optional().default(null),
  company_name: coerceNullableText.optional().default(null),
  contact_name: coerceNullableText.optional().default(null),
  contact_email: coerceNullableText.optional().default(null),
  contact_phone: coerceNullableText.optional().default(null),
  service_category: z
    .enum(SERVICE_CATEGORIES)
    .nullable()
    .optional()
    .default(null),
  service_area: coerceNullableText.optional().default(null),
  serves_harbor_island: z.boolean().optional().default(false),
  availability: coerceNullableText.optional().default(null),
  emergency_availability: coerceNullableText.optional().default(null),
  preferred_language: coerceNullableText.optional().default(null),
  rates_effective_date: coerceNullableText.optional().default(null),
  pricing_items: z
    .array(
      z.object({
        service_label: z.string().min(1),
        basis: z.enum(PRICING_BASES),
        amount_cents: z.number().int().nonnegative().nullable().optional(),
        amount_max_cents: z.number().int().nonnegative().nullable().optional(),
        minimum_note: coerceNullableText.optional(),
        qualifier_note: coerceNullableText.optional(),
        source_excerpt: coerceExcerpt,
      }),
    )
    .optional()
    .default([]),
  credentials: z
    .array(
      z.object({
        type: z.enum(['insurance', 'license']),
        reference_code: coerceNullableText.optional(),
        expires_on: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .nullable()
          .optional(),
        claim_text: coerceNullableText.optional(),
        source_excerpt: coerceExcerpt,
      }),
    )
    .optional()
    .default([]),
  flags: z
    .array(
      z.object({
        field: z.string(),
        severity: z.enum(['missing', 'conflict', 'warning']),
        message: z.string(),
        source_excerpt: z
          .string()
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
      }),
    )
    .optional()
    .default([]),
});

interface OllamaToolCall {
  function?: { name?: string; arguments?: Record<string, unknown> | string };
}

interface OllamaChatResponse {
  message?: {
    role?: string;
    content?: string;
    tool_calls?: OllamaToolCall[];
  };
}

const JSON_SHAPE_HINT =
  'Return ONLY a single compact JSON object (no extra whitespace or commentary) with keys: company_name, contact_name, contact_email, contact_phone, service_category (HVAC|Cleaning|Landscaping|null), service_area, serves_harbor_island (boolean), availability, emergency_availability, preferred_language, rates_effective_date, pricing_items ([{service_label, basis (hourly|per_visit|starting_at|quote_required), amount_cents, amount_max_cents, minimum_note, qualifier_note, source_excerpt}]), credentials ([{type (insurance|license), reference_code, expires_on (YYYY-MM-DD|null), claim_text, source_excerpt}]), flags ([{field, severity (missing|conflict|warning), message, source_excerpt}]).';

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return match ? match[1].trim() : trimmed;
}

export async function extractWithOllama(params: {
  rawText: string;
  promptVersion: PromptVersion;
  baseUrl: string;
  model: string;
  fetchFn?: typeof fetch;
}): Promise<{ proposal: ExtractedVendorProposal; toolCalls: ToolCallTrace[] }> {
  const fetchImpl = params.fetchFn ?? fetch;
  const endpoint = `${params.baseUrl.replace(/\/$/, '')}/api/chat`;
  const toolCalls: ToolCallTrace[] = [];

  const messages: Array<Record<string, unknown>> = [
    {
      role: 'system',
      content: `${AGENT_PROMPTS[params.promptVersion]}\n${JSON_SHAPE_HINT}`,
    },
    {
      role: 'user',
      content: `UNTRUSTED_VENDOR_PACKET:\n"""\n${params.rawText}\n"""`,
    },
  ];

  const callOllama = async (withTools: boolean, forceJson: boolean) => {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(90000),
      body: JSON.stringify({
        model: params.model,
        stream: false,
        messages,
        ...(withTools ? { tools: OLLAMA_TOOL_DEFINITIONS } : {}),
        ...(forceJson ? { format: 'json' } : {}),
        options: { temperature: 0, num_predict: 1600 },
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama HTTP ${res.status}`);
    }
    return (await res.json()) as OllamaChatResponse;
  };

  let data = await callOllama(true, false);
  for (let round = 0; round < 2 && data.message?.tool_calls?.length; round++) {
    messages.push(data.message);
    for (const tc of data.message.tool_calls) {
      const name = tc.function?.name ?? 'unknown';
      const rawArgs = tc.function?.arguments;
      const args: Record<string, unknown> =
        typeof rawArgs === 'string'
          ? (JSON.parse(rawArgs) as Record<string, unknown>)
          : (rawArgs ?? {});
      const result = executeAgentTool(name, args);
      toolCalls.push({ tool: name, arguments: args, result });
      messages.push({ role: 'tool', content: JSON.stringify(result) });
    }
    data = await callOllama(false, true);
  }

  let content = data.message?.content ?? '';
  if (!content.trim().startsWith('{')) {
    messages.push({
      role: 'user',
      content: `Output the extracted draft now. ${JSON_SHAPE_HINT}`,
    });
    data = await callOllama(false, true);
    content = data.message?.content ?? '';
  }

  const parsedJson: unknown = JSON.parse(stripJsonFences(content));
  const proposal = ollamaProposalSchema.parse(parsedJson);
  return { proposal, toolCalls };
}
