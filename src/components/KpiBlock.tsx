import type { LucideIcon } from 'lucide-react'

const SEMANTIC_COLORS = {
  blue: 'text-blue-400',
  rose: 'text-rose-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
} as const

interface KpiBlockProps {
  label: string
  value: string
  unit?: string
  icon: LucideIcon
  semantic: 'blue' | 'rose' | 'emerald' | 'amber'
}

export default function KpiBlock({ label, value, unit, icon, semantic }: KpiBlockProps) {
  const colorClass = SEMANTIC_COLORS[semantic]
  const Icon = icon

  return (
    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
        <span className={`text-xs sm:text-sm font-bold uppercase tracking-widest ${colorClass}`}>
          {label}
        </span>
      </div>
      <div className="text-lg sm:text-xl font-bold text-white font-mono">{value}</div>
      {unit && (
        <div className="text-sm font-medium text-slate-500 mt-0.5">{unit}</div>
      )}
    </div>
  )
}
