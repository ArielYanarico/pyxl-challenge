import { AlertTriangle, ArrowRight, Cpu, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { IntakeAiResponse } from '../api/vendors';
import { StatusBadge } from './StatusBadge';

export function AiTraceCard({ result }: { result: IntakeAiResponse }) {
  const { record, trace } = result;
  const flags = JSON.parse(record.ai_flags_json || '[]') as Array<{
    field: string;
    severity: string;
    message: string;
  }>;

  return (
    <section className="card stack" aria-live="polite">
      <div className="row-between">
        <div className="row">
          <Cpu size={16} aria-hidden="true" />
          <h2>Draft Created ({record.company_name ?? 'Untitled Draft'})</h2>
        </div>
        <div className="row">
          <StatusBadge value={record.ai_source} />
          <span className="badge mono">
            {trace.model} · {trace.prompt_version}
          </span>
        </div>
      </div>

      {trace.ai_status === 'fallback_manual' && (
        <div className="alert alert-warn" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Model fallback triggered ({trace.fallback_reason}). A manual draft
            was saved—complete the fields below or in Records.
          </span>
        </div>
      )}

      {flags.length > 0 && (
        <ul className="stack" style={{ margin: 0, paddingLeft: 18 }}>
          {flags.map((f, i) => (
            <li key={i} className="field-error">
              <strong>[{f.severity}]</strong> {f.field}: {f.message}
            </li>
          ))}
        </ul>
      )}

      {trace.tool_calls.length > 0 && (
        <details>
          <summary className="row" style={{ cursor: 'pointer' }}>
            <Terminal size={14} aria-hidden="true" />
            <span>Model tool calls ({trace.tool_calls.length})</span>
          </summary>
          <pre className="mono" style={{ overflowX: 'auto' }}>
            {JSON.stringify(trace.tool_calls, null, 2)}
          </pre>
        </details>
      )}

      <div className="row">
        <Link to={`/records/${record.id}`} className="btn btn-primary">
          <span>Inspect & Review Draft</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
