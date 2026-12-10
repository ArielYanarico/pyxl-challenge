import { DollarSign } from 'lucide-react';
import type { PricingItem } from '../schemas/vendor';

function formatAmount(item: PricingItem): string {
  if (item.basis === 'quote_required' || item.amount_cents === null) {
    return 'Quote required';
  }
  const min = `$${(item.amount_cents / 100).toFixed(2)}`;
  if (item.amount_max_cents !== null) {
    return `${min}–$${(item.amount_max_cents / 100).toFixed(2)}`;
  }
  return min;
}

export function PricingTableCard({ items }: { items: PricingItem[] }) {
  return (
    <section className="card stack">
      <div className="row">
        <DollarSign size={17} aria-hidden="true" />
        <h2>Pricing Items</h2>
      </div>
      {items.length === 0 ? (
        <p className="field-hint">No pricing items captured yet.</p>
      ) : (
        <table className="table">
          <caption className="field-hint" style={{ textAlign: 'left', marginBottom: 8 }}>
            Structured pricing preserving exact basis, qualifiers, and source excerpts
          </caption>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Basis</th>
              <th scope="col">Amount</th>
              <th scope="col">Minimum / Qualifiers</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.service_label}</strong></td>
                <td className="mono">{item.basis}</td>
                <td className="mono">{formatAmount(item)}</td>
                <td>{[item.minimum_note, item.qualifier_note].filter(Boolean).join(' · ') || '—'}</td>
                <td className="field-hint">{item.source_excerpt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
