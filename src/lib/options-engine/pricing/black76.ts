import Decimal from 'decimal.js'
import { OptionType } from '../types'

export interface Black76Params {
  /** 近月台指期價格 */
  F: Decimal
  /** 履約價 */
  K: Decimal
  /** 距到期時間（年）= calendar days / 365 */
  T: Decimal
  /** 年化隱含波動率 */
  sigma: Decimal
  type: OptionType
  /** 無風險利率，預設為 0（台灣指數選擇權慣例） */
  r?: Decimal
}

/**
 * Standard normal CDF.
 * Abramowitz & Stegun formula 26.2.17, max absolute error 7.5e-8.
 */
export function normCdf(x: number): number {
  if (x < -8) return 0
  if (x > 8) return 1
  if (x < 0) return 1 - normCdf(-x)
  const t = 1 / (1 + 0.2316419 * x)
  const poly =
    t * (0.319381530 +
    t * (-0.356563782 +
    t * (1.781477937 +
    t * (-1.821255978 +
    t * 1.330274429))))
  return 1 - (Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)) * poly
}

/**
 * Black-76 option price for futures options.
 *
 * 假設：
 * - r 預設為 0
 * - T = calendar days / 365
 * - sigma 由外部（impliedVol solver）提供
 *
 * 到期時（T ≤ 0）回傳內在價值 max(F-K, 0) 或 max(K-F, 0)。
 */
export function priceBlack76(params: Black76Params): Decimal {
  const Fn = params.F.toNumber()
  const Kn = params.K.toNumber()
  const Tn = params.T.toNumber()
  const sn = params.sigma.toNumber()
  const rn = (params.r ?? new Decimal(0)).toNumber()
  const { type } = params

  // 到期時回傳內在價值
  if (Tn <= 0) {
    const intrinsic =
      type === OptionType.CALL ? Math.max(Fn - Kn, 0) : Math.max(Kn - Fn, 0)
    return new Decimal(intrinsic)
  }

  const sqrtT = Math.sqrt(Tn)
  const sigSqrtT = sn * sqrtT
  const d1 = (Math.log(Fn / Kn) + (sn * sn / 2) * Tn) / sigSqrtT
  const d2 = d1 - sigSqrtT
  const df = Math.exp(-rn * Tn) // discount factor；r=0 時 df=1

  const price =
    type === OptionType.CALL
      ? df * (Fn * normCdf(d1) - Kn * normCdf(d2))
      : df * (Kn * normCdf(-d2) - Fn * normCdf(-d1))

  return new Decimal(price)
}
