import Decimal from 'decimal.js'
import { fmt2, toDecimal } from '../../lib/decimal'
import { calcBullCallSpread } from '../../lib/options-engine/strategies/bull-call-spread'
import type { PnlCurves } from '../../lib/options-engine/types'
import type { BullCallSpreadFormValues } from './schema'

/** 格式化後的策略指標（供 UI 直接顯示） */
export interface BullCallSpreadMetricsView {
  /** 所需資本（TWD） */
  capital: string
  /** 最大收益（TWD） */
  maxProfit: string
  /** 最大損失（TWD，負值） */
  maxLoss: string
  /** 最大報酬率（例如 "12.34%"） */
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
  /** 買入腳位（K1）隱含波動率（百分比字串，例如 "20.0%"） */
  inferredIV1: string
  /** 賣出腳位（K2）隱含波動率（百分比字串，例如 "19.5%"） */
  inferredIV2: string
}

export interface BullCallSpreadComputeResult {
  ok: true
  metrics: BullCallSpreadMetricsView
  curves: PnlCurves
}

export interface BullCallSpreadComputeError {
  ok: false
  message: string
}

export type BullCallSpreadComputeOutput = BullCallSpreadComputeResult | BullCallSpreadComputeError

/**
 * 將表單字串值轉換為 Decimal、呼叫引擎計算，並將結果格式化為 view model。
 * 呼叫前應確保表單已通過 validateBullCallSpreadForm 驗證。
 */
export function computeBullCallSpread(
  values: BullCallSpreadFormValues,
  currentDays?: number,
): BullCallSpreadComputeOutput {
  const F = toDecimal(values.F)
  const K1 = toDecimal(values.K1)
  const K2 = toDecimal(values.K2)
  const premium1 = toDecimal(values.premium1)
  const premium2 = toDecimal(values.premium2)
  const daysToExpiry = Number(values.daysToExpiry)
  const fee = toDecimal(values.fee)

  const result = calcBullCallSpread({ F, K1, K2, premium1, premium2, daysToExpiry, fee, contracts: Number(values.contracts), currentDays })

  if (!result.ok) {
    return { ok: false, message: result.error.message }
  }

  const { metrics, curves, sigma1, sigma2 } = result.value

  const metricsView: BullCallSpreadMetricsView = {
    capital: fmt2(metrics.capital),
    maxProfit: fmt2(metrics.maxProfit ?? new Decimal(0)),
    maxLoss: fmt2(metrics.maxLoss ?? new Decimal(0)),
    maxReturnRate: metrics.maxReturnRate
      ? metrics.maxReturnRate.mul(100).toFixed(2) + '%'
      : '—',
    breakeven: fmt2(metrics.breakevens[0] ?? new Decimal(0)),
    delta: fmt2(metrics.greeks.delta),
    gamma: metrics.greeks.gamma.toSignificantDigits(4).toString(),
    vega: fmt2(metrics.greeks.vega),
    theta: fmt2(metrics.greeks.theta),
    inferredIV1: sigma1.mul(100).toFixed(1) + '%',
    inferredIV2: sigma2.mul(100).toFixed(1) + '%',
  }

  return { ok: true, metrics: metricsView, curves }
}
