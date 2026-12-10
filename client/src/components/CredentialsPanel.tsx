import { Check, ShieldCheck, X } from 'lucide-react';
import type { CredentialItem } from '../schemas/vendor';
import { StatusBadge } from './StatusBadge';

interface Props {
  credentials: CredentialItem[];
  isStaff: boolean;
  isPending: boolean;
  onVerify: (credId: string, status: 'verified' | 'rejected') => void;
}

export function CredentialsPanel({ credentials, isStaff, isPending, onVerify }: Props) {
  return (
    <section className="card stack">
      <div className="row">
        <ShieldCheck size={17} aria-hidden="true" />
        <h2>Credentials & Evidence</h2>
      </div>
      {credentials.length === 0 ? (
        <p className="field-hint">No insurance or license evidence extracted.</p>
      ) : (
        <ul className="stack" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {credentials.map((c) => (
            <li key={c.id} className="card stack" style={{ padding: 14 }}>
              <div className="row-between">
                <div className="row">
                  <strong style={{ textTransform: 'capitalize' }}>{c.type}</strong>
                  <span className="mono">{c.reference_code ?? 'No ref'}</span>
                  <span className="mono">Expires: {c.expires_on ?? 'Missing'}</span>
                </div>
                <StatusBadge value={c.verification_status} />
              </div>
              {c.claim_text && <p className="field-hint">Claim: &ldquo;{c.claim_text}&rdquo;</p>}
              <p className="field-hint">Source: {c.source_excerpt}</p>
              {isStaff && (
                <div className="row">
                  <button type="button" className="btn btn-secondary" disabled={isPending} onClick={() => onVerify(c.id, 'verified')}>
                    <Check size={14} aria-hidden="true" /><span>Verify Evidence</span>
                  </button>
                  <button type="button" className="btn btn-secondary" disabled={isPending} onClick={() => onVerify(c.id, 'rejected')}>
                    <X size={14} aria-hidden="true" /><span>Reject</span>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
