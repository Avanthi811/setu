export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#0b1430] p-6 text-sm text-slate-300">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
