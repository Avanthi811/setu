import { useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function FleetPage() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/vehicles?limit=50')
      .then((res) => setVehicles(res.data.data || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load fleet'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fleet Telemetry</h1>
        <p className="text-xs text-slate-400">
          Real-time status of trucks, rescue boats, and medical drones.
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Loading fleet telemetry..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <article key={v._id} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">{v.code}</h2>
                <StatusBadge value={v.status} />
              </div>
              <p className="text-xs text-slate-300">
                Type: <span className="uppercase text-cyan-300">{v.type}</span> · Capacity: {v.capacityKg} kg
              </p>
              <p className="text-xs text-slate-400">
                Speed: {v.speedKmh} km/h · Coords:{' '}
                {v.currentLocation?.coordinates?.map((n) => n.toFixed(3)).join(', ')}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
