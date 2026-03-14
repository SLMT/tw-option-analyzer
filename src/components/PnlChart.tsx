import { Clock, Search } from 'lucide-react'
import { useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PnlCurves } from '../lib/options-engine/types'

interface PnlChartProps {
  curves: PnlCurves
  /** Current futures price — drawn as a vertical reference line */
  currentF?: number
  /** Breakeven point(s) — each drawn as a vertical reference line */
  breakevens?: number[]
  /** Current days to expiry (used as the initial slider position) */
  daysToExpiry?: number
  /** Maximum days to expiry — when provided the days slider is shown */
  maxDaysToExpiry?: number
  /** Called when the user changes the days slider */
  onDaysChange?: (days: number) => void
}

function fmtNumber(v: number): string {
  return v.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

interface TooltipEntry {
  dataKey?: string | number
  value?: number
  color?: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: number
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const LABEL: Record<string, string> = { current: '目前', expiry: '到期' }
  return (
    <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg text-xs">
      <div className="text-slate-400 mb-1">F = {label !== undefined ? fmtNumber(label) : '—'}</div>
      {payload.map((entry, i) => (
        <div key={i} style={{ color: entry.color }}>
          {LABEL[String(entry.dataKey)] ?? entry.dataKey}:{' '}
          {entry.value !== undefined ? `${fmtNumber(entry.value)} TWD` : '—'}
        </div>
      ))}
    </div>
  )
}

export default function PnlChart({
  curves,
  currentF,
  breakevens,
  daysToExpiry,
  maxDaysToExpiry,
  onDaysChange,
}: PnlChartProps) {
  const data = curves.current.map((pt, i) => ({
    f: pt.F.toNumber(),
    current: Math.round(pt.pnl.toNumber()),
    expiry: Math.round(curves.expiry[i].pnl.toNumber()),
  }))

  const fValues = data.map(d => d.f)
  const dataFMin = fValues.length > 0 ? Math.floor(Math.min(...fValues) / 100) * 100 : 0
  const dataFMax = fValues.length > 0 ? Math.ceil(Math.max(...fValues) / 100) * 100 : 0

  // X-axis: symmetric range around F using rangePct (0–25%, default 10%)
  const centerF = currentF ?? (dataFMin + dataFMax) / 2
  const [rangePct, setRangePct] = useState(10)

  const xMin = centerF * (1 - rangePct / 100)
  const xMax = centerF * (1 + rangePct / 100)
  const xDomain: [number, number] = [
    Math.max(dataFMin, Math.floor(xMin / 100) * 100),
    Math.min(dataFMax, Math.ceil(xMax / 100) * 100),
  ]

  const visibleData = data.filter(d => d.f >= xDomain[0] && d.f <= xDomain[1])
  const allPnl = (visibleData.length > 0 ? visibleData : data).flatMap(d => [d.current, d.expiry])
  const minPnl = allPnl.length > 0 ? Math.min(...allPnl) : 0
  const maxPnl = allPnl.length > 0 ? Math.max(...allPnl) : 0
  const yPad = Math.max(Math.abs(maxPnl - minPnl) * 0.1, 1)
  const yMin = Math.floor(minPnl - yPad)
  const yMax = Math.ceil(maxPnl + yPad)

  const initialDays = daysToExpiry ?? maxDaysToExpiry ?? 0
  const [sliderDays, setSliderDays] = useState(initialDays)
  const showDaysSlider = maxDaysToExpiry !== undefined

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg min-h-[300px] sm:min-h-[460px] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
        <h3 className="text-lg font-semibold text-white text-center sm:text-left">P&L 分析</h3>
        <div className="flex flex-wrap justify-center sm:justify-end items-center gap-3">
          {showDaysSlider && (
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span className="uppercase tracking-wide text-[10px]">Time</span>
              <span className="font-mono text-emerald-400 min-w-[2ch] text-right">{sliderDays}</span>
              <span className="text-slate-500">天</span>
              <input
                type="range"
                min={0}
                max={maxDaysToExpiry}
                step={1}
                value={sliderDays}
                onChange={e => {
                  const v = Number(e.target.value)
                  setSliderDays(v)
                  onDaysChange?.(v)
                }}
                className="w-36 sm:w-28 accent-emerald-500"
                aria-label="距到期剩餘日"
              />
            </label>
          )}
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <Search className="w-3.5 h-3.5 text-indigo-400" />
            <span className="uppercase tracking-wide text-[10px]">Scale</span>
            <span className="font-mono text-indigo-400 min-w-[3ch] text-right">{rangePct}%</span>
            <input
              type="range"
              min={1}
              max={25}
              step={1}
              value={rangePct}
              onChange={e => setRangePct(Number(e.target.value))}
              className="w-36 sm:w-28 accent-indigo-500"
              aria-label="X 軸範圍"
            />
          </label>
        </div>
      </div>

      <div className="flex-1">
        <ResponsiveContainer width="100%" height={380}>
          <ComposedChart data={visibleData.length > 0 ? visibleData : data} margin={{ top: 8, right: 24, bottom: 8, left: 16 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} stroke="#334155" />
            <XAxis
              dataKey="f"
              type="number"
              domain={xDomain}
              allowDataOverflow
              tickFormatter={fmtNumber}
              label={{ value: '台指期（點）', position: 'insideBottomRight', offset: -8, fill: '#64748b', fontSize: 11 }}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
            <YAxis
              tickFormatter={fmtNumber}
              label={{ value: 'P&L (TWD)', angle: -90, position: 'insideLeft', offset: 8, fill: '#64748b', fontSize: 11 }}
              tick={{ fontSize: 11, fill: '#64748b' }}
              width={60}
              domain={[yMin, yMax]}
            />
            <Tooltip content={<ChartTooltip />} />

            <ReferenceLine y={0} stroke="#475569" />
            {currentF !== undefined && (
              <ReferenceLine
                x={currentF}
                stroke="#3b82f6"
                strokeWidth={2}
                strokeDasharray="5 5"
                label={{ value: 'SPOT', position: 'insideTopRight', fill: '#3b82f6', fontSize: 11 }}
              />
            )}
            {breakevens?.map(be => (
              <ReferenceLine
                key={be}
                x={be}
                stroke="#fbbf24"
                strokeDasharray="3 3"
                label={{ value: `損平 ${fmtNumber(be)}`, position: 'insideTopLeft', fill: '#fbbf24', fontSize: 11 }}
              />
            ))}

            <Area
              type="monotone"
              dataKey="expiry"
              stroke="#6b7280"
              strokeWidth={1.5}
              fill="#6b7280"
              fillOpacity={0.15}
              dot={false}
              animationDuration={0}
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="#10b981"
              strokeWidth={3}
              dot={false}
              animationDuration={300}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
