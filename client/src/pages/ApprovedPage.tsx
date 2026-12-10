import { AlertCircle, ArrowRight, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useSession } from '../context/SessionContext';
import { useApprovedVendors } from '../hooks/useVendors';

export function ApprovedPage() {
  const { user } = useSession();
  const isStaff = user?.role === 'staff';
  const { data: records = [], isLoading, error } = useApprovedVendors(user?.id ?? null, isStaff);

  if (!user) {
    return (
      <section className="card stack">
        <div className="row"><UserCheck size={18} aria-hidden="true" /><h1>Select a demo session</h1></div>
        <p className="field-hint">Sign in as staff-001 to view the approved vendor directory.</p>
      </section>
    );
  }

  if (!isStaff) {
    return (
      <section className="card stack">
        <div className="alert alert-warn" role="alert">
          <ShieldAlert size={16} aria-hidden="true" />
          <span>Staff-only directory: switch to <strong>staff-001</strong> to view approved vendors.</span>
        </div>
      </section>
    );
  }

  return (
    <section className="card stack">
      <div className="row-between">
        <div className="row"><ShieldCheck size={18} aria-hidden="true" /><h1>Approved Vendors</h1></div>
        <span className="badge badge-ok">Harbor Island Verified</span>
      </div>
      {isLoading && <p className="field-hint">Loading approved vendors…</p>}
      {error && <div className="alert alert-err" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error.message}</span></div>}
      {!isLoading && !error && records.length === 0 && (
        <p className="field-hint">No approved vendors yet. Review and approve a record first.</p>
      )}
      {records.length > 0 && (
        <table className="table">
          <caption className="field-hint" style={{ textAlign: 'left', marginBottom: 8 }}>
            Staff-approved vendors eligible for Harbor Island
          </caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Category</th>
              <th scope="col">Contact</th>
              <th scope="col">Approved By</th>
              <th scope="col">Status</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.company_name}</strong></td>
                <td>{r.service_category}</td>
                <td>{r.contact_name} ({r.contact_email ?? r.contact_phone})</td>
                <td className="mono">{r.approved_by}</td>
                <td><StatusBadge value={r.status} /></td>
                <td>
                  <Link to={`/records/${r.id}`} className="btn btn-secondary">
                    <span>Inspect</span>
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
