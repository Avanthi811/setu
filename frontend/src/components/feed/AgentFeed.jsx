import { StatusBadge } from '../common/StatusBadge.jsx';

export function AgentFeed({ logs = [] }) {
  return (
    <section
      aria-labelledby="agent-feed-heading"
      className="flex h-[420px] flex-col rounded-xl border border-slate-800 bg-[#0b1430]"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h2 id="agent-feed-heading" className="text-sm font-semibold text-white">
          Live Agent Negotiation Feed
        </h2>
        <span className="text-xs text-cyan-400">{logs.length} events</span>
      </div>

      <div aria-live="polite" className="flex-1 space-y-2.5 overflow-y-auto p-4">
        {logs.length === 0 ? (
          <p className="text-sm text-slate-400">No agent activity recorded yet.</p>
        ) : (
          logs.map((entry) => (
            <article
              key={entry._id || `${entry.agent}-${entry.timestamp}`}
              className="rounded-lg border border-slate-800/90 bg-[#070d1f] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-300">{entry.agent}</span>
                <StatusBadge value={entry.action} />
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-200">{entry.reasoning}</p>
              <time className="mt-1 block text-[11px] text-slate-400">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </time>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
