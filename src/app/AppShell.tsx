import { Github, Info, Menu, TrendingUp, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { STRATEGIES } from '../config/strategies'

export default function AppShell() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4">

          {/* Top bar — always visible */}
          <div className="flex items-center gap-2 py-2 lg:py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-base lg:text-xl font-bold text-white">台灣選擇權分析器</h1>
            </div>

            {/* Desktop nav */}
            <nav className="hidden lg:flex lg:flex-wrap bg-slate-800 p-1 gap-0.5 rounded-lg border border-slate-700">
              {STRATEGIES.map(s => {
                const isActive = pathname === s.path
                return (
                  <Link
                    key={s.path}
                    to={s.path}
                    className={[
                      'px-3 py-1.5 text-sm font-medium rounded-md whitespace-nowrap transition-colors',
                      isActive
                        ? 'bg-slate-700 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white',
                    ].join(' ')}
                  >
                    {s.label}
                  </Link>
                )
              })}
            </nav>

            <div className="ml-auto flex items-center gap-1">
              <Link
                to="/about"
                className={[
                  'flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors',
                  pathname === '/about'
                    ? 'text-emerald-400'
                    : 'text-slate-400 hover:text-white',
                ].join(' ')}
                aria-label="關於"
              >
                <Info className="w-4 h-4" />
                <span className="hidden lg:inline">關於</span>
              </Link>
              <a
                href="https://github.com/SLMT/tw-option-analyzer"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-slate-400 hover:text-white transition-colors"
              >
                <Github className="w-4 h-4" />
                <span className="hidden lg:inline">GitHub</span>
              </a>

              {/* Mobile hamburger */}
              <button
                className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white transition-colors"
                onClick={() => setMenuOpen(o => !o)}
                aria-label="選單"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile nav dropdown */}
          {menuOpen && (
            <nav className="lg:hidden flex flex-col bg-slate-800 p-1 gap-0.5 rounded-lg border border-slate-700 w-fit mx-auto mb-2">
              {STRATEGIES.map(s => {
                const isActive = pathname === s.path
                return (
                  <Link
                    key={s.path}
                    to={s.path}
                    onClick={() => setMenuOpen(false)}
                    className={[
                      'px-6 py-2.5 text-sm font-medium rounded-md transition-colors text-center',
                      isActive
                        ? 'bg-slate-700 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white',
                    ].join(' ')}
                  >
                    {s.label}
                  </Link>
                )
              })}
            </nav>
          )}

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 w-full">
        <Outlet />
      </main>
    </div>
  )
}
