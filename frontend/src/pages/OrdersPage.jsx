import { useCallback, useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders?limit=50');
      setOrders(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .get('/orders?limit=50')
      .then((res) => setOrders(res.data.data || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  async function handleDecision(orderId, action) {
    setError('');
    try {
      await api.post(`/orders/${orderId}/${action}`, action === 'reject' ? { reason: 'Coordinator rejected' } : {});
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || `Failed to ${action} order`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Orders &amp; Human-in-the-Loop Approvals</h1>
        <p className="text-xs text-slate-400">
          Orders exceeding the INR threshold require explicit coordinator approval before dispatch.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingState label="Loading procurement orders..." />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b1430] p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {order.supplierId?.name || 'Regional Supplier'}
                  </span>
                  <StatusBadge value={order.status} />
                </div>
                <p className="text-xs text-slate-300">
                  Zone: {order.zoneId?.name || 'General'} · Total: INR {order.totalCostInr?.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400">
                  {order.items?.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                </p>
              </div>

              {order.status === 'pending_approval' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(order._id, 'approve')}
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(order._id, 'reject')}
                    className="rounded-lg border border-red-500/50 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950/60 focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
