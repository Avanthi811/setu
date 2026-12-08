const TONE_MAP = {
  critical: 'border-red-500/50 bg-red-950/70 text-red-200',
  high: 'border-amber-500/50 bg-amber-950/70 text-amber-200',
  pending_approval: 'border-amber-500/50 bg-amber-950/70 text-amber-200',
  moderate: 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200',
  en_route: 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200',
  in_transit: 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200',
  available: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200',
  approved: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200',
  delivered: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200',
  low: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200',
};

export function StatusBadge({ value }) {
  const key = String(value || '').toLowerCase();
  const classes = TONE_MAP[key] || 'border-slate-700 bg-slate-800/80 text-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}>
      {String(value || 'unknown').replace(/_/g, ' ')}
    </span>
  );
}
