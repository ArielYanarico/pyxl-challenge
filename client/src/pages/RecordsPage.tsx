import { AlertCircle, ArrowRight, FolderKanban, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useSession } from '../context/SessionContext';
import { useVendorsList } from '../hooks/useVendors';

export function RecordsPage() {
  const { user } = useSession();
  const { data: records = [], isLoading, error } = useVendorsList(user?.id ?? null);

  if (!user) {
    return (
      <section className="card stack">
        <div className="row"><UserCheck size={18} aria-hidden="true" /><h1>Select a demo session</h1></div>
        <p className="field-hint">Choose a vendor or staff reviewer in the top bar to view records.</p>
      </section>
    );
  }

  return (
    <section className="card stack">
      <div className="row-between">
        <div className="row"><FolderKanban size={18} aria-hidden="true" /><h1>Vendor Records</h1></div>
        <span className="badge mono">Scope: {user.role === 'staff' ? 'All vendors' : user.id}</span>
      </div>

      {isLoading && <p className="field-hint">Loading vendor records…</p>}
      {error && (
        <div className="alert alert-err" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error.message}</span>
        </div>
      )}
      {!isLoading && !error && records.length === 0 && (
        <p className="field-hint">No records yet. Submit a packet on the <Link to="/">Intake</Link> page.</p>
      )}

      {records.length > 0 && (
        <table className="table">
          <caption className="field-hint" style={{ textAlign: 'left', marginBottom: 8 }}>
            Vendor intake drafts and reviewed submissions
          </caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Owner</th>
              <th scope="col">Category</th>
              <th scope="col">Source</th>
              <th scope="col">Status</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.company_name ?? 'Untitled Draft'}</strong></td>
                <td className="mono">{r.vendor_id}</td>
                <td>{r.service_category ?? '—'}</td>
                <td><StatusBadge value={r.ai_source} /></td>
                <td><StatusBadge value={r.status} /></td>
                <td>
                  <Link to={`/records/${r.id}`} className="btn btn-secondary">
                    <span>Open</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
