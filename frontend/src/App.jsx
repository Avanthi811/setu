import { SetuLogo } from './components/common/SetuLogo.jsx';

function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#070d1f] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950 focus:outline-none"
      >
        Skip to content
      </a>

      <header className="border-b border-slate-800/80 bg-[#0b1430]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <SetuLogo className="h-7 w-7" />
            <span className="text-xl font-bold tracking-tight text-white">Setu</span>
          </div>
          <nav aria-label="Primary">
            <ul className="flex items-center gap-6 text-sm text-slate-300">
              <li>
                <a
                  href="#main-content"
                  className="hover:text-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 py-0.5"
                >
                  Command Center
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16"
      >
        <section aria-labelledby="app-title" className="max-w-2xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Autonomous Emergency Response &amp; Logistics Swarm
          </p>
          <h1 id="app-title" className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Setu
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Bridging supply and need, autonomously.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0b1430] py-4 text-center text-xs text-slate-400">
        Setu — Bridging supply and need, autonomously.
      </footer>
    </div>
  );
}

export default App;
