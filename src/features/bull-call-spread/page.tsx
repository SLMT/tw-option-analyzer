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
import { computeBullCallSpread } from './compute'
import {
  BULL_CALL_SPREAD_DEFAULTS,
  isBullCallSpreadFormValid,
  type BullCallSpreadFormValues,
} from './schema'

const STRATEGY_KEY = 'bull-call-spread'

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

export default function BullCallSpreadPage() {
  const { state: form, setState: setForm, saveNow } = usePersistedStrategyState<BullCallSpreadFormValues>(
    STRATEGY_KEY,
    BULL_CALL_SPREAD_DEFAULTS,
  )

  const [currentDays, setCurrentDays] = useState<number>(Number(form.daysToExpiry))

  const debouncedForm = useDebouncedValue(form, 500)
  const debouncedCurrentDays = useDebouncedValue(currentDays, 100)

  const result = useMemo(() => {
    if (!isBullCallSpreadFormValid(debouncedForm)) return null
    return computeBullCallSpread(debouncedForm, debouncedCurrentDays)
  }, [debouncedForm, debouncedCurrentDays])

  function handleField(field: keyof BullCallSpreadFormValues, raw: Decimal) {
    const next = { ...form, [field]: raw.toString() }
    setForm(next)
    if (field === 'daysToExpiry') setCurrentDays(raw.toNumber())
  }

  const errorMessage = result && !result.ok ? result.message : null
  const metrics = result?.ok ? result.metrics : null
  const curves = result?.ok ? result.curves : null
  const breakeven = metrics ? Number(metrics.breakeven) : undefined

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8">

      {/* ── Left Input Panel ─────────────────────────────── */}
      <div className="lg:col-span-4 bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-700 shadow-lg">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-semibold text-emerald-400">Bull Call Spread</h2>
        </div>

        {/* Sub-block: 市場資料 */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-emerald-400" />
            <span className="text-lg font-semibold text-emerald-400">市場資料</span>
          </div>
          <NumberField
            label="近月台指期（F）"
            value={new Decimal(form.F || '0')}
            onChange={v => handleField('F', v)}
            onBlur={saveNow}
            invalidText="請輸入正數"
          />
        </div>

        {/* Sub-block: 買入 Call（Long K1） */}
        <div className="bg-slate-950 p-4 rounded-lg border border-emerald-900 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-lg font-semibold text-emerald-400">買入 Call（Long K1）</span>
          </div>
          <div className="space-y-3">
            <NumberField
              label="履約價（K1）"
              value={new Decimal(form.K1 || '0')}
              onChange={v => handleField('K1', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="市場權利金（點）"
              value={new Decimal(form.premium1 || '0')}
              onChange={v => handleField('premium1', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <div>
              <div className="text-sm text-slate-500 uppercase font-bold mb-1">隱含波動率 (IV₁)</div>
              <div className="w-full bg-slate-800 border border-slate-700 rounded-md py-1.5 px-3 text-base font-mono text-emerald-400">
                {metrics?.inferredIV1 ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-block: 賣出 Call（Short K2） */}
        <div className="bg-slate-950 p-4 rounded-lg border border-rose-900 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown className="w-4 h-4 text-rose-400" />
            <span className="text-lg font-semibold text-rose-400">賣出 Call（Short K2）</span>
          </div>
          <div className="space-y-3">
            <NumberField
              label="履約價（K2）"
              value={new Decimal(form.K2 || '0')}
              onChange={v => handleField('K2', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <NumberField
              label="市場權利金（點）"
              value={new Decimal(form.premium2 || '0')}
              onChange={v => handleField('premium2', v)}
              onBlur={saveNow}
              invalidText="請輸入正數"
            />
            <div>
              <div className="text-sm text-slate-500 uppercase font-bold mb-1">隱含波動率 (IV₂)</div>
              <div className="w-full bg-slate-800 border border-slate-700 rounded-md py-1.5 px-3 text-base font-mono text-rose-400">
                {metrics?.inferredIV2 ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-block: 共用參數 */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
          <div className="space-y-3">
            <NumberField
              label="距到期日數"
              value={new Decimal(form.daysToExpiry || '0')}
              onChange={v => handleField('daysToExpiry', v)}
              onBlur={saveNow}
              invalidText="請輸入非負數"
            />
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

        {/* KPI Cards */}
        {metrics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
            <KpiBlock
              label="損益平衡點"
              value={fmtNum(metrics.breakeven)}
              unit="點"
              icon={ShieldCheck}
              semantic="amber"
            />
          </div>
        )}

        {/* PnL Chart (self-contained) */}
        {curves && (
          <PnlChart
            curves={curves}
            currentF={Number(form.F)}
            breakevens={breakeven !== undefined ? [breakeven] : undefined}
            daysToExpiry={currentDays}
            maxDaysToExpiry={Number(form.daysToExpiry)}
            onDaysChange={setCurrentDays}
          />
        )}

        {/* Greeks Panel */}
        {metrics && (
          <div className="bg-slate-800 p-4 sm:p-6 rounded-xl border border-slate-700 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-white" />
                <h3 className="text-lg font-semibold text-white">Greeks</h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-amber-950/50 border border-amber-800 rounded-md px-2.5 py-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-mono text-amber-400">IV₁ {metrics.inferredIV1}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-amber-950/50 border border-amber-800 rounded-md px-2.5 py-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-mono text-amber-400">IV₂ {metrics.inferredIV2}</span>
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
