import Decimal from 'decimal.js'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../../config/constants'
import { priceBlack76 } from '../../pricing/black76'
import { PositionSide, type MarketInputs, type PnlCurves, type PnlPoint } from '../../types'

export interface PnlCurveParams {
  market: MarketInputs
  /** 各腳位的隱含波動率（順序對應 market.legs，由呼叫端透過 impliedVolBlack76 解出） */
  sigmas: Decimal[]
  /** X 軸（台指期價格）掃描範圍 */
  range: {
    min: Decimal
    max: Decimal
    step: Decimal
  }
  /**
   * 「目前」曲線的剩餘日數。
   * 若未提供，預設使用 market.daysToExpiry。
   * 傳入不同值可支援 slider 調整剩餘日數的情境。
   */
  currentDays?: number
}

export interface PnlCurveResult {
  curves: PnlCurves
  /** 損益平衡點（由到期曲線計算，線性插值，升冪排列） */
  breakevens: Decimal[]
}

/**
 * 計算單一 F 值與剩餘天數下的策略 P&L（TWD）。
 *
 * P&L = Σ_legs [ sign * (theoretical - entry) * contracts * POINT_VALUE
 *                − entry_tax − fee * contracts ]
 * sign: LONG = +1, SHORT = −1
 * entry_tax = entry_premium * contracts * POINT_VALUE * TAX_RATE
 *
 * 只扣除入場成本（交易稅 + 手續費）；到期自動結算無出場費用。
 */
function calcPnlAtPoint(
  spotF: Decimal,
  days: number,
  market: MarketInputs,
  sigmas: Decimal[],
): Decimal {
  const T = new Decimal(days).div(365)
  let total = new Decimal(0)

  for (let i = 0; i < market.legs.length; i++) {
    const leg = market.legs[i]
    const sigma = sigmas[i]
    const theoretical = priceBlack76({ F: spotF, K: leg.K, T, sigma, type: leg.type })
    const sign = leg.side === PositionSide.LONG ? 1 : -1

    const entryTax = leg.premium
      .mul(leg.contracts)
      .mul(TAIFEX_POINT_VALUE)
      .mul(TAIFEX_OPTIONS_TAX_RATE)

    const legPnl = new Decimal(sign)
      .mul(theoretical.minus(leg.premium))
      .mul(leg.contracts)
      .mul(TAIFEX_POINT_VALUE)
      .minus(entryTax)
      .minus(market.fee.mul(leg.contracts))

    total = total.plus(legPnl)
  }

  return total
}

/**
 * 從 P&L 曲線資料點中找出損益平衡點（P&L = 0 的 F 值）。
 * 對相鄰點的符號變化做線性插值；精確為 0 的點直接納入。
 */
function findBreakevens(points: PnlPoint[]): Decimal[] {
  const breakevens: Decimal[] = []

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const pa = a.pnl.toNumber()
    const pb = b.pnl.toNumber()

    if (pa === 0) {
      breakevens.push(a.F)
    } else if (pa * pb < 0) {
      // 相鄰兩點符號相反，代表損益平衡點落在兩點之間但不在取樣點上，
      // 以線性插值估算：F_be = Fa + (0 − Pa) * (Fb − Fa) / (Pb − Pa)
      const Fa = a.F.toNumber()
      const Fb = b.F.toNumber()
      const be = Fa + (-pa * (Fb - Fa)) / (pb - pa)
      breakevens.push(new Decimal(be))
    }
  }

  // 處理最後一個點恰好為 0 的情況
  if (points.length > 0) {
    const last = points[points.length - 1]
    if (last.pnl.toNumber() === 0) {
      breakevens.push(last.F)
    }
  }

  return breakevens
}

/**
 * 固定 IV，掃描 F 範圍，生成兩條 P&L 曲線（current vs expiry）與損益平衡點。
 *
 * 假設：
 * - sigmas 已由呼叫端透過 impliedVolBlack76 解出並固定
 * - fee 為單向每口手續費（TWD）；只扣除入場費用
 */
export function generatePnlCurves(params: PnlCurveParams): PnlCurveResult {
  const { market, sigmas, range } = params
  const { min, max, step } = range
  const currentDays = params.currentDays ?? market.daysToExpiry

  const current: PnlPoint[] = []
  const expiry: PnlPoint[] = []

  let spotF = min
  while (spotF.lte(max)) {
    current.push({ F: spotF, pnl: calcPnlAtPoint(spotF, currentDays, market, sigmas) })
    expiry.push({ F: spotF, pnl: calcPnlAtPoint(spotF, 0, market, sigmas) })
    spotF = spotF.plus(step)
  }

  const breakevens = findBreakevens(expiry)

  return { curves: { current, expiry }, breakevens }
}
