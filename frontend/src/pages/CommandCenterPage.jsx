import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { AgentFeed } from '../components/feed/AgentFeed.jsx';
import { CommandMap } from '../components/map/CommandMap.jsx';
import { api } from '../services/api.js';
import { getSocket } from '../services/socket.js';
import { useSwarmStore } from '../store/swarmStore.js';

export default function CommandCenterPage() {
  const {
    zones,
    hazards,
    vehicles,
    suppliers,
    deliveries,
    needs,
    orders,
    agentLogs,
    summary,
    loading,
    error,
    fetchCommandData,
    triggerSwarmCycle,
    pushAgentLog,
    updateSummary,
  } = useSwarmStore();

  const { t } = useTranslation();
  const [prepositions, setPrepositions] = useState([]);

  useEffect(() => {
    fetchCommandData();
    api
      .get('/analytics/preposition')
      .then((res) => setPrepositions(res.data.data?.suggestions || []))
      .catch(() => {});

    const socket = getSocket();
    const onLog = (entry) => pushAgentLog(entry);
    const onSummary = (nextSummary) => updateSummary(nextSummary);
    const onRefresh = () => fetchCommandData();

    socket.on('agent:log', onLog);
    socket.on('swarm:summary', onSummary);
    socket.on('hazard:updated', onRefresh);
    socket.on('vehicle:moved', onRefresh);

    return () => {
      socket.off('agent:log', onLog);
      socket.off('swarm:summary', onSummary);
      socket.off('hazard:updated', onRefresh);
      socket.off('vehicle:moved', onRefresh);
    };
  }, [fetchCommandData, pushAgentLog, updateSummary]);

  if (loading && zones.length === 0) {
    return <LoadingState label="Loading Command Center telemetry..." />;
  }

  const enRouteCount = vehicles.filter((v) => v.status === 'en_route').length;
  const pendingApprovals = orders.filter((o) => o.status === 'pending_approval').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('command.title')}</h1>
          <p className="text-xs text-slate-400">
            Real-time multi-agent swarm coordination across Hyderabad &amp; Telangana
          </p>
        </div>
        <button
          type="button"
          onClick={triggerSwarmCycle}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          {t('command.runCycle')}
        </button>
      </div>

      <ErrorBanner message={error} />

      {summary?.summary && (
        <section
          aria-label="AI Situation Summary"
          className="rounded-xl border border-cyan-500/30 bg-[#0b1430] p-4 text-sm text-slate-200"
        >
          <div className="flex items-center justify-between text-xs text-cyan-400">
            <span className="font-semibold uppercase tracking-wider">
              Orchestrator Situation Summary ({summary.provider || 'fallback'})
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed">{summary.summary}</p>
        </section>
      )}

      <section aria-label="Key Performance Indicators" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0b1430] p-4">
          <p className="text-xs text-slate-400">Active Hazards</p>
          <p className="mt-1 text-2xl font-bold text-red-400">{hazards.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0b1430] p-4">
          <p className="text-xs text-slate-400">Vehicles En Route</p>
          <p className="mt-1 text-2xl font-bold text-cyan-300">
            {enRouteCount} / {vehicles.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0b1430] p-4">
          <p className="text-xs text-slate-400">Need Requests</p>
          <p className="mt-1 text-2xl font-bold text-white">{needs.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0b1430] p-4">
          <p className="text-xs text-slate-400">Pending Approvals</p>
          <p className="mt-1 text-2xl font-bold text-amber-400">{pendingApprovals}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CommandMap
            zones={zones}
            hazards={hazards}
            vehicles={vehicles}
            suppliers={suppliers}
            deliveries={deliveries}
          />
        </div>
        <div>
          <AgentFeed logs={agentLogs} />
        </div>
      </div>

      {prepositions.length > 0 && (
        <section aria-labelledby="preposition-heading" className="rounded-xl border border-amber-500/30 bg-[#0b1430] p-4 space-y-2">
          <h2 id="preposition-heading" className="text-sm font-semibold text-amber-300">
            {t('command.prepositionTitle')}
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-200">
            {prepositions.map((p) => (
              <li key={p.zoneId}>
                <strong className="text-white">{p.zoneName} ({p.riskLevel}):</strong> {p.recommendedAction}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
