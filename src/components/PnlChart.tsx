import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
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

export default function PnlChart({ curves, height = 340, currentF, breakevens }: PnlChartProps) {
  const data = curves.current.map((pt, i) => ({
    f: pt.F.toNumber(),
    current: Math.round(pt.pnl.toNumber()),
    expiry: Math.round(curves.expiry[i].pnl.toNumber()),
  }))

  // Clip the Y-axis so strategies with unlimited upside (e.g. Long Call) don't
  // compress the breakeven area into an unreadable sliver at the bottom.
  // Cap the top at 3× the absolute max loss; keep the actual top if it's smaller.
  const allPnl = data.flatMap(d => [d.current, d.expiry])
  const minPnl = Math.min(...allPnl)
  const maxPnl = Math.max(...allPnl)
  const yMin = Math.floor(minPnl * 1.1)
  const yMax = Math.ceil(Math.min(maxPnl, Math.abs(minPnl) * 3))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 24, bottom: 8, left: 16 }}>
        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />
        <XAxis
          dataKey="f"
          type="number"
          domain={['dataMin', 'dataMax']}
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
  )
}
