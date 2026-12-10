import { Injectable } from '@nestjs/common';
import type {
  ExtractedVendorProposal,
  ModelMode,
  PromptVersion,
  ToolCallTrace,
} from './agent.types';
import { extractWithFixtures } from './fixture-extractor';
import { extractWithOllama } from './ollama.client';

export interface AgentExtractionOutcome {
  mode: ModelMode;
  model: string;
  prompt_version: PromptVersion;
  ai_source: 'live' | 'fixture' | 'manual';
  simulated: boolean;
  ai_status: 'ok' | 'fallback_manual';
  fallback_reason: string | null;
  tool_calls: ToolCallTrace[];
  proposal: ExtractedVendorProposal;
}

function emptyManualProposal(message: string): ExtractedVendorProposal {
  return {
    packet_id: null,
    company_name: null,
    contact_name: null,
    contact_email: null,
    contact_phone: null,
    service_category: null,
    service_area: null,
    serves_harbor_island: false,
    availability: null,
    emergency_availability: null,
    preferred_language: null,
    rates_effective_date: null,
    pricing_items: [],
    credentials: [],
    flags: [{ field: 'agent', severity: 'warning', message }],
  };
}

@Injectable()
export class AgentService {
  async extract(
    params: {
      raw_text: string;
      mode?: ModelMode;
      prompt_version?: PromptVersion;
    },
    fetchFn?: typeof fetch,
  ): Promise<AgentExtractionOutcome> {
    const mode: ModelMode =
      params.mode ??
      (process.env.MODEL_MODE === 'ollama' ? 'ollama' : 'fixture');
    const promptVersion: PromptVersion = params.prompt_version ?? 'v2';
    const modelName = process.env.OLLAMA_MODEL ?? 'qwen2.5:3b';
    const baseUrl = process.env.OLLAMA_URL ?? 'http://localhost:11434';

    if (mode === 'fixture') {
      const { proposal, toolCalls } = extractWithFixtures(
        params.raw_text,
        promptVersion,
      );
      return {
        mode: 'fixture',
        model: 'deterministic-fixture',
        prompt_version: promptVersion,
        ai_source: 'fixture',
        simulated: true,
        ai_status: 'ok',
        fallback_reason: null,
        tool_calls: toolCalls,
        proposal,
      };
    }

    try {
      const { proposal, toolCalls } = await extractWithOllama({
        rawText: params.raw_text,
        promptVersion,
        baseUrl,
        model: modelName,
        fetchFn,
      });
      return {
        mode: 'ollama',
        model: modelName,
        prompt_version: promptVersion,
        ai_source: 'live',
        simulated: false,
        ai_status: 'ok',
        fallback_reason: null,
        tool_calls: toolCalls,
        proposal,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Model failure';
      return {
        mode: 'ollama',
        model: modelName,
        prompt_version: promptVersion,
        ai_source: 'manual',
        simulated: false,
        ai_status: 'fallback_manual',
        fallback_reason: reason,
        tool_calls: [],
        proposal: emptyManualProposal(
          `AI extraction failed (${reason}); complete fields manually.`,
        ),
      };
    }
  }
}
