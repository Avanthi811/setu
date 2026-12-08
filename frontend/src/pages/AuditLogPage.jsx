import { useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/agents/logs?limit=50')
      .then((res) => setLogs(res.data.data || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  async function handleVerifyChain() {
    setVerifying(true);
    setError('');
    try {
      const res = await api.get('/agents/verify-chain');
      setVerification(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Chain verification failed');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Tamper-Evident Audit Log</h1>
          <p className="text-xs text-slate-400">
            Every autonomous agent decision is SHA-256 hash-chained to its predecessor.
          </p>
        </div>
        <button
          type="button"
          onClick={handleVerifyChain}
          disabled={verifying}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          {verifying ? 'Verifying...' : 'Verify chain integrity'}
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {verification && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border p-4 text-sm ${
            verification.valid
              ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
              : 'border-red-500/40 bg-red-950/60 text-red-200'
          }`}
        >
          {verification.valid
            ? `Chain integrity verified: ${verification.totalEntries} log entries intact.`
            : `Chain integrity FAILED (${verification.reason}) at entry ${verification.brokenAtId}.`}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading hash-chained audit logs..." />
      ) : (
        <div className="space-y-2.5">
          {logs.map((entry) => (
            <article key={entry._id} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-300">{entry.agent}</span>
                <StatusBadge value={entry.action} />
              </div>
              <p className="mt-1.5 text-slate-200">{entry.reasoning}</p>
              <p className="mt-1.5 font-mono text-[11px] text-slate-400 break-all">
                hash: {entry.hash} | prev: {entry.prevHash}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
