import { create } from 'zustand';
import { api } from '../services/api.js';

export const useSwarmStore = create((set) => ({
  zones: [],
  hazards: [],
  vehicles: [],
  suppliers: [],
  deliveries: [],
  needs: [],
  orders: [],
  agentLogs: [],
  summary: null,
  loading: false,
  error: null,

  async fetchCommandData() {
    set({ loading: true, error: null });
    try {
      const [zones, hazards, vehicles, suppliers, deliveries, needs, orders, logs, summary] =
        await Promise.all([
          api.get('/zones?limit=50'),
          api.get('/hazards?active=true&limit=50'),
          api.get('/vehicles?limit=50'),
          api.get('/suppliers?limit=50'),
          api.get('/deliveries?limit=50'),
          api.get('/needs?limit=50'),
          api.get('/orders?limit=50'),
          api.get('/agents/logs?limit=30'),
          api.get('/agents/summary'),
        ]);

      set({
        zones: zones.data.data || [],
        hazards: hazards.data.data || [],
        vehicles: vehicles.data.data || [],
        suppliers: suppliers.data.data || [],
        deliveries: deliveries.data.data || [],
        needs: needs.data.data || [],
        orders: orders.data.data || [],
        agentLogs: logs.data.data || [],
        summary: summary.data.data || null,
        loading: false,
      });
    } catch (err) {
      set({
        loading: false,
        error: err.response?.data?.error?.message || 'Failed to load command center data',
      });
    }
  },

  async triggerSwarmCycle() {
    try {
      await api.post('/agents/run-cycle');
      await useSwarmStore.getState().fetchCommandData();
    } catch (err) {
      set({ error: err.response?.data?.error?.message || 'Failed to run swarm cycle' });
    }
  },

  pushAgentLog(entry) {
    set((state) => ({
      agentLogs: [entry, ...state.agentLogs].slice(0, 50),
    }));
  },

  updateSummary(summary) {
    set({ summary });
  },
}));
