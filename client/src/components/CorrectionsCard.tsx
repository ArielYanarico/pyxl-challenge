import { History } from 'lucide-react';
import type { CorrectionItem } from '../schemas/vendor';

export function CorrectionsCard({ items }: { items: CorrectionItem[] }) {
  return (
    <section className="card stack">
      <div className="row">
        <History size={17} aria-hidden="true" />
        <h2>Reviewer Corrections ({items.length})</h2>
      </div>
      {items.length === 0 ? (
        <p className="field-hint">No staff corrections logged yet.</p>
      ) : (
        <ul className="stack" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {items.map((c) => (
            <li key={c.id} className="card stack" style={{ padding: 12, gap: 4 }}>
              <div className="row-between">
                <strong className="mono">{c.field_name}</strong>
                <span className="field-hint mono">{c.actor_id} · {c.created_at}</span>
              </div>
              <p style={{ margin: 0 }}>
                <span className="field-hint">{c.original_suggestion ?? 'null'}</span>{' -> '}
                <strong>{c.corrected_value}</strong>
              </p>
              <p className="field-hint" style={{ margin: 0 }}>Reason: {c.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
