import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';

type BadgeTone = 'ok' | 'warn' | 'err' | 'neutral';

const TONE_MAP: Record<string, { tone: BadgeTone; label: string }> = {
  approved: { tone: 'ok', label: 'Approved' },
  verified: { tone: 'ok', label: 'Verified' },
  live: { tone: 'ok', label: 'Live Model' },
  pending_review: { tone: 'warn', label: 'Pending Review' },
  unverified: { tone: 'warn', label: 'Unverified' },
  fixture: { tone: 'warn', label: 'Simulated Fixture' },
  draft: { tone: 'neutral', label: 'Draft' },
  manual: { tone: 'neutral', label: 'Manual' },
  rejected: { tone: 'err', label: 'Rejected' },
};

export function StatusBadge({ value }: { value: string }) {
  const cfg = TONE_MAP[value] ?? { tone: 'neutral', label: value };
  const cls = cfg.tone === 'neutral' ? 'badge' : `badge badge-${cfg.tone}`;
  const Icon =
    cfg.tone === 'ok'
      ? CheckCircle2
      : cfg.tone === 'warn'
        ? AlertTriangle
        : cfg.tone === 'err'
          ? XCircle
          : Clock;

  return (
    <span className={cls}>
      <Icon size={13} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
