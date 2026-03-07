import Decimal from 'decimal.js'
import { DEFAULT_FEE, TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { err, ok, type EngineResult } from '../errors'
import { greeksBlack76 } from '../greeks/black76'
import { impliedVolBlack76 } from '../pricing/impliedVol'
import { generatePnlCurves } from './common/pnlCurve'
import {
  OptionType,
  PositionSide,
  type Greeks,
  type MarketInputs,
  type PnlCurves,
  type ResultMetrics,
} from '../types'

export interface BullCallSpreadInput {
  /** 近月台指期價格 */
  F: Decimal
  /** 買入 Call 履約價（低履約價） */
  K1: Decimal
  /** 賣出 Call 履約價（高履約價，K2 > K1） */
  K2: Decimal
  /** 買入 Call 市場權利金（指數點），用於反推 sigma1 */
  premium1: Decimal
  /** 賣出 Call 市場權利金（指數點），用於反推 sigma2 */
  premium2: Decimal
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

export interface BullCallSpreadResult {
  metrics: ResultMetrics
  curves: PnlCurves
  /** 買入腳位（K1）的隱含波動率 */
  sigma1: Decimal
  /** 賣出腳位（K2）的隱含波動率 */
  sigma2: Decimal
}

/**
 * Bull Call Spread 策略純計算。
 *
 * 流程：
 * 1. 各腳位分別反推 IV（sigma1、sigma2）
 * 2. 固定 IV，生成 current/expiry P&L 曲線
 * 3. 計算 metrics（capital、maxProfit、maxLoss、breakeven、greeks）
 *
 * 假設：
 * - capital（淨成本）= premium1 × PV × (1+TAX) − premium2 × PV × (1−TAX) + 2×fee
 * - maxLoss = −capital（兩腿均到期無價值）
 * - maxProfit = (K2−K1) × contracts × PV − capital（F ≥ K2 時最大獲利）
 * - breakeven = K1 + capital / (contracts × PV)（解析解）
 * - Greeks = 各腳位加總（買入腿 − 賣出腿）
 */
export function calcBullCallSpread(input: BullCallSpreadInput): EngineResult<BullCallSpreadResult> {
  const { F, K1, K2, premium1, premium2, daysToExpiry } = input
  const fee = input.fee ?? DEFAULT_FEE
  const contracts = input.contracts ?? 1
  const T = new Decimal(daysToExpiry).div(365)

  // 1. 反推各腳位 IV
  const iv1Result = impliedVolBlack76({ F, K: K1, T, type: OptionType.CALL, premium: premium1 })
  if (!iv1Result.ok) return err(iv1Result.error)
  const sigma1 = iv1Result.value

  const iv2Result = impliedVolBlack76({ F, K: K2, T, type: OptionType.CALL, premium: premium2 })
  if (!iv2Result.ok) return err(iv2Result.error)
  const sigma2 = iv2Result.value

  // 2. 建立 MarketInputs 並生成 P&L 曲線（兩腿：Long K1, Short K2）
  const market: MarketInputs = {
    F,
    daysToExpiry,
    fee,
    legs: [
      { type: OptionType.CALL, side: PositionSide.LONG,  K: K1, premium: premium1, contracts },
      { type: OptionType.CALL, side: PositionSide.SHORT, K: K2, premium: premium2, contracts },
    ],
  }

  const range = input.range ?? {
    min: F.mul(0.8).toDecimalPlaces(0, Decimal.ROUND_FLOOR),
    max: F.mul(1.2).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    step: new Decimal(50),
  }

  const { curves } = generatePnlCurves({
    market,
    sigmas: [sigma1, sigma2],
    range,
    currentDays: input.currentDays,
  })

  // 3. 計算 metrics
  const greeks1 = greeksBlack76({ F, K: K1, T, sigma: sigma1, type: OptionType.CALL })
  const greeks2 = greeksBlack76({ F, K: K2, T, sigma: sigma2, type: OptionType.CALL })

  const greeks: Greeks = {
    delta: greeks1.delta.minus(greeks2.delta),
    gamma: greeks1.gamma.minus(greeks2.gamma),
    vega:  greeks1.vega.minus(greeks2.vega),
    theta: greeks1.theta.minus(greeks2.theta),
  }

  // 每口淨成本（net debit per contract）：買入成本 − 賣出收入（含各自交易稅）+ 兩腿手續費
  const capitalPerContract = premium1
    .mul(TAIFEX_POINT_VALUE)
    .mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE))
    .minus(
      premium2
        .mul(TAIFEX_POINT_VALUE)
        .mul(new Decimal(1).minus(TAIFEX_OPTIONS_TAX_RATE)),
    )
    .plus(fee.mul(2))

  const capital = capitalPerContract.mul(contracts)

  // maxProfit = 最大 payoff − capital（兩腿均 ITM，F ≥ K2）
  const maxProfit = K2
    .minus(K1)
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .minus(capital)

  // 損益平衡點（解析解）：F_be = K1 + capital / (contracts × PV)
  const breakeven = K1.plus(capital.div(new Decimal(contracts).mul(TAIFEX_POINT_VALUE)))

  const metrics: ResultMetrics = {
    capital,
    maxProfit,
    maxLoss: capital.neg(),
    breakevens: [breakeven],
    maxReturnRate: maxProfit.div(capital),
    greeks,
  }

  return ok({ metrics, curves, sigma1, sigma2 })
}
