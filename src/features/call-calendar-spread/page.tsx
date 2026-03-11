import {
  Activity,
  AlertCircle,
  Clock,
  Coins,
  Globe,
  Hash,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Decimal from 'decimal.js'
import { useMemo, useState } from 'react'
import KpiBlock from '../../components/KpiBlock'
import NumberField from '../../components/NumberField'
import PnlChart from '../../components/PnlChart'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePersistedStrategyState } from '../../hooks/usePersistedStrategyState'
import { computeCallCalendarSpread } from './compute'
import {
  CALL_CALENDAR_SPREAD_DEFAULTS,
  isCallCalendarSpreadFormValid,
  type CallCalendarSpreadFormValues,
} from './schema'

const STRATEGY_KEY = 'call-calendar-spread'

function fmtNum(s: string): string {
  const n = parseFloat(s)
  if (isNaN(n)) return s
  return n.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

interface GreekCardProps {
  icon: LucideIcon
  label: string
  value: string
  description: string
}

function GreekCard({ icon, label, value, description }: GreekCardProps) {
  const Icon = icon
  const num = parseFloat(value)
  const isPositive = !isNaN(num) && num > 0
  const isNegative = !isNaN(num) && num < 0
  const colorClass = isPositive ? 'text-emerald-400' : isNegative ? 'text-rose-400' : 'text-white'
  const displayValue = isPositive ? `+${value}` : value

  return (
    <div className="bg-slate-900/60 p-4 rounded-lg shadow-inner">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon className="w-4 h-4 text-slate-500" />
        <span className="text-base font-black text-slate-500 uppercase tracking-widest">{label}</span>
      </div>
      <div className={`text-xl font-mono font-black mb-1 ${colorClass}`}>{displayValue}</div>
      <div className="text-sm text-slate-500 font-medium">{description}</div>
    </div>
  )
}

export default function CallCalendarSpreadPage() {
  const { state: form, setState: setForm, saveNow } = usePersistedStrategyState<CallCalendarSpreadFormValues>(
    STRATEGY_KEY,
    CALL_CALENDAR_SPREAD_DEFAULTS,
  )

  const [currentDays, setCurrentDays] = useState<number>(Number(form.nearDaysToExpiry))

  const debouncedForm = useDebouncedValue(form, 500)
  const debouncedCurrentDays = useDebouncedValue(currentDays, 100)

  const result = useMemo(() => {
    if (!isCallCalendarSpreadFormValid(debouncedForm)) return null
    return computeCallCalendarSpread(debouncedForm, debouncedCurrentDays)
  }, [debouncedForm, debouncedCurrentDays])

  function handleField(field: keyof CallCalendarSpreadFormValues, raw: Decimal) {
    const next = { ...form, [field]: raw.toString() }
    setForm(next)
    if (field === 'nearDaysToExpiry') setCurrentDays(raw.toNumber())
  }

  const errorMessage = result && !result.ok ? result.message : null
  const metrics = result?.ok ? result.metrics : null
  const curves = result?.ok ? result.curves : null

  const breakeven1 = metrics?.breakeven1 !== '—' ? Number(metrics?.breakeven1) : undefined
  const breakeven2 = metrics?.breakeven2 !== '—' ? Number(metrics?.breakeven2) : undefined
  const breakevensForChart = [breakeven1, breakeven2].filter((v): v is number => v !== undefined)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

      {/* ── Left Input Panel ─────────────────────────────── */}
      <div className="lg:col-span-4 bg-slate-900 p-6 rounded-xl border border-slate-700 shadow-lg">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-semibold text-emerald-400">Call Calendar Spread</h2>
        </div>

        {/* Sub-block: 近月賣出 Call（Short Near-Month Call） */}
        <div className="bg-slate-950 p-4 rounded-lg border border-rose-900 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown className="w-4 h-4 text-rose-400" />
            <span className="text-lg font-semibold text-rose-400">近月賣出 Call（Short）</span>
          </div>
          <div className="space-y-3">
            <NumberField
              label="近月台指期（F_near）"
              value={new Decimal(form.F_near || '0')}
              onChange={v => handleField('F_near', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="履約價（K_near）"
              value={new Decimal(form.K_near || '0')}
              onChange={v => handleField('K_near', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="市場權利金（點）"
              value={new Decimal(form.nearPremium || '0')}
              onChange={v => handleField('nearPremium', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="距到期日數（近月）"
              value={new Decimal(form.nearDaysToExpiry || '0')}
              onChange={v => handleField('nearDaysToExpiry', v)}
              onBlur={saveNow}
              invalidText="請輸入非負數"
            />
            <div>
              <div className="text-sm text-slate-500 uppercase font-bold mb-1">隱含波動率 IV_near</div>
              <div className="w-full bg-slate-800 border border-slate-700 rounded-md py-1.5 px-3 text-base font-mono text-rose-400">
                {metrics?.inferredIVNear ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-block: 遠月買入 Call（Long Far-Month Call） */}
        <div className="bg-slate-950 p-4 rounded-lg border border-emerald-900 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-lg font-semibold text-emerald-400">遠月買入 Call（Long）</span>
          </div>
          <div className="space-y-3">
            <NumberField
              label="遠月台指期（F_far）"
              value={new Decimal(form.F_far || '0')}
              onChange={v => handleField('F_far', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="履約價（K_far）"
              value={new Decimal(form.K_far || '0')}
              onChange={v => handleField('K_far', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="市場權利金（點）"
              value={new Decimal(form.farPremium || '0')}
              onChange={v => handleField('farPremium', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="距到期日數（遠月）"
              value={new Decimal(form.farDaysToExpiry || '0')}
              onChange={v => handleField('farDaysToExpiry', v)}
              onBlur={saveNow}
              invalidText="請輸入非負數"
            />
            <div>
              <div className="text-sm text-slate-500 uppercase font-bold mb-1">隱含波動率 IV_far</div>
              <div className="w-full bg-slate-800 border border-slate-700 rounded-md py-1.5 px-3 text-base font-mono text-emerald-400">
                {metrics?.inferredIVFar ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-block: 共用參數 */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-slate-400" />
            <span className="text-lg font-semibold text-slate-400">共用參數</span>
          </div>
          <div className="space-y-3">
            <NumberField
              label="單向手續費（TWD/口）"
              value={new Decimal(form.fee || '0')}
              onChange={v => handleField('fee', v)}
              onBlur={saveNow}
              invalidText="請輸入非負數"
            />
            <NumberField
              label="口數"
              value={new Decimal(form.contracts || '1')}
              onChange={v => handleField('contracts', v)}
              onBlur={saveNow}
              invalidText="請輸入正整數"
            />
          </div>
        </div>
      </div>

      {/* ── Right Column ─────────────────────────────────── */}
      <div className="lg:col-span-8 space-y-6">

        {/* Error Alert */}
        {errorMessage && (
          <div className="flex items-start gap-3 bg-rose-950/50 border border-rose-700 text-rose-400 p-4 rounded-xl">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="text-sm">{errorMessage}</span>
          </div>
        )}

        {/* KPI Cards — row 1: capital / maxLoss / maxProfit */}
        {metrics && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiBlock
                label="所需資本"
                value={fmtNum(metrics.capital)}
                unit="TWD"
                icon={Coins}
                semantic="blue"
              />
              <KpiBlock
                label="最大損失"
                value={fmtNum(metrics.maxLoss)}
                unit="TWD"
                icon={AlertCircle}
                semantic="rose"
              />
              <KpiBlock
                label="最大收益"
                value={fmtNum(metrics.maxProfit)}
                unit={`TWD・報酬率 ${metrics.maxReturnRate}`}
                icon={TrendingUp}
                semantic="emerald"
              />
            </div>

            {/* KPI Cards — row 2: breakevens */}
            <div className="grid grid-cols-2 gap-4">
              <KpiBlock
                label="損益平衡點 1"
                value={metrics.breakeven1 !== '—' ? fmtNum(metrics.breakeven1) : '—'}
                unit="點（下）"
                icon={ShieldCheck}
                semantic="amber"
              />
              <KpiBlock
                label="損益平衡點 2"
                value={metrics.breakeven2 !== '—' ? fmtNum(metrics.breakeven2) : '—'}
                unit="點（上）"
                icon={ShieldCheck}
                semantic="amber"
              />
            </div>
          </>
        )}

        {/* PnL Chart — slider controls near-month remaining days */}
        {curves && (
          <PnlChart
            curves={curves}
            currentF={Number(form.F_near)}
            breakevens={breakevensForChart.length > 0 ? breakevensForChart : undefined}
            daysToExpiry={currentDays}
            maxDaysToExpiry={Number(form.nearDaysToExpiry)}
            onDaysChange={setCurrentDays}
          />
        )}

        {/* Greeks Panel */}
        {metrics && (
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-white" />
                <h3 className="text-lg font-semibold text-white">Greeks</h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-rose-950/50 border border-rose-800 rounded-md px-2.5 py-1">
                  <Zap className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-xs font-mono text-rose-400">IV_near {metrics.inferredIVNear}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-emerald-950/50 border border-emerald-800 rounded-md px-2.5 py-1">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs font-mono text-emerald-400">IV_far {metrics.inferredIVFar}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <GreekCard
                icon={TrendingUp}
                label="Delta (Δ)"
                value={metrics.delta}
                description="標的價格每變動1點，組合價值變動量"
              />
              <GreekCard
                icon={Hash}
                label="Gamma (Γ)"
                value={metrics.gamma}
                description="Delta 相對標的價格的變化速率"
              />
              <GreekCard
                icon={Wind}
                label="Vega (ν)"
                value={metrics.vega}
                description="隱含波動率每變動1%，組合價值變動量"
              />
              <GreekCard
                icon={Clock}
                label="Theta (Θ)"
                value={metrics.theta}
                description="每日時間價值耗損（TWD/口）"
              />
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
