import { useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function NeedsTriagePage() {
  const [needs, setNeeds] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/needs?limit=50'), api.get('/zones?limit=50')])
      .then(([needsRes, zonesRes]) => {
        setNeeds(needsRes.data.data || []);
        setZones(zonesRes.data.data || []);
      })
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load triage queue'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Needs Heatmap &amp; Priority Triage Queue</h1>
        <p className="text-xs text-slate-400">
          Sorted by vulnerability, medical urgency, isolation, and waiting time.
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Loading needs & zone heatmap..." />
      ) : (
        <>
          <section aria-labelledby="heatmap-heading" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <h2 id="heatmap-heading" className="sr-only">
              Zone Risk Heatmap
            </h2>
            {zones.map((z) => {
              const zoneNeeds = needs.filter((n) => n.zoneId?._id === z._id || n.zoneId === z._id);
              return (
                <div key={z._id} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{z.name}</span>
                    <StatusBadge value={z.riskLevel} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Flood: {z.floodDepthCm} cm · Active requests: {zoneNeeds.length}
                  </p>
                </div>
              );
            })}
          </section>

          <section aria-labelledby="queue-heading" className="space-y-3">
            <h2 id="queue-heading" className="text-base font-semibold text-white">
              Triaged Requests
            </h2>
            {needs.map((need) => (
              <article
                key={need._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b1430] p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {need.requesterName || need.contactPhone || 'Anonymous SOS'}
                    </span>
                    <StatusBadge value={need.status} />
                  </div>
                  <p className="text-xs text-slate-300">
                    People: {need.peopleCount} · Items:{' '}
                    {need.items?.map((i) => `${i.quantity} ${i.name}`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Priority Score</p>
                  <p className="text-xl font-bold text-cyan-300">{need.priorityScore}/100</p>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
