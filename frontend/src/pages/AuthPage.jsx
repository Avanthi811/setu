import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { useAuthStore } from '../store/authStore.js';

const ROLE_LANDING = {
  admin: '/command',
  coordinator: '/command',
  supplier: '/supplier',
  driver: '/driver',
  citizen: '/needs',
};

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('citizen');
  const [totpCode, setTotpCode] = useState('');
  const [needsTotp, setNeedsTotp] = useState(false);

  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (mode === 'login') {
      const res = await login({ email, password, ...(totpCode ? { totpCode } : {}) });
      if (res.ok) {
        navigate(ROLE_LANDING[res.user.role] || '/');
      } else if (res.code === 'TOTP_REQUIRED') {
        setNeedsTotp(true);
      }
    } else {
      const res = await register({ name, email, password, role });
      if (res.ok) {
        navigate(ROLE_LANDING[res.user.role] || '/');
      }
    }
  }

  return (
    <section
      aria-labelledby="auth-heading"
      className="mx-auto max-w-md rounded-xl border border-slate-800 bg-[#0b1430] p-6 shadow-lg"
    >
      <div className="flex items-center justify-between">
        <h1 id="auth-heading" className="text-xl font-bold text-white">
          {mode === 'login' ? 'Sign in to Setu' : 'Create Setu Account'}
        </h1>
        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="text-xs font-medium text-cyan-400 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400 rounded px-1"
        >
          {mode === 'login' ? 'Need an account?' : 'Have an account?'}
        </button>
      </div>

      <div className="mt-4">
        <ErrorBanner message={error} />
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
              Full Name
            </label>
            <input
              id="auth-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-role" className="block text-xs font-medium text-slate-300">
              Role
            </label>
            <select
              id="auth-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="citizen">Citizen</option>
              <option value="supplier">Supplier</option>
              <option value="driver">Driver</option>
            </select>
          </div>
        )}

        {mode === 'login' && needsTotp && (
          <div>
            <label htmlFor="auth-totp" className="block text-xs font-medium text-slate-300">
              2FA TOTP Code
            </label>
            <input
              id="auth-totp"
              inputMode="numeric"
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              placeholder="6-digit authenticator code"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Register'}
        </button>
      </form>
    </section>
  );
}
