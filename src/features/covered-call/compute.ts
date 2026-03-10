import Decimal from 'decimal.js'
import { fmt2, toDecimal } from '../../lib/decimal'
import { calcCoveredCall } from '../../lib/options-engine/strategies/covered-call'
import type { PnlCurves } from '../../lib/options-engine/types'
import type { CoveredCallFormValues } from './schema'

/** 格式化後的策略指標（供 UI 直接顯示） */
export interface CoveredCallMetricsView {
  /** 所需資本（TWD） */
  capital: string
  /** 最大收益（TWD，F ≥ K 時封頂） */
  maxProfit: string
  /** 最大損失（TWD，F → 0 時） */
  maxLoss: string
  /** 最大報酬率（例如 "5.12%"） */
  maxReturnRate: string
  /** 損益平衡點（指數點） */
  breakeven: string
  /** Delta */
  delta: string
  /** Gamma */
  gamma: string
  /** Vega */
  vega: string
  /** Theta（每日） */
  theta: string
  /** 賣出 Call 隱含波動率（百分比字串，例如 "20.0%"） */
  inferredIV: string
}

export interface CoveredCallComputeResult {
  ok: true
  metrics: CoveredCallMetricsView
  curves: PnlCurves
}

export interface CoveredCallComputeError {
  ok: false
  message: string
}

export type CoveredCallComputeOutput = CoveredCallComputeResult | CoveredCallComputeError

/**
 * 將表單字串值轉換為 Decimal、呼叫引擎計算，並將結果格式化為 view model。
 * 呼叫前應確保表單已通過 validateCoveredCallForm 驗證。
 */
export function computeCoveredCall(
  values: CoveredCallFormValues,
  currentDays?: number,
): CoveredCallComputeOutput {
  const F          = toDecimal(values.F)
  const costBasis  = toDecimal(values.costBasis)
  const K          = toDecimal(values.K)
  const callPremium = toDecimal(values.callPremium)
  const daysToExpiry = Number(values.daysToExpiry)
  const fee        = toDecimal(values.fee)

  const result = calcCoveredCall({
    F, costBasis, K, callPremium, daysToExpiry, fee,
    contracts: Number(values.contracts),
    currentDays,
  })

  if (!result.ok) {
    return { ok: false, message: result.error.message }
  }

  const { metrics, curves, sigma } = result.value

  const metricsView: CoveredCallMetricsView = {
    capital:       fmt2(metrics.capital),
    maxProfit:     fmt2(metrics.maxProfit ?? new Decimal(0)),
    maxLoss:       fmt2(metrics.maxLoss ?? new Decimal(0)),
    maxReturnRate: metrics.maxReturnRate
      ? metrics.maxReturnRate.mul(100).toFixed(2) + '%'
      : '—',
    breakeven:     fmt2(metrics.breakevens[0] ?? new Decimal(0)),
    delta:         fmt2(metrics.greeks.delta),
    gamma:         metrics.greeks.gamma.toSignificantDigits(4).toString(),
    vega:          fmt2(metrics.greeks.vega),
    theta:         fmt2(metrics.greeks.theta),
    inferredIV:    sigma.mul(100).toFixed(1) + '%',
  }

  return { ok: true, metrics: metricsView, curves }
}
