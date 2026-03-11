import Decimal from 'decimal.js'
import { fmt2, toDecimal } from '../../lib/decimal'
import { calcCallCalendarSpread } from '../../lib/options-engine/strategies/call-calendar-spread'
import type { PnlCurves } from '../../lib/options-engine/types'
import type { CallCalendarSpreadFormValues } from './schema'

/** 格式化後的策略指標（供 UI 直接顯示） */
export interface CallCalendarSpreadMetricsView {
  /** 所需資本（淨成本，TWD） */
  capital: string
  /** 最大收益（TWD，近月到期時標的接近履約價） */
  maxProfit: string
  /** 最大損失（TWD，等於 −capital） */
  maxLoss: string
  /** 最大報酬率（例如 "95.63%"） */
  maxReturnRate: string
  /** 損益平衡點 1（指數點，較低，近月到期曲線下交叉） */
  breakeven1: string
  /** 損益平衡點 2（指數點，較高，近月到期曲線上交叉） */
  breakeven2: string
  /** Delta */
  delta: string
  /** Gamma */
  gamma: string
  /** Vega */
  vega: string
  /** Theta（每日） */
  theta: string
  /** 近月賣出 Call 隱含波動率（百分比字串，例如 "20.0%"） */
  inferredIVNear: string
  /** 遠月買入 Call 隱含波動率（百分比字串，例如 "22.0%"） */
  inferredIVFar: string
}

export interface CallCalendarSpreadComputeResult {
  ok: true
  metrics: CallCalendarSpreadMetricsView
  curves: PnlCurves
}

export interface CallCalendarSpreadComputeError {
  ok: false
  message: string
}

export type CallCalendarSpreadComputeOutput =
  | CallCalendarSpreadComputeResult
  | CallCalendarSpreadComputeError

/**
 * 將表單字串值轉換為 Decimal、呼叫引擎計算，並將結果格式化為 view model。
 * 呼叫前應確保表單已通過 validateCallCalendarSpreadForm 驗證。
 *
 * @param currentDays 近月剩餘天數（用於 current 曲線；省略則使用 nearDaysToExpiry）
 */
export function computeCallCalendarSpread(
  values: CallCalendarSpreadFormValues,
  currentDays?: number,
): CallCalendarSpreadComputeOutput {
  const fNear         = toDecimal(values.F_near)
  const fFar          = toDecimal(values.F_far)
  const kNear         = toDecimal(values.K_near)
  const kFar          = toDecimal(values.K_far)
  const nearPremium   = toDecimal(values.nearPremium)
  const farPremium    = toDecimal(values.farPremium)
  const nearDaysToExpiry = Number(values.nearDaysToExpiry)
  const farDaysToExpiry  = Number(values.farDaysToExpiry)
  const fee           = toDecimal(values.fee)
  const contracts     = Number(values.contracts)

  const result = calcCallCalendarSpread({
    F_near: fNear, F_far: fFar,
    K_near: kNear, K_far: kFar,
    nearPremium, farPremium,
    nearDaysToExpiry, farDaysToExpiry,
    fee, contracts, currentDays,
  })

  if (!result.ok) {
    return { ok: false, message: result.error.message }
  }

  const { metrics, curves, sigmaNear, sigmaFar } = result.value
  const breakevens = metrics.breakevens

  const metricsView: CallCalendarSpreadMetricsView = {
    capital:        fmt2(metrics.capital),
    maxProfit:      fmt2(metrics.maxProfit ?? new Decimal(0)),
    maxLoss:        fmt2(metrics.maxLoss ?? new Decimal(0)),
    maxReturnRate:  metrics.maxReturnRate
      ? metrics.maxReturnRate.mul(100).toFixed(2) + '%'
      : '—',
    breakeven1:     breakevens[0] ? fmt2(breakevens[0]) : '—',
    breakeven2:     breakevens[1] ? fmt2(breakevens[1]) : '—',
    delta:          fmt2(metrics.greeks.delta),
    gamma:          metrics.greeks.gamma.toSignificantDigits(4).toString(),
    vega:           fmt2(metrics.greeks.vega),
    theta:          fmt2(metrics.greeks.theta),
    inferredIVNear: sigmaNear.mul(100).toFixed(1) + '%',
    inferredIVFar:  sigmaFar.mul(100).toFixed(1) + '%',
  }

  return { ok: true, metrics: metricsView, curves }
}
