export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-4 rounded-lg border border-red-500/40 bg-red-950/60 px-4 py-3 text-sm text-red-200"
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded px-2 py-1 text-xs font-medium text-red-200 hover:bg-red-900/60 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
