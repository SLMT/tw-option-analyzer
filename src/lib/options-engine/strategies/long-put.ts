import Decimal from 'decimal.js'
import { DEFAULT_FEE, TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { err, ok, type EngineResult } from '../errors'
import { greeksBlack76 } from '../greeks/black76'
import { impliedVolBlack76 } from '../pricing/impliedVol'
import { generatePnlCurves } from './common/pnlCurve'
import {
  OptionType,
  PositionSide,
  type MarketInputs,
  type PnlCurves,
  type ResultMetrics,
} from '../types'

export interface LongPutInput {
  /** 近月台指期價格 */
  F: Decimal
  /** 履約價 */
  K: Decimal
  /** 市場權利金（指數點），用於反推 IV */
  premium: Decimal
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

export interface LongPutResult {
  metrics: ResultMetrics
  curves: PnlCurves
  sigma: Decimal
}

/**
 * Long Put 策略純計算。
 *
 * 流程：
 * 1. 以市場權利金反推 IV（失敗時回傳 EngineError）
 * 2. 固定 IV，生成 current/expiry P&L 曲線
 * 3. 計算 metrics（capital、maxProfit、maxLoss、breakeven、greeks）
 *
 * 假設：
 * - Long Put 最大損失 = 入場成本（capital）
 * - Long Put 最大收益有上限：當 F → 0 時 payoff = K × contracts × POINT_VALUE
 *   maxProfit = K × contracts × POINT_VALUE − capital
 * - 入場成本 = premium × contracts × POINT_VALUE × (1 + TAX_RATE) + fee × contracts
 * - 損益平衡點（到期）= K − premium × (1 + TAX_RATE) − fee / POINT_VALUE
 */
export function calcLongPut(input: LongPutInput): EngineResult<LongPutResult> {
  const { F, K, premium, daysToExpiry } = input
  const fee = input.fee ?? DEFAULT_FEE
  const contracts = input.contracts ?? 1
  const T = new Decimal(daysToExpiry).div(365)

  // 1. 反推 IV
  const ivResult = impliedVolBlack76({ F, K, T, type: OptionType.PUT, premium })
  if (!ivResult.ok) return err(ivResult.error)
  const sigma = ivResult.value

  // 2. 建立 MarketInputs 並生成 P&L 曲線
  const market: MarketInputs = {
    F,
    daysToExpiry,
    fee,
    legs: [{
      type: OptionType.PUT,
      side: PositionSide.LONG,
      K,
      premium,
      contracts,
    }],
  }

  const range = input.range ?? {
    min: F.mul(0.8).toDecimalPlaces(0, Decimal.ROUND_FLOOR),
    max: F.mul(1.2).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    step: new Decimal(50),
  }

  const { curves } = generatePnlCurves({
    market,
    sigmas: [sigma],
    range,
    currentDays: input.currentDays,
  })

  // 3. 計算 metrics
  const greeks = greeksBlack76({ F, K, T, sigma, type: OptionType.PUT })

  // 入場成本：含交易稅（單向）與手續費
  const capital = premium
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE))
    .plus(fee.mul(contracts))

  // 最大收益：F → 0 時 payoff = K × contracts × POINT_VALUE
  const maxProfit = K
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .minus(capital)

  // 損益平衡點（解析解）：到期時 (K − F_be) × contracts × PV = capital
  // 化簡後與 contracts 無關
  const breakeven = K
    .minus(premium.mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE)))
    .minus(fee.div(TAIFEX_POINT_VALUE))

  const metrics: ResultMetrics = {
    capital,
    maxProfit,
    maxLoss: capital.neg(),
    breakevens: [breakeven],
    maxReturnRate: maxProfit.div(capital),
    greeks,
  }

  return ok({ metrics, curves, sigma })
}
