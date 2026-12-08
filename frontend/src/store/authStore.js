import { create } from 'zustand';
import { api, setAccessToken } from '../services/api.js';

export const useAuthStore = create((set) => ({
  user: null,
  loading: false,
  initialized: false,
  error: null,

  async fetchMe() {
    set({ loading: true });
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data.user, loading: false, initialized: true, error: null });
    } catch {
      set({ user: null, loading: false, initialized: true });
    }
  },

  async login(credentials) {
    set({ loading: true, error: null });
    try {
      const res = await api.post('/auth/login', credentials);
      setAccessToken(res.data.accessToken);
      set({ user: res.data.user, loading: false, initialized: true, error: null });
      return { ok: true, user: res.data.user };
    } catch (err) {
      const code = err.response?.data?.error?.code;
      const message = err.response?.data?.error?.message || 'Login failed';
      set({ loading: false, error: message });
      return { ok: false, code, message };
    }
  },

  async register(payload) {
    set({ loading: true, error: null });
    try {
      const res = await api.post('/auth/register', payload);
      setAccessToken(res.data.accessToken);
      set({ user: res.data.user, loading: false, initialized: true, error: null });
      return { ok: true, user: res.data.user };
    } catch (err) {
      const message = err.response?.data?.error?.message || 'Registration failed';
      set({ loading: false, error: message });
      return { ok: false, message };
    }
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken('');
      set({ user: null, error: null });
    }
  },
}));
