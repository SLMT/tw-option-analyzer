import { Github, Info, TrendingUp } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { STRATEGIES } from '../config/strategies'

export default function AppShell() {
  const { pathname } = useLocation()

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-white">台灣選擇權分析器</h1>
            </div>

            <nav className="flex bg-slate-800 p-1 rounded-lg border border-slate-700 overflow-x-auto">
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
                <span className="hidden sm:inline">關於</span>
              </Link>
              <a
                href="https://github.com/SLMT/tw-option-analyzer"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-slate-400 hover:text-white transition-colors"
              >
                <Github className="w-4 h-4" />
                <span className="hidden sm:inline">GitHub</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 w-full">
        <Outlet />
      </main>
    </div>
  )
}
