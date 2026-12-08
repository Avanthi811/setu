import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function EquityPage() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/analytics/equity')
      .then((res) => setZones(res.data.data?.zones || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load equity metrics'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Equity &amp; Aid Fairness Dashboard</h1>
        <p className="text-xs text-slate-400">
          Compare need coverage percentage and relief allocation across all operational zones.
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Loading zone equity analytics..." />
      ) : (
        <>
          <div className="h-72 w-full rounded-xl border border-slate-800 bg-[#0b1430] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zones}>
                <XAxis dataKey="code" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#070d1f', borderColor: '#334155', color: '#f8fafc' }}
                />
                <Bar dataKey="coveragePct" name="Coverage %" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zones.map((z) => (
              <article key={z.zoneId} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">{z.name}</h2>
                  <StatusBadge value={z.riskLevel} />
                </div>
                <p className="text-xs text-slate-300">
                  Coverage: <strong className="text-cyan-300">{z.coveragePct}%</strong> · Orders: {z.ordersCount}
                </p>
                <p className="text-xs text-slate-400">
                  Population: {z.population?.toLocaleString()} · People needing aid: {z.peopleNeeding}
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
