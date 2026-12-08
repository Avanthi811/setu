import { useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { api } from '../services/api.js';

const SCENARIOS = [
  { id: 'flood_rise', label: 'Inject Flood Rise (+45 cm)', tone: 'bg-red-500 hover:bg-red-400 text-white' },
  { id: 'bridge_closure', label: 'Simulate Bridge Closure', tone: 'bg-amber-500 hover:bg-amber-400 text-slate-950' },
  { id: 'supplier_offline', label: 'Take Supplier Offline', tone: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950' },
  { id: 'reset', label: 'Reset Simulation', tone: 'border border-slate-700 hover:bg-slate-800 text-slate-200' },
];

export default function SimulatorPage() {
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState('');
  const [error, setError] = useState('');

  async function triggerScenario(scenario) {
    setRunning(scenario);
    setError('');
    try {
      const res = await api.post('/simulator/scenario', { scenario });
      setResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Simulation failed');
    } finally {
      setRunning('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">What-If Crisis Simulator</h1>
        <p className="text-xs text-slate-400">
          Inject disruptions and watch the autonomous swarm re-plan routes, orders, and dispatches live.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="flex flex-wrap gap-3">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={Boolean(running)}
            onClick={() => triggerScenario(s.id)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-400 ${s.tone}`}
          >
            {running === s.id ? 'Running...' : s.label}
          </button>
        ))}
      </div>

      {result && (
        <section aria-live="polite" className="rounded-xl border border-cyan-500/30 bg-[#0b1430] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-cyan-300">
            Scenario Executed: {result.scenario}
          </h2>
          <p className="text-sm text-slate-200">{result.cycleResult?.summary?.summary}</p>
          <p className="text-xs text-slate-400">
            Active Hazards: {result.cycleResult?.activeHazards} · Dispatched: {result.cycleResult?.dispatched}
          </p>
        </section>
      )}
    </div>
  );
}
