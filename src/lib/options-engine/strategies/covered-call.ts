import Decimal from 'decimal.js'
import { DEFAULT_FEE, TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { err, ok, type EngineResult } from '../errors'
import { greeksBlack76 } from '../greeks/black76'
import { priceBlack76 } from '../pricing/black76'
import { impliedVolBlack76 } from '../pricing/impliedVol'
import {
  OptionType,
  type Greeks,
  type PnlCurves,
  type PnlPoint,
  type ResultMetrics,
} from '../types'

export interface CoveredCallInput {
  /** 近月台指期現價 */
  F: Decimal
  /** 持有台指期的買入成本（持倉均價，指數點） */
  costBasis: Decimal
  /** 賣出 Call 履約價 */
  K: Decimal
  /** 賣出 Call 市場權利金（指數點），用於反推 sigma */
  callPremium: Decimal
  /** 距到期的日曆天數 */
  daysToExpiry: number
  /** 單向手續費（每口，TWD）。省略時使用 DEFAULT_FEE */
  fee?: Decimal
  /** 口數（預設 1） */
  contracts?: number
  /** X 軸掃描範圍（省略則使用 F ± 20%，step=50） */
  range?: { min: Decimal; max: Decimal; step: Decimal }
  /** 「目前」曲線的剩餘日數（省略則使用 daysToExpiry） */
  currentDays?: number
}

export interface CoveredCallResult {
  metrics: ResultMetrics
  curves: PnlCurves
  /** 賣出 Call 的隱含波動率 */
  sigma: Decimal
}

/**
 * Covered Call 策略純計算。
 *
 * 流程：
 * 1. 反推 Short Call IV（sigma）
 * 2. 固定 IV，生成 current/expiry P&L 曲線（期貨 + Short Call 合計）
 * 3. 計算 metrics（capital、maxProfit、maxLoss、breakeven、greeks）
 *
 * 假設：
 * - 持有 1 口台指期多頭（Long Futures）+ 賣出 1 口 Call（Short Call）
 * - 期貨：P&L = (F_spot − costBasis) × contracts × PV − fee × contracts
 *   （期貨不計選擇權交易稅；只扣一次入場手續費）
 * - Short Call：P&L = (callPremium − callTheoretical) × contracts × PV
 *               − callPremium × contracts × PV × TAX − fee × contracts
 * - maxProfit = (K − costBasis) × contracts × PV
 *               + callPremium × contracts × PV × (1−TAX) − 2 × fee × contracts
 *   （F ≥ K 時 Call 被 assign，上漲空間封頂）
 * - maxLoss = −capital（F → 0 時期貨全損）
 * - capital = costBasis × contracts × PV
 *             − callPremium × contracts × PV × (1−TAX) + 2 × fee × contracts
 * - breakeven = costBasis − callPremium × (1−TAX) + 2 × fee / PV（解析解）
 * - Greeks = 期貨（delta=1, others=0）+ Short Call（各項取負）
 */
export function calcCoveredCall(input: CoveredCallInput): EngineResult<CoveredCallResult> {
  const { F, costBasis, K, callPremium, daysToExpiry } = input
  const fee = input.fee ?? DEFAULT_FEE
  const contracts = input.contracts ?? 1
  const T = new Decimal(daysToExpiry).div(365)

  // 1. 反推 Short Call IV
  const ivResult = impliedVolBlack76({ F, K, T, type: OptionType.CALL, premium: callPremium })
  if (!ivResult.ok) return err(ivResult.error)
  const sigma = ivResult.value

  // 2. 生成 P&L 曲線
  const range = input.range ?? {
    min: F.mul(0.8).toDecimalPlaces(0, Decimal.ROUND_FLOOR),
    max: F.mul(1.2).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    step: new Decimal(50),
  }
  const currentDays = input.currentDays ?? daysToExpiry

  // 計算單一 spotF 與剩餘天數下的策略 P&L（TWD）
  function calcPnlAt(spotF: Decimal, days: number): Decimal {
    const Td = new Decimal(days).div(365)
    const callPrice = priceBlack76({ F: spotF, K, T: Td, sigma, type: OptionType.CALL })

    // Long Futures P&L（無選擇權交易稅）
    const futuresPnl = spotF
      .minus(costBasis)
      .mul(contracts)
      .mul(TAIFEX_POINT_VALUE)
      .minus(fee.mul(contracts))

    // Short Call P&L（含交易稅於入場成本）
    const callEntryTax = callPremium
      .mul(contracts)
      .mul(TAIFEX_POINT_VALUE)
      .mul(TAIFEX_OPTIONS_TAX_RATE)
    const shortCallPnl = callPremium
      .minus(callPrice)
      .mul(contracts)
      .mul(TAIFEX_POINT_VALUE)
      .minus(callEntryTax)
      .minus(fee.mul(contracts))

    return futuresPnl.plus(shortCallPnl)
  }

  const current: PnlPoint[] = []
  const expiry: PnlPoint[] = []
  let spotF = range.min
  while (spotF.lte(range.max)) {
    current.push({ F: spotF, pnl: calcPnlAt(spotF, currentDays) })
    expiry.push({ F: spotF, pnl: calcPnlAt(spotF, 0) })
    spotF = spotF.plus(range.step)
  }
  const curves: PnlCurves = { current, expiry }

  // 3. 計算 metrics
  const callGreeks = greeksBlack76({ F, K, T, sigma, type: OptionType.CALL })

  // Long Futures: delta=1, gamma=vega=theta=0（r=0，無時間價值）
  // Short Call: 各 Greek 取負
  const greeks: Greeks = {
    delta: new Decimal(1).minus(callGreeks.delta),
    gamma: callGreeks.gamma.neg(),
    vega:  callGreeks.vega.neg(),
    theta: callGreeks.theta.neg(),
  }

  // 淨 Call 收入每點（入場收取 callPremium，扣稅）
  const netCallPremiumPerPoint = callPremium.mul(new Decimal(1).minus(TAIFEX_OPTIONS_TAX_RATE))

  // maxProfit（F ≥ K，call 被 assign，期貨上漲封頂於 K）
  const maxProfit = K
    .minus(costBasis)
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .plus(netCallPremiumPerPoint.mul(contracts).mul(TAIFEX_POINT_VALUE))
    .minus(fee.mul(2).mul(contracts))

  // capital（淨投入資本）= 期貨成本 − 淨 Call 收入 + 手續費
  const capital = costBasis
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .minus(netCallPremiumPerPoint.mul(contracts).mul(TAIFEX_POINT_VALUE))
    .plus(fee.mul(2).mul(contracts))

  // maxLoss = −capital（F → 0 時期貨全損）
  const maxLoss = capital.neg()

  // breakeven（解析解）= costBasis − callPremium×(1−TAX) + 2×fee/PV
  const breakeven = costBasis
    .minus(netCallPremiumPerPoint)
    .plus(fee.mul(2).div(TAIFEX_POINT_VALUE))

  const metrics: ResultMetrics = {
    capital,
    maxProfit,
    maxLoss,
    breakevens: [breakeven],
    maxReturnRate: maxProfit.div(capital),
    greeks,
  }

  return ok({ metrics, curves, sigma })
}
