import Decimal from 'decimal.js'
import { DEFAULT_FEE, TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { err, ok, type EngineResult } from '../errors'
import { greeksBlack76 } from '../greeks/black76'
import { priceBlack76 } from '../pricing/black76'
import { impliedVolBlack76 } from '../pricing/impliedVol'
import { OptionType, type Greeks, type PnlCurves, type PnlPoint, type ResultMetrics } from '../types'

export interface CallCalendarSpreadInput {
  /** 近月台指期現價（用於近月選擇權定價） */
  F_near: Decimal
  /** 遠月台指期現價（用於遠月選擇權定價） */
  F_far: Decimal
  /** 近月賣出 Call 履約價 */
  K_near: Decimal
  /** 遠月買入 Call 履約價 */
  K_far: Decimal
  /** 近月賣出 Call 市場權利金（指數點），用於反推 sigma_near */
  nearPremium: Decimal
  /** 遠月買入 Call 市場權利金（指數點），用於反推 sigma_far */
  farPremium: Decimal
  /** 近月 Call 距到期的日曆天數 */
  nearDaysToExpiry: number
  /** 遠月 Call 距到期的日曆天數（須大於 nearDaysToExpiry） */
  farDaysToExpiry: number
  /** 單向手續費（每口，TWD）。省略時使用 DEFAULT_FEE */
  fee?: Decimal
  /** 口數（預設 1） */
  contracts?: number
  /** X 軸掃描範圍（省略則使用 F_near ± 20%，step=50） */
  range?: { min: Decimal; max: Decimal; step: Decimal }
  /**
   * 「目前」曲線使用的近月剩餘日數。
   * 省略則使用 nearDaysToExpiry（入場時刻）。
   * 傳入不同值可支援 slider 調整剩餘日數。
   */
  currentDays?: number
}

export interface CallCalendarSpreadResult {
  metrics: ResultMetrics
  curves: PnlCurves
  /** 近月賣出 Call 的隱含波動率 */
  sigmaNear: Decimal
  /** 遠月買入 Call 的隱含波動率 */
  sigmaFar: Decimal
}

/**
 * Call Calendar Spread 策略純計算。
 *
 * 策略：賣出近月 Call（short near-month call）+ 買入遠月 Call（long far-month call）。
 * 預期近月快速時間衰減讓近月 Call 到期無價值或低價值，同時持有遠月 Call。
 *
 * 流程：
 * 1. 各腳位分別反推 IV（sigmaNear、sigmaFar）
 * 2. 固定 IV，生成 current/expiry P&L 曲線
 *    - expiry 曲線：近月到期時刻（nearDays=0，farDays=farDaysToExpiry−nearDaysToExpiry）
 *    - current 曲線：入場或 currentDays 指定時刻
 * 3. 計算 metrics
 *
 * 假設：
 * - capital（淨成本）= [farPremium×(1+TAX) − nearPremium×(1−TAX)] × PV × contracts + 2×fee×contracts
 * - maxLoss = −capital（近月到期時標的大幅偏離履約價，兩腿時間價值均縮水）
 * - maxProfit = 從 expiry 曲線的最大值取得（標的在近月到期時接近履約價，遠月時間價值最大）
 * - breakevens = 從 expiry 曲線線性插值取得（可能有兩個）
 * - Greeks = 遠月腿（Long，正向）+ 近月腿（Short，反向）加總
 * - 定價時以 spotF 同時代入近月與遠月期貨價格（線性近似）
 * - 近月到期後遠月 Call 剩餘天數 = farDaysToExpiry − nearDaysToExpiry
 */
export function calcCallCalendarSpread(
  input: CallCalendarSpreadInput,
): EngineResult<CallCalendarSpreadResult> {
  const { nearPremium, farPremium, nearDaysToExpiry, farDaysToExpiry } = input
  const fNear = input.F_near
  const fFar  = input.F_far
  const kNear = input.K_near
  const kFar  = input.K_far
  const fee = input.fee ?? DEFAULT_FEE
  const contracts = input.contracts ?? 1
  const spreadDays = farDaysToExpiry - nearDaysToExpiry // far always has this many extra days

  const tNear = new Decimal(nearDaysToExpiry).div(365)
  const tFar  = new Decimal(farDaysToExpiry).div(365)

  // 1. 反推各腳位 IV
  const ivNearResult = impliedVolBlack76({
    F: fNear,
    K: kNear,
    T: tNear,
    type: OptionType.CALL,
    premium: nearPremium,
  })
  if (!ivNearResult.ok) return err(ivNearResult.error)
  const sigmaNear = ivNearResult.value

  const ivFarResult = impliedVolBlack76({
    F: fFar,
    K: kFar,
    T: tFar,
    type: OptionType.CALL,
    premium: farPremium,
  })
  if (!ivFarResult.ok) return err(ivFarResult.error)
  const sigmaFar = ivFarResult.value

  // 2. 生成 P&L 曲線
  const range = input.range ?? {
    min: fNear.mul(0.8).toDecimalPlaces(0, Decimal.ROUND_FLOOR),
    max: fNear.mul(1.2).toDecimalPlaces(0, Decimal.ROUND_CEIL),
    step: new Decimal(50),
  }

  // nearDays：近月腿剩餘天數。farDays = nearDays + spreadDays（保持相對時差）
  function calcPnlAt(spotF: Decimal, nearDays: number): Decimal {
    const farDays = nearDays + spreadDays
    const tn = new Decimal(nearDays).div(365)
    const tf = new Decimal(farDays).div(365)

    const nearCallPrice = priceBlack76({ F: spotF, K: kNear, T: tn, sigma: sigmaNear, type: OptionType.CALL })
    const farCallPrice  = priceBlack76({ F: spotF, K: kFar,  T: tf, sigma: sigmaFar,  type: OptionType.CALL })

    // Short near Call：收到 nearPremium，扣交易稅與手續費
    const nearEntryTax = nearPremium.mul(contracts).mul(TAIFEX_POINT_VALUE).mul(TAIFEX_OPTIONS_TAX_RATE)
    const shortNearPnl = nearPremium
      .minus(nearCallPrice)
      .mul(contracts)
      .mul(TAIFEX_POINT_VALUE)
      .minus(nearEntryTax)
      .minus(fee.mul(contracts))

    // Long far Call：支付 farPremium，扣交易稅與手續費
    const farEntryTax = farPremium.mul(contracts).mul(TAIFEX_POINT_VALUE).mul(TAIFEX_OPTIONS_TAX_RATE)
    const longFarPnl = farCallPrice
      .minus(farPremium)
      .mul(contracts)
      .mul(TAIFEX_POINT_VALUE)
      .minus(farEntryTax)
      .minus(fee.mul(contracts))

    return shortNearPnl.plus(longFarPnl)
  }

  const currentNearDays = input.currentDays ?? nearDaysToExpiry
  const current: PnlPoint[] = []
  const expiry: PnlPoint[] = []

  let spotF = range.min
  while (spotF.lte(range.max)) {
    current.push({ F: spotF, pnl: calcPnlAt(spotF, currentNearDays) })
    expiry.push({ F: spotF, pnl: calcPnlAt(spotF, 0) }) // 近月到期時刻
    spotF = spotF.plus(range.step)
  }

  const curves: PnlCurves = { current, expiry }

  // 3. 計算 metrics
  const greeksNear = greeksBlack76({ F: fNear, K: kNear, T: tNear, sigma: sigmaNear, type: OptionType.CALL })
  const greeksFar  = greeksBlack76({ F: fFar,  K: kFar,  T: tFar,  sigma: sigmaFar,  type: OptionType.CALL })

  // Net Greeks = Long far − Short near
  const greeks: Greeks = {
    delta: greeksFar.delta.minus(greeksNear.delta),
    gamma: greeksFar.gamma.minus(greeksNear.gamma),
    vega:  greeksFar.vega.minus(greeksNear.vega),
    theta: greeksFar.theta.minus(greeksNear.theta),
  }

  // capital（淨成本）= 遠月成本 − 近月收入（各含交易稅）+ 兩腿手續費
  const capital = farPremium
    .mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE))
    .minus(nearPremium.mul(new Decimal(1).minus(TAIFEX_OPTIONS_TAX_RATE)))
    .mul(contracts)
    .mul(TAIFEX_POINT_VALUE)
    .plus(fee.mul(2).mul(contracts))

  // maxLoss = −capital（標的大幅偏離履約價，雙腿時間價值喪失）
  const maxLoss = capital.neg()

  // maxProfit = expiry 曲線的最大 P&L（在近月到期時，標的接近履約價）
  let maxProfit = expiry[0]?.pnl ?? new Decimal(0)
  for (const pt of expiry) {
    if (pt.pnl.gt(maxProfit)) maxProfit = pt.pnl
  }

  // breakevens：從 expiry 曲線線性插值
  const breakevens = findBreakevensFromExpiry(expiry)

  const metrics: ResultMetrics = {
    capital,
    maxProfit,
    maxLoss,
    breakevens,
    maxReturnRate: capital.gt(0) ? maxProfit.div(capital) : null,
    greeks,
  }

  return ok({ metrics, curves, sigmaNear, sigmaFar })
}

/**
 * 從 expiry 曲線找損益平衡點（線性插值，升冪排列）。
 */
function findBreakevensFromExpiry(expiry: PnlPoint[]): Decimal[] {
  const breakevens: Decimal[] = []

  for (let i = 0; i < expiry.length - 1; i++) {
    const a = expiry[i]
    const b = expiry[i + 1]
    const pa = a.pnl.toNumber()
    const pb = b.pnl.toNumber()

    if (pa === 0) {
      breakevens.push(a.F)
    } else if (pa * pb < 0) {
      const Fa = a.F.toNumber()
      const Fb = b.F.toNumber()
      const be = Fa + (-pa * (Fb - Fa)) / (pb - pa)
      breakevens.push(new Decimal(be))
    }
  }

  if (expiry.length > 0) {
    const last = expiry[expiry.length - 1]
    if (last.pnl.toNumber() === 0) breakevens.push(last.F)
  }

  return breakevens
}
