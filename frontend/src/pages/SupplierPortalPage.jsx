import { useCallback, useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function SupplierPortalPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSuppliers = useCallback(async () => {
    try {
      const res = await api.get('/suppliers?limit=50');
      setSuppliers(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .get('/suppliers?limit=50')
      .then((res) => setSuppliers(res.data.data || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load suppliers'))
      .finally(() => setLoading(false));
  }, []);

  async function toggleStatus(supplier) {
    try {
      await api.patch(`/suppliers/${supplier._id}`, { isOnline: !supplier.isOnline });
      await loadSuppliers();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to update supplier');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Supplier Portal</h1>
        <p className="text-xs text-slate-400">Manage regional depot availability and relief stock categories.</p>
      </div>
      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Loading supplier depots..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s) => (
            <article key={s._id} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">{s.name}</h2>
                <StatusBadge value={s.isOnline ? 'available' : 'critical'} />
              </div>
              <p className="text-xs text-slate-400">{s.address}</p>
              <button
                type="button"
                onClick={() => toggleStatus(s)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Mark {s.isOnline ? 'Offline' : 'Online'}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
