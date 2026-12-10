import { AgentService } from './agent.service';

describe('AgentService', () => {
  const service = new AgentService();

  it('labels fixture output as simulated', async () => {
    const res = await service.extract({
      raw_text: 'Marsh Garden Demo, starts at $95 per visit',
      mode: 'fixture',
      prompt_version: 'v2',
    });

    expect(res.simulated).toBe(true);
    expect(res.ai_source).toBe('fixture');
    expect(res.ai_status).toBe('ok');
    expect(res.proposal.company_name).toBe('Marsh Garden Demo');
  });

  it('falls back to manual draft when Ollama fails', async () => {
    const failingFetch = (() =>
      Promise.reject(new Error('ECONNREFUSED'))) as unknown as typeof fetch;

    const res = await service.extract(
      { raw_text: 'Some vendor packet', mode: 'ollama', prompt_version: 'v2' },
      failingFetch,
    );

    expect(res.ai_status).toBe('fallback_manual');
    expect(res.ai_source).toBe('manual');
    expect(res.fallback_reason).toContain('ECONNREFUSED');
    expect(res.proposal.flags[0].severity).toBe('warning');
  });
});
