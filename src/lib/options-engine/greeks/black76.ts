import Decimal from 'decimal.js'
import { normCdf } from '../pricing/black76'
import { type Greeks, OptionType } from '../types'

export interface GreeksParams {
  /** 近月台指期價格 */
  F: Decimal
  /** 履約價 */
  K: Decimal
  /** 距到期時間（年）= calendar days / 365 */
  T: Decimal
  /** 年化隱含波動率 */
  sigma: Decimal
  type: OptionType
}

/** Standard normal PDF */
function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)
}

/**
 * Black-76 Greeks for a single futures option.
 *
 * 假設：r = 0（台灣指數選擇權慣例）
 *
 * 單位：
 * - delta：每一指數點 F 變動對應的 premium 變動量
 * - gamma：每一指數點 F 變動對應的 delta 變動量
 * - vega：每一單位 σ 變動對應的期權價格變動量（σ 從 0.20 變為 1.20 算一單位；若需每 1% 變動量請乘以 0.01）
 * - theta：每一日曆日的期權價格衰減（Long option 通常為負值）
 *
 * 到期時（T ≤ 0）：gamma/vega/theta 皆為 0；delta 回傳到期內在值方向。
 */
export function greeksBlack76(params: GreeksParams): Greeks {
  const Fn = params.F.toNumber()
  const Kn = params.K.toNumber()
  const Tn = params.T.toNumber()
  const sn = params.sigma.toNumber()
  const { type } = params

  // 到期邊界：所有時間價值 Greeks 歸零
  if (Tn <= 0) {
    const delta =
      type === OptionType.CALL
        ? Fn > Kn ? 1 : 0
        : Fn < Kn ? -1 : 0
    return {
      delta: new Decimal(delta),
      gamma: new Decimal(0),
      vega: new Decimal(0),
      theta: new Decimal(0),
    }
  }

  const sqrtT = Math.sqrt(Tn)
  const d1 = (Math.log(Fn / Kn) + (sn * sn / 2) * Tn) / (sn * sqrtT)
  const phi = normPdf(d1)

  // Delta
  const delta =
    type === OptionType.CALL
      ? normCdf(d1)
      : normCdf(d1) - 1 // = -N(-d1)

  // Gamma：call/put 相同
  const gamma = phi / (Fn * sn * sqrtT)

  // Vega：call/put 相同（∂Price/∂σ，每單位 σ 的價格變動）
  const vega = Fn * phi * sqrtT

  // Theta：每日曆日的時間衰減（r=0 時 call/put 相同）
  // 完整公式（年化）：−e^(−rT)·F·φ(d1)·σ/(2√T) + r·e^(−rT)·(call 或 put 價格)
  // r=0 代入後：e^(−rT)=1，r 項歸零，化簡為 −F·φ(d1)·σ/(2√T)
  // 再除以 365 得每日衰減
  const theta = -(Fn * sn * phi) / (2 * sqrtT * 365)

  return {
    delta: new Decimal(delta),
    gamma: new Decimal(gamma),
    vega: new Decimal(vega),
    theta: new Decimal(theta),
  }
}
