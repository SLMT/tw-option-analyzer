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

export interface BullPutSpreadInput {
  /** 近月台指期價格 */
  F: Decimal
  /** 買入 Put 履約價（低履約價） */
  K1: Decimal
  /** 賣出 Put 履約價（高履約價，K2 > K1） */
  K2: Decimal
  /** 買入 Put 市場權利金（指數點），用於反推 sigma1 */
  premium1: Decimal
  /** 賣出 Put 市場權利金（指數點），用於反推 sigma2 */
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

export interface BullPutSpreadResult {
  metrics: ResultMetrics
  curves: PnlCurves
  /** 買入腳位（K1）的隱含波動率 */
  sigma1: Decimal
  /** 賣出腳位（K2）的隱含波動率 */
  sigma2: Decimal
}

/**
 * Bull Put Spread 策略純計算。
 *
 * 流程：
 * 1. 各腳位分別反推 IV（sigma1、sigma2）
 * 2. 固定 IV，生成 current/expiry P&L 曲線
 * 3. 計算 metrics（capital、maxProfit、maxLoss、breakeven、greeks）
 *
 * 假設：
 * - netCredit（淨收入/口）= premium2 × PV × (1−TAX) − premium1 × PV × (1+TAX) − 2×fee
 * - maxProfit = netCredit × contracts（F ≥ K2 時兩腿均 OTM）
 * - capital（所需資本）= (K2−K1) × contracts × PV − maxProfit（最大損失絕對值）
 * - maxLoss = −capital（F ≤ K1 時兩腿均 ITM）
 * - breakeven = K2 − netCredit / PV（解析解）
 * - Greeks = 各腳位加總（Long K1 − Short K2）
 */
export function calcBullPutSpread(input: BullPutSpreadInput): EngineResult<BullPutSpreadResult> {
  const { F, K1, K2, premium1, premium2, daysToExpiry } = input
  const fee = input.fee ?? DEFAULT_FEE
  const contracts = input.contracts ?? 1
  const T = new Decimal(daysToExpiry).div(365)

  // 1. 反推各腳位 IV
  const iv1Result = impliedVolBlack76({ F, K: K1, T, type: OptionType.PUT, premium: premium1 })
  if (!iv1Result.ok) return err(iv1Result.error)
  const sigma1 = iv1Result.value

  const iv2Result = impliedVolBlack76({ F, K: K2, T, type: OptionType.PUT, premium: premium2 })
  if (!iv2Result.ok) return err(iv2Result.error)
  const sigma2 = iv2Result.value

  // 2. 建立 MarketInputs 並生成 P&L 曲線（兩腿：Long K1, Short K2）
  const market: MarketInputs = {
    F,
    daysToExpiry,
    fee,
    legs: [
      { type: OptionType.PUT, side: PositionSide.LONG,  K: K1, premium: premium1, contracts },
      { type: OptionType.PUT, side: PositionSide.SHORT, K: K2, premium: premium2, contracts },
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
  const greeks1 = greeksBlack76({ F, K: K1, T, sigma: sigma1, type: OptionType.PUT })
  const greeks2 = greeksBlack76({ F, K: K2, T, sigma: sigma2, type: OptionType.PUT })

  const greeks: Greeks = {
    delta: greeks1.delta.minus(greeks2.delta),
    gamma: greeks1.gamma.minus(greeks2.gamma),
    vega:  greeks1.vega.minus(greeks2.vega),
    theta: greeks1.theta.minus(greeks2.theta),
  }

  // 每口淨收入（net credit per contract）：賣出收入 − 買入成本（含各自交易稅）− 兩腿手續費
  const netCreditPerContract = premium2
    .mul(TAIFEX_POINT_VALUE)
    .mul(new Decimal(1).minus(TAIFEX_OPTIONS_TAX_RATE))
    .minus(
      premium1
        .mul(TAIFEX_POINT_VALUE)
        .mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE)),
    )
    .minus(fee.mul(2))

  // maxProfit = 淨收入 × 口數（F ≥ K2，兩腿 OTM 到期）
  const maxProfit = netCreditPerContract.mul(contracts)

  // capital（所需資本）= 最大損失絕對值 = 價差寬度 × PV × 口數 − maxProfit
  const capital = K2
    .minus(K1)
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .minus(maxProfit)

  // 損益平衡點（解析解）：K2 − netCredit / PV
  const breakeven = K2.minus(netCreditPerContract.div(TAIFEX_POINT_VALUE))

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
