import { Sparkles } from 'lucide-react';
import type { FormEvent } from 'react';

interface Props {
  rawText: string;
  mode: 'fixture' | 'ollama';
  promptVersion: 'v1' | 'v2';
  isStaff: boolean;
  targetVendorId: string;
  isPending: boolean;
  onRawTextChange: (val: string) => void;
  onModeChange: (val: 'fixture' | 'ollama') => void;
  onPromptVersionChange: (val: 'v1' | 'v2') => void;
  onTargetVendorIdChange: (val: string) => void;
  onSubmit: (e: FormEvent) => void;
}

export function AiIntakeForm(p: Props) {
  return (
    <form className="stack" onSubmit={p.onSubmit}>
      <div className="field">
        <label htmlFor="packet-text">Vendor packet text (untrusted input) *</label>
        <textarea id="packet-text" className="textarea" value={p.rawText} onChange={(e) => p.onRawTextChange(e.target.value)} required placeholder="Paste vendor email or note..." />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="ai-mode">Extraction mode</label>
          <select id="ai-mode" className="select" value={p.mode} onChange={(e) => p.onModeChange(e.target.value as 'fixture' | 'ollama')}>
            <option value="fixture">Fixture (deterministic simulated)</option>
            <option value="ollama">Ollama local (qwen2.5:3b)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="prompt-ver">Prompt version (v1 vs v2 learning)</label>
          <select id="prompt-ver" className="select" value={p.promptVersion} onChange={(e) => p.onPromptVersionChange(e.target.value as 'v1' | 'v2')}>
            <option value="v2">v2 (hardened date check)</option>
            <option value="v1">v1 (baseline / controlled mistake)</option>
          </select>
        </div>
      </div>
      {p.isStaff && (
        <div className="field">
          <label htmlFor="staff-vendor-id">Assign owner vendor_id (optional for staff)</label>
          <input id="staff-vendor-id" className="input" value={p.targetVendorId} onChange={(e) => p.onTargetVendorIdChange(e.target.value)} placeholder="e.g. vendor-001 or vendor-003" />
        </div>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={p.isPending}>
          <Sparkles size={15} aria-hidden="true" />
          <span>{p.isPending ? 'Extracting draft…' : 'Extract & Save Draft'}</span>
        </button>
      </div>
    </form>
  );
}
