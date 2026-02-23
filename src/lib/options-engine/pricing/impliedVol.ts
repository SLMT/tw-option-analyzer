import Decimal from 'decimal.js'
import { type EngineResult, err, impliedVolNotFound, invalidInput, ok } from '../errors'
import { OptionType } from '../types'
import { priceBlack76 } from './black76'

export interface ImpliedVolParams {
  /** 近月台指期價格 */
  F: Decimal
  /** 履約價 */
  K: Decimal
  /** 距到期時間（年）= calendar days / 365 */
  T: Decimal
  type: OptionType
  /** 市場權利金（指數點） */
  premium: Decimal
}

/** sigma 搜尋範圍 */
const SIGMA_LO = 1e-6
const SIGMA_HI = 10.0

/** bisection 最大迭代次數（理論上 ~27 次即可達 1e-7 精度） */
const MAX_ITER = 300
/** sigma 收斂容許誤差 */
const TOL_SIGMA = 1e-7

/**
 * 以 bisection 法從市場 premium 反推 Black-76 隱含波動率。
 *
 * 假設：r = 0（台灣指數選擇權慣例）
 *
 * 失敗情境：
 * - premium <= 0
 * - F 或 K <= 0
 * - T <= 0（已到期或無剩餘時間）
 * - premium 低於內在價值（不合理套利）
 * - premium 超出 SIGMA_HI 可表達的最高價格（極端輸入）
 * - 迭代未收斂（正常輸入不應觸發）
 */
export function impliedVolBlack76(params: ImpliedVolParams): EngineResult<Decimal> {
  const { F, K, T, type, premium } = params
  const Fn = F.toNumber()
  const Kn = K.toNumber()
  const Tn = T.toNumber()
  const pn = premium.toNumber()

  if (pn <= 0) return err(invalidInput('權利金必須大於 0', 'premium'))
  if (Fn <= 0) return err(invalidInput('期貨價格必須大於 0', 'F'))
  if (Kn <= 0) return err(invalidInput('履約價必須大於 0', 'K'))
  if (Tn <= 0) return err(invalidInput('距到期時間必須大於 0', 'T'))

  const price = (sigma: number): number =>
    priceBlack76({ F, K, T, sigma: new Decimal(sigma), type }).toNumber()

  const fLo = price(SIGMA_LO) - pn
  const fHi = price(SIGMA_HI) - pn

  // Black-76 price 是 sigma 的嚴格遞增函數（vega > 0），
  // 若 premium 不落在 [price(lo), price(hi)] 範圍內即無解。
  if (fLo > 0 || fHi < 0) {
    return err(impliedVolNotFound())
  }

  let lo = SIGMA_LO
  let hi = SIGMA_HI

  for (let i = 0; i < MAX_ITER; i++) {
    const mid = (lo + hi) / 2
    const fMid = price(mid) - pn

    if (hi - lo < TOL_SIGMA || Math.abs(fMid) < 1e-8) {
      return ok(new Decimal(mid))
    }

    if (fMid < 0) {
      lo = mid
    } else {
      hi = mid
    }
  }

  return err(impliedVolNotFound())
}
