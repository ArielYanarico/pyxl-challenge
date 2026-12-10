import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ManualDraftPayload } from '../api/vendors';
import { toManualPayload, type ManualFormFields } from '../schemas/manualDraft';

interface Props {
  rawText: string;
  vendorId?: string;
  isSubmitting: boolean;
  onSubmit: (payload: ManualDraftPayload) => void;
}

const INITIAL: ManualFormFields = {
  company: '', contact: '', email: '', category: 'Cleaning',
  harbor: true, basis: 'per_visit', dollars: '', insRef: '', insExp: '',
};

export function ManualVendorForm({ rawText, vendorId, isSubmitting, onSubmit }: Props) {
  const [f, setF] = useState<ManualFormFields>(INITIAL);
  const [formErr, setFormErr] = useState<string | null>(null);
  const set = <K extends keyof ManualFormFields>(k: K, v: ManualFormFields[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = toManualPayload(f, rawText, vendorId);
    if (res.error || !res.payload) return setFormErr(res.error ?? 'Invalid input');
    setFormErr(null);
    onSubmit(res.payload);
  };

  return (
    <form className="card stack" onSubmit={handleSubmit}>
      <h2>Manual Draft Entry</h2>
      {formErr && <div className="alert alert-err" role="alert">{formErr}</div>}
      <div className="grid-2">
        <div className="field">
          <label htmlFor="m-company">Company name *</label>
          <input id="m-company" className="input" value={f.company} onChange={(e) => set('company', e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="m-contact">Contact name *</label>
          <input id="m-contact" className="input" value={f.contact} onChange={(e) => set('contact', e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="m-email">Contact email *</label>
          <input id="m-email" type="email" className="input" value={f.email} onChange={(e) => set('email', e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="m-cat">Service category</label>
          <select id="m-cat" className="select" value={f.category} onChange={(e) => set('category', e.target.value as ManualFormFields['category'])}>
            <option value="HVAC">HVAC</option>
            <option value="Cleaning">Cleaning</option>
            <option value="Landscaping">Landscaping</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="m-basis">Pricing basis</label>
          <select id="m-basis" className="select" value={f.basis} onChange={(e) => set('basis', e.target.value as ManualFormFields['basis'])}>
            <option value="hourly">Hourly</option>
            <option value="per_visit">Per visit</option>
            <option value="starting_at">Starting at</option>
            <option value="quote_required">Quote required</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="m-amt">Amount (USD)</label>
          <input id="m-amt" inputMode="decimal" className="input" disabled={f.basis === 'quote_required'} value={f.dollars} onChange={(e) => set('dollars', e.target.value)} placeholder="e.g. 175" />
        </div>
        <div className="field">
          <label htmlFor="m-ins">Insurance reference (optional)</label>
          <input id="m-ins" className="input" value={f.insRef} onChange={(e) => set('insRef', e.target.value)} placeholder="DEMO-COI-..." />
        </div>
        <div className="field">
          <label htmlFor="m-exp">Insurance expiry (YYYY-MM-DD)</label>
          <input id="m-exp" className="input" value={f.insExp} onChange={(e) => set('insExp', e.target.value)} placeholder="2027-06-30" />
        </div>
      </div>
      <label className="row" htmlFor="m-harbor">
        <input id="m-harbor" type="checkbox" checked={f.harbor} onChange={(e) => set('harbor', e.target.checked)} />
        <span>Explicitly covers Harbor Island</span>
      </label>
      <div>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          <Save size={15} aria-hidden="true" />
          <span>{isSubmitting ? 'Saving…' : 'Save Manual Draft'}</span>
        </button>
      </div>
    </form>
  );
}
