import { useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('');
  const [coldChain, setColdChain] = useState(false);
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ limit: '50' });
    if (category) params.set('category', category);
    if (coldChain) params.set('coldChain', 'true');
    if (expiringSoon) params.set('expiringSoon', 'true');

    api
      .get(`/inventory?${params.toString()}`)
      .then((res) => {
        if (active) {
          setItems(res.data.data || []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Failed to load inventory');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, coldChain, expiringSoon]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Supply Digital Twin &amp; Inventory</h1>
        <p className="text-xs text-slate-400">
          Monitor regional depot stock, cold-chain temperatures, and expiry alerts.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-[#0b1430] p-4 text-sm">
        <div>
          <label htmlFor="inv-category" className="mr-2 text-xs text-slate-300">
            Category
          </label>
          <select
            id="inv-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-1.5 text-xs text-white"
          >
            <option value="">All categories</option>
            <option value="water">Water</option>
            <option value="food">Food</option>
            <option value="medicine">Medicine</option>
            <option value="shelter">Shelter</option>
            <option value="power">Power</option>
            <option value="rescue">Rescue</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={coldChain}
            onChange={(e) => setColdChain(e.target.checked)}
            className="h-4 w-4 accent-cyan-400"
          />
          Cold-chain only
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={expiringSoon}
            onChange={(e) => setExpiringSoon(e.target.checked)}
            className="h-4 w-4 accent-cyan-400"
          />
          Expiring within 72h
        </label>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingState label="Loading digital twin inventory..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1430]">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 bg-[#070d1f] text-slate-400">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Cold-Chain</th>
                <th className="px-4 py-3">Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {items.map((item) => {
                const tempBreach =
                  item.coldChain && item.maxTempC !== null && item.currentTempC > item.maxTempC;
                return (
                  <tr key={item._id}>
                    <td className="px-4 py-3 font-medium text-white">{item.name}</td>
                    <td className="px-4 py-3">{item.supplierId?.name || 'Depot'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={item.category} />
                    </td>
                    <td className="px-4 py-3">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-3">
                      {item.coldChain ? (
                        <span className={tempBreach ? 'font-semibold text-red-400' : 'text-cyan-300'}>
                          {item.currentTempC}°C {tempBreach ? '(BREACH)' : '(OK)'}
                        </span>
                      ) : (
                        <span className="text-slate-500">Ambient</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
