import { TrendingUp } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="max-w-xl mx-auto py-16 px-4">
      <div className="bg-slate-900 rounded-xl border border-slate-700 shadow-lg p-8 flex flex-col gap-6">

        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">台灣選擇權分析器</h2>
            <span className="text-sm font-mono text-emerald-400">v{APP_VERSION}</span>
          </div>
        </div>

        <p className="text-slate-300 leading-relaxed">
          純前端的台灣加權指數選擇權策略分析工具。所有計算皆在瀏覽器本地執行，無需後端、無需登入。
          輸入市場參數後，即可即時查看損益圖表、所需資本、最大獲利／損失、損益平衡點與希臘字母。
        </p>

        <div className="border-t border-slate-700 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-slate-500 mb-1">定價模型</div>
            <div className="text-slate-200 font-mono">Black-76</div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">標的</div>
            <div className="text-slate-200">近月台指期貨</div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">支援策略</div>
            <div className="text-slate-200">6 種</div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">點值</div>
            <div className="text-slate-200 font-mono">50 TWD／點</div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">作者</div>
            <div className="text-slate-200 font-mono">小山貓 (SLMT)</div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">輔助 LLM 開發工具</div>
            <div className="text-slate-200 font-mono">Claude</div>
          </div>
        </div>

      </div>
    </div>
  )
}
