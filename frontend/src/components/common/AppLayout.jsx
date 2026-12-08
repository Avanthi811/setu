import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { SetuLogo } from './SetuLogo.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Home / SOS', roles: null },
  { to: '/command', label: 'Command Center', roles: ['admin', 'coordinator'] },
  { to: '/needs', label: 'Needs & Triage', roles: ['admin', 'coordinator', 'citizen'] },
  { to: '/inventory', label: 'Inventory', roles: ['admin', 'coordinator', 'supplier'] },
  { to: '/orders', label: 'Orders', roles: ['admin', 'coordinator'] },
  { to: '/fleet', label: 'Fleet', roles: ['admin', 'coordinator'] },
  { to: '/simulator', label: 'Simulator', roles: ['admin', 'coordinator'] },
  { to: '/audit', label: 'Audit Log', roles: ['admin', 'coordinator'] },
  { to: '/equity', label: 'Equity', roles: ['admin', 'coordinator'] },
  { to: '/driver', label: 'Driver PWA', roles: ['driver', 'admin'] },
  { to: '/supplier', label: 'Supplier Portal', roles: ['supplier', 'admin'] },
];

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const visibleLinks = NAV_ITEMS.filter((item) => {
    if (!item.roles) return true;
    return user && item.roles.includes(user.role);
  });

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070d1f] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950 focus:outline-none"
      >
        Skip to content
      </a>

      <header className="border-b border-slate-800/80 bg-[#0b1430]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <SetuLogo className="h-7 w-7" />
            <span className="text-xl font-bold tracking-tight text-white">Setu</span>
          </Link>

          <nav aria-label="Primary" className="flex flex-wrap items-center gap-1.5">
            {visibleLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span className="text-slate-300">
                  {user.name} <span className="text-xs text-cyan-400">({user.role})</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0b1430] py-4 text-center text-xs text-slate-400">
        Setu — Bridging supply and need, autonomously.
      </footer>
    </div>
  );
}
