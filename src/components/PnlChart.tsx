import { useState } from 'react'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Slider from '@mui/material/Slider'
import Typography from '@mui/material/Typography'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PnlCurves } from '../lib/options-engine/types'

interface PnlChartProps {
  curves: PnlCurves
  /** Height of the chart in px (default: 340) */
  height?: number
  /** Current futures price — drawn as a vertical reference line */
  currentF?: number
  /** Breakeven point(s) — each drawn as a vertical reference line */
  breakevens?: number[]
  /** Current days to expiry (used as the initial slider position) */
  daysToExpiry?: number
  /** Maximum days to expiry — when provided the days slider is shown */
  maxDaysToExpiry?: number
  /** Called when the user releases the days slider */
  onDaysChange?: (days: number) => void
}

const COLOR_CURRENT = '#2196f3'
const COLOR_EXPIRY = '#ff5722'
const COLOR_CURRENT_F = '#4caf50'
const COLOR_BREAKEVEN = '#ffc107'

const LABEL: Record<string, string> = { current: '目前', expiry: '到期' }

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
  return (
    <Paper sx={{ p: 1.5 }} elevation={3}>
      <Typography variant="caption" display="block" gutterBottom>
        F = {label !== undefined ? fmtNumber(label) : '—'}
      </Typography>
      {payload.map((entry, i) => (
        <Box key={i} sx={{ color: entry.color }}>
          <Typography variant="caption">
            {LABEL[String(entry.dataKey)] ?? entry.dataKey}:{' '}
            {entry.value !== undefined ? `${fmtNumber(entry.value)} TWD` : '—'}
          </Typography>
        </Box>
      ))}
    </Paper>
  )
}

export default function PnlChart({
  curves,
  height = 340,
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
  const dataFMin = fValues.length > 0 ? Math.min(...fValues) : 0
  const dataFMax = fValues.length > 0 ? Math.max(...fValues) : 0
  const hasXRange = dataFMax > dataFMin

  // X-axis range slider: local position + committed domain.
  // Declared before Y-axis computation so the visible domain can constrain the Y scale.
  const [sliderXRange, setSliderXRange] = useState<[number, number]>([dataFMin, dataFMax])
  const [xDomain, setXDomain] = useState<[number, number]>([dataFMin, dataFMax])

  // Clip the Y-axis so strategies with unlimited upside (e.g. Long Call) don't
  // compress the breakeven area into an unreadable sliver at the bottom.
  // Cap the top at 3× the absolute max loss; keep the actual top if it's smaller.
  // Only consider data points within the current X domain so zooming in adjusts the Y scale.
  const visibleData = data.filter(d => d.f >= xDomain[0] && d.f <= xDomain[1])
  const allPnl = (visibleData.length > 0 ? visibleData : data).flatMap(d => [d.current, d.expiry])
  const minPnl = Math.min(...allPnl)
  const maxPnl = Math.max(...allPnl)
  const yMin = Math.floor(minPnl * 1.1)
  const yMax = Math.ceil(Math.min(maxPnl, Math.abs(minPnl) * 3))

  // Days slider: local position updated on every onChange, parent notified on release
  const initialDays = daysToExpiry ?? maxDaysToExpiry ?? 0
  const [sliderDays, setSliderDays] = useState(initialDays)

  const showDaysSlider = maxDaysToExpiry !== undefined
  const xStep = Math.max(1, Math.round((dataFMax - dataFMin) / 100))

  return (
    <Box>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={visibleData.length > 0 ? visibleData : data} margin={{ top: 8, right: 24, bottom: 8, left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />
          <XAxis
            dataKey="f"
            type="number"
            domain={xDomain}
            allowDataOverflow={true}
            tickFormatter={fmtNumber}
            label={{ value: '台指期（點）', position: 'insideBottomRight', offset: -8 }}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            tickFormatter={fmtNumber}
            label={{ value: 'P&L (TWD)', angle: -90, position: 'insideLeft', offset: 8 }}
            tick={{ fontSize: 12 }}
            width={72}
            domain={[yMin, yMax]}
          />
          <Tooltip content={<ChartTooltip />} />
          <Legend formatter={(value: string) => LABEL[value] ?? value} />
          {/* zero line */}
          <ReferenceLine y={0} stroke="#9e9e9e" strokeDasharray="4 4" />
          {/* current futures price */}
          {currentF !== undefined && (
            <ReferenceLine
              x={currentF}
              stroke={COLOR_CURRENT_F}
              strokeDasharray="4 4"
              label={{ value: '現價', position: 'insideTopRight', fill: COLOR_CURRENT_F, fontSize: 11 }}
            />
          )}
          {/* breakeven points */}
          {breakevens?.map(be => (
            <ReferenceLine
              key={be}
              x={be}
              stroke={COLOR_BREAKEVEN}
              strokeDasharray="4 4"
              label={{ value: `損平 ${fmtNumber(be)}`, position: 'insideTopLeft', fill: COLOR_BREAKEVEN, fontSize: 11 }}
            />
          ))}
          <Line
            type="monotone"
            dataKey="current"
            stroke={COLOR_CURRENT}
            dot={false}
            strokeWidth={2}
          />
          <Line
            type="monotone"
            dataKey="expiry"
            stroke={COLOR_EXPIRY}
            dot={false}
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>

      <Box sx={{ px: 3, pt: 2 }}>
        {showDaysSlider && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              距到期剩餘日：<strong>{sliderDays}</strong> 天
            </Typography>
            <Slider
              value={sliderDays}
              min={0}
              max={maxDaysToExpiry}
              step={1}
              size="small"
              onChange={(_, v) => { setSliderDays(v as number); onDaysChange?.(v as number) }}
              aria-label="距到期剩餘日"
            />
          </Box>
        )}
        {hasXRange && (
          <Box>
            <Typography variant="caption" color="text.secondary">
              X 軸範圍：<strong>{fmtNumber(sliderXRange[0])}</strong>
              {' – '}
              <strong>{fmtNumber(sliderXRange[1])}</strong>
            </Typography>
            <Slider
              value={sliderXRange}
              min={dataFMin}
              max={dataFMax}
              step={xStep}
              size="small"
              onChange={(_, v) => { setSliderXRange(v as [number, number]); setXDomain(v as [number, number]) }}
              getAriaLabel={(i) => (i === 0 ? 'X 軸最小值' : 'X 軸最大值')}
            />
          </Box>
        )}
      </Box>
    </Box>
  )
}
