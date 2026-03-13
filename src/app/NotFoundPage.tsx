import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
      <AlertTriangle className="w-16 h-16 text-amber-400" />
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">404 — 找不到頁面</h2>
        <p className="text-slate-400">您請求的頁面不存在。</p>
      </div>
      <Link
        to="/long-call"
        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors"
      >
        回到首頁
      </Link>
    </div>
  )
}
