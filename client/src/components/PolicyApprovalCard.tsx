import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ApiError } from '../api/http';

interface Props {
  status: string;
  asOfDate: string;
  eligible: boolean;
  blockers: string[];
  isStaff: boolean;
  isApproving: boolean;
  approveError: Error | null;
  onApprove: () => void;
}

export function PolicyApprovalCard(p: Props) {
  const errBlockers = p.approveError instanceof ApiError ? p.approveError.blockers : undefined;

  return (
    <section className="card stack">
      <div className="row-between">
        <div className="row">
          <ShieldCheck size={17} aria-hidden="true" />
          <h2>Approval Policy Check</h2>
        </div>
        <span className="badge mono">as_of_date: {p.asOfDate}</span>
      </div>

      {p.eligible ? (
        <div className="alert alert-ok" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>All approval requirements satisfied.</span>
        </div>
      ) : (
        <div className="alert alert-err" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div className="stack" style={{ gap: 4 }}>
            <strong>Blocked by policy:</strong>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {p.blockers.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
        </div>
      )}

      {p.approveError && (
        <div className="alert alert-err" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{p.approveError.message}{errBlockers ? `: ${errBlockers.join('; ')}` : ''}</span>
        </div>
      )}

      {p.isStaff && p.status !== 'approved' && (
        <div>
          <button type="button" className="btn btn-primary" disabled={p.isApproving} onClick={p.onApprove}>
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{p.isApproving ? 'Approving…' : 'Approve Vendor'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
