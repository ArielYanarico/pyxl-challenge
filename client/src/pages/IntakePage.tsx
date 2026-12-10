import { AlertCircle, CheckCircle2, FileText, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AiIntakeForm } from '../components/AiIntakeForm';
import { AiTraceCard } from '../components/AiTraceCard';
import { ManualVendorForm } from '../components/ManualVendorForm';
import { SamplePacketBar } from '../components/SamplePacketBar';
import { useSession } from '../context/SessionContext';
import { useIntake } from '../hooks/useIntake';

export function IntakePage() {
  const { user } = useSession();
  const { aiMutation, manualMutation } = useIntake(user?.id ?? null);
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<'fixture' | 'ollama'>('fixture');
  const [promptVersion, setPromptVersion] = useState<'v1' | 'v2'>('v2');
  const [targetVendorId, setTargetVendorId] = useState('');
  const [showManual, setShowManual] = useState(false);

  if (!user) {
    return (
      <section className="card stack">
        <div className="row"><UserCheck size={18} aria-hidden="true" /><h1>Select a demo session</h1></div>
        <p className="field-hint">Choose a vendor or staff reviewer in the top bar to submit a packet.</p>
      </section>
    );
  }

  const handleAiSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    aiMutation.mutate({
      raw_text: rawText,
      source_type: 'paste',
      mode,
      prompt_version: promptVersion,
      vendor_id: user.role === 'staff' && targetVendorId.trim() ? targetVendorId.trim() : undefined,
    });
  };

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row-between">
          <h1>Vendor Intake</h1>
          <button type="button" className="btn btn-secondary" onClick={() => setShowManual((v) => !v)}>
            <FileText size={15} aria-hidden="true" />
            <span>{showManual ? 'Hide Manual Form' : 'Manual Entry Fallback'}</span>
          </button>
        </div>
        <SamplePacketBar onSelect={(p) => { setRawText(p.text); if (user.role === 'staff') setTargetVendorId(p.vendorId); }} />
        <AiIntakeForm
          rawText={rawText} mode={mode} promptVersion={promptVersion}
          isStaff={user.role === 'staff'} targetVendorId={targetVendorId} isPending={aiMutation.isPending}
          onRawTextChange={setRawText} onModeChange={setMode} onPromptVersionChange={setPromptVersion}
          onTargetVendorIdChange={setTargetVendorId} onSubmit={handleAiSubmit}
        />
      </section>

      {aiMutation.isError && <div className="alert alert-err" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{aiMutation.error.message}</span></div>}
      {aiMutation.data && <AiTraceCard result={aiMutation.data} />}
      {manualMutation.isSuccess && (
        <div className="alert alert-ok" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Manual draft saved. <Link to={`/records/${manualMutation.data.id}`}>Open record</Link></span>
        </div>
      )}
      {showManual && (
        <ManualVendorForm
          rawText={rawText}
          vendorId={user.role === 'staff' && targetVendorId.trim() ? targetVendorId.trim() : undefined}
          isSubmitting={manualMutation.isPending}
          onSubmit={(payload) => manualMutation.mutate(payload)}
        />
      )}
    </div>
  );
}
