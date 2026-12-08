import { useCallback, useEffect, useState } from 'react';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { api } from '../services/api.js';
import { clearPodQueue, enqueuePod, getQueuedPods } from '../services/offlineQueue.js';

export default function DriverPwaPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [queued, setQueued] = useState(() => getQueuedPods());
  const [recipientName, setRecipientName] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDeliveries = useCallback(async () => {
    try {
      const res = await api.get('/deliveries?limit=20');
      const list = res.data.data || [];
      setDeliveries(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load assigned deliveries');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const syncOfflineQueue = useCallback(async () => {
    const items = getQueuedPods();
    if (!items.length || !navigator.onLine) return;
    try {
      for (const item of items) {
        await api.post(`/deliveries/${item.deliveryId}/pod`, {
          recipientName: item.recipientName,
          qrCode: item.qrCode,
          deliveredAt: item.queuedAt,
          syncedFromOffline: true,
        });
      }
      clearPodQueue();
      setQueued([]);
      setStatusMsg(`Synced ${items.length} offline Proof of Delivery record(s).`);
      await loadDeliveries();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Offline sync failed');
    }
  }, [loadDeliveries]);

  useEffect(() => {
    api
      .get('/deliveries?limit=20')
      .then((res) => {
        const list = res.data.data || [];
        setDeliveries(list);
        if (list.length > 0) {
          setSelectedId((prev) => prev || list[0]._id);
        }
      })
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load assigned deliveries'))
      .finally(() => setLoading(false));

    window.addEventListener('online', syncOfflineQueue);
    return () => window.removeEventListener('online', syncOfflineQueue);
  }, [syncOfflineQueue]);

  async function handlePodSubmit(e) {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    setStatusMsg('');

    if (!navigator.onLine) {
      const next = enqueuePod({ deliveryId: selectedId, recipientName, qrCode });
      setQueued(next);
      setStatusMsg('Offline: Proof of Delivery queued and will sync automatically when online.');
      setRecipientName('');
      setQrCode('');
      return;
    }

    try {
      await api.post(`/deliveries/${selectedId}/pod`, {
        recipientName,
        qrCode,
        syncedFromOffline: false,
      });
      setStatusMsg('Proof of Delivery submitted.');
      setRecipientName('');
      setQrCode('');
      await loadDeliveries();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to submit PoD');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Driver PWA &amp; Offline Sync</h1>
          <p className="text-xs text-slate-400">
            Assigned routes, offline Proof of Delivery queue, and automatic online sync.
          </p>
        </div>
        {queued.length > 0 && (
          <button
            type="button"
            onClick={syncOfflineQueue}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Sync {queued.length} Queued PoD
          </button>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />
      {statusMsg && (
        <div role="status" aria-live="polite" className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 p-3 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading assigned deliveries..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-white">Assigned Deliveries</h2>
            {deliveries.map((d) => (
              <article key={d._id} className="rounded-xl border border-slate-800 bg-[#0b1430] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Vehicle: {d.vehicleId?.code || 'Unassigned'}
                  </span>
                  <StatusBadge value={d.status} />
                </div>
                <p className="text-xs text-slate-300">
                  ETA: {d.etaMinutes} min · Route Risk: {d.routeRiskScore}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedId(d._id)}
                  className="mt-1 text-xs text-cyan-400 hover:underline"
                >
                  Select for PoD
                </button>
              </article>
            ))}
          </div>

          <form onSubmit={handlePodSubmit} className="rounded-xl border border-slate-800 bg-[#0b1430] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">Submit Proof of Delivery</h2>
            <div>
              <label htmlFor="pod-delivery" className="block text-xs text-slate-300">
                Delivery ID
              </label>
              <input
                id="pod-delivery"
                required
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="pod-recipient" className="block text-xs text-slate-300">
                Recipient Name
              </label>
              <input
                id="pod-recipient"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="pod-qr" className="block text-xs text-slate-300">
                QR / Verification Code
              </label>
              <input
                id="pod-qr"
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                placeholder="SETU-POD-..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Complete Delivery
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
