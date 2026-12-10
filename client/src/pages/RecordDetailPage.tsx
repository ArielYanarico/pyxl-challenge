import { AlertCircle, ArrowLeft, UserCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CorrectionsCard } from '../components/CorrectionsCard';
import { CredentialsPanel } from '../components/CredentialsPanel';
import { PolicyApprovalCard } from '../components/PolicyApprovalCard';
import { PricingTableCard } from '../components/PricingTableCard';
import { StaffReviewForm } from '../components/StaffReviewForm';
import { StatusBadge } from '../components/StatusBadge';
import { useSession } from '../context/SessionContext';
import { useVendorActions, useVendorDetail } from '../hooks/useVendors';

export function RecordDetailPage() {
  const { id } = useParams();
  const { user } = useSession();
  const { data: vendor, isLoading, error } = useVendorDetail(user?.id ?? null, id);
  const { reviewMutation, verifyMutation, approveMutation } = useVendorActions(
    user?.id ?? null,
    id ?? '',
  );

  if (!user) {
    return (
      <section className="card stack">
        <div className="row"><UserCheck size={18} aria-hidden="true" /><h1>Select a demo session</h1></div>
        <p className="field-hint">Sign in above to inspect this vendor record.</p>
      </section>
    );
  }
  if (isLoading) return <p className="field-hint">Loading record…</p>;
  if (error || !vendor) {
    return (
      <div className="alert alert-err" role="alert">
        <AlertCircle size={16} aria-hidden="true" />
        <span>{error?.message ?? 'Vendor record not found'}</span>
      </div>
    );
  }

  const isStaff = user.role === 'staff';
  const flags = JSON.parse(vendor.ai_flags_json || '[]') as Array<{ field: string; severity: string; message: string }>;

  return (
    <div className="stack">
      <div className="row-between">
        <Link to="/records" className="btn btn-secondary">
          <ArrowLeft size={14} aria-hidden="true" /><span>Back to Records</span>
        </Link>
        <div className="row">
          <StatusBadge value={vendor.ai_source} />
          <StatusBadge value={vendor.status} />
        </div>
      </div>

      <section className="card stack">
        <h1>{vendor.company_name ?? 'Untitled Draft'}</h1>
        <p className="field-hint">
          Owner: <span className="mono">{vendor.vendor_id}</span> · Category: <strong>{vendor.service_category ?? 'Unset'}</strong> · Harbor Island: <strong>{vendor.serves_harbor_island === 1 ? 'Yes' : 'No'}</strong>
        </p>
        <p className="field-hint">
          Contact: {vendor.contact_name ?? '—'} · {vendor.contact_email ?? '—'} · {vendor.contact_phone ?? '—'}
        </p>
        <details open>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Original packet source (untrusted)</summary>
          <p className="field-hint" style={{ marginTop: 8 }}>{vendor.raw_text}</p>
        </details>
        {flags.length > 0 && (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {flags.map((f, i) => <li key={i} className="field-error"><strong>[{f.severity}]</strong> {f.field}: {f.message}</li>)}
          </ul>
        )}
      </section>

      <PricingTableCard items={vendor.pricing_items} />
      <CredentialsPanel
        credentials={vendor.credentials} isStaff={isStaff} isPending={verifyMutation.isPending}
        onVerify={(credId, status) => verifyMutation.mutate({ credId, status })}
      />
      <PolicyApprovalCard
        status={vendor.status} asOfDate={vendor.policy_evaluation.as_of_date}
        eligible={vendor.policy_evaluation.eligible} blockers={vendor.policy_evaluation.blockers}
        isStaff={isStaff} isApproving={approveMutation.isPending}
        approveError={approveMutation.error} onApprove={() => approveMutation.mutate()}
      />
      {isStaff && (
        <StaffReviewForm
          key={`${vendor.id}-${vendor.updated_at}`}
          vendor={vendor} isSaving={reviewMutation.isPending}
          isSaved={reviewMutation.isSuccess} error={reviewMutation.error}
          onSubmit={(body) => reviewMutation.mutate(body)}
        />
      )}
      <CorrectionsCard items={vendor.corrections} />
    </div>
  );
}
