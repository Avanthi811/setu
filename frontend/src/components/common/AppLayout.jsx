import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { SetuLogo } from './SetuLogo.jsx';

const NAV_ITEMS = [
  { to: '/', key: 'nav.home', roles: null },
  { to: '/command', key: 'nav.command', roles: ['admin', 'coordinator'] },
  { to: '/needs', key: 'nav.needs', roles: ['admin', 'coordinator', 'citizen'] },
  { to: '/inventory', key: 'nav.inventory', roles: ['admin', 'coordinator', 'supplier'] },
  { to: '/orders', key: 'nav.orders', roles: ['admin', 'coordinator'] },
  { to: '/fleet', key: 'nav.fleet', roles: ['admin', 'coordinator'] },
  { to: '/simulator', key: 'nav.simulator', roles: ['admin', 'coordinator'] },
  { to: '/audit', key: 'nav.audit', roles: ['admin', 'coordinator'] },
  { to: '/equity', key: 'nav.equity', roles: ['admin', 'coordinator'] },
  { to: '/driver', key: 'nav.driver', roles: ['driver', 'admin'] },
  { to: '/supplier', key: 'nav.supplier', roles: ['supplier', 'admin'] },
];

export function AppLayout() {
  const { t, i18n } = useTranslation();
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
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 text-sm">
            <label htmlFor="lang-select" className="sr-only">
              Language
            </label>
            <select
              id="lang-select"
              aria-label="Language"
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className="rounded-md border border-slate-700 bg-[#070d1f] px-2 py-1 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>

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
                  {t('nav.signOut')}
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {t('nav.signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0b1430] py-4 text-center text-xs text-slate-400">
        Setu — {t('hero.tagline')}
      </footer>
    </div>
  );
}
