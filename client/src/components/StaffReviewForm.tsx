import { CheckCircle2, PencilLine } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { VendorDetail } from '../schemas/vendor';

interface Props {
  vendor: VendorDetail;
  isSaving: boolean;
  isSaved: boolean;
  error: Error | null;
  onSubmit: (body: Record<string, unknown>) => void;
}

export function StaffReviewForm({ vendor, isSaving, isSaved, error, onSubmit }: Props) {
  const [company, setCompany] = useState(vendor.company_name ?? '');
  const [contact, setContact] = useState(vendor.contact_name ?? '');
  const [email, setEmail] = useState(vendor.contact_email ?? '');
  const [category, setCategory] = useState(vendor.service_category ?? 'Cleaning');
  const [area, setArea] = useState(vendor.service_area ?? '');
  const [harbor, setHarbor] = useState(vendor.serves_harbor_island === 1);
  const [reason, setReason] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onSubmit({
      company_name: company.trim() || null,
      contact_name: contact.trim() || null,
      contact_email: email.trim() || null,
      service_category: category || null,
      service_area: area.trim() || null,
      serves_harbor_island: harbor,
      reason: reason.trim(),
    });
    setReason('');
  };

  return (
    <form className="card stack" onSubmit={handleSubmit}>
      <div className="row">
        <PencilLine size={17} aria-hidden="true" />
        <h2>Staff Review & Correction</h2>
      </div>
      {error && <div className="alert alert-err" role="alert">{error.message}</div>}
      {isSaved && (
        <div className="alert alert-ok" role="status">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>Review saved and corrections logged.</span>
        </div>
      )}
      <div className="grid-2">
        <div className="field">
          <label htmlFor="rev-company">Company name</label>
          <input id="rev-company" className="input" value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rev-contact">Contact name</label>
          <input id="rev-contact" className="input" value={contact} onChange={(e) => setContact(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rev-email">Contact email</label>
          <input id="rev-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rev-cat">Service category</label>
          <select id="rev-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="HVAC">HVAC</option>
            <option value="Cleaning">Cleaning</option>
            <option value="Landscaping">Landscaping</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="rev-area">Service area</label>
          <input id="rev-area" className="input" value={area} onChange={(e) => setArea(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rev-reason">Correction reason *</label>
          <input id="rev-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="e.g. Fixed missing Harbor Island flag" />
        </div>
      </div>
      <label className="row" htmlFor="rev-harbor">
        <input id="rev-harbor" type="checkbox" checked={harbor} onChange={(e) => setHarbor(e.target.checked)} />
        <span>Explicitly covers Harbor Island</span>
      </label>
      <div>
        <button type="submit" className="btn btn-primary" disabled={isSaving}>
          <span>{isSaving ? 'Saving…' : 'Save Review & Log Correction'}</span>
        </button>
      </div>
    </form>
  );
}
