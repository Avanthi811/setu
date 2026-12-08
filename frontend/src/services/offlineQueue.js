const QUEUE_KEY = 'setu_driver_pod_queue';

export function getQueuedPods() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueuePod(item) {
  const current = getQueuedPods();
  const next = [...current, { ...item, queuedAt: new Date().toISOString() }];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}

export function clearPodQueue() {
  localStorage.removeItem(QUEUE_KEY);
}
