import Decimal from 'decimal.js'
import { TAIFEX_POINT_VALUE } from '../../../config/constants'
import { OptionType, PositionSide } from '../types'

export interface OptionPayoffParams {
  /** 到期時的台指期結算價格 */
  F: Decimal
  /** 履約價 */
  K: Decimal
  type: OptionType
  side: PositionSide
  /** 口數（正整數） */
  contracts: number
}

/**
 * 計算單一選擇權腳位在到期時的 gross payoff（TWD）。
 * 不含入場成本（權利金、手續費、交易稅）。
 *
 * LONG  CALL: max(F − K, 0) × contracts × POINT_VALUE
 * LONG  PUT:  max(K − F, 0) × contracts × POINT_VALUE
 * SHORT: 對應 LONG 的負值
 */
export function optionPayoff(params: OptionPayoffParams): Decimal {
  const { F, K, type, side, contracts } = params
  const Fn = F.toNumber()
  const Kn = K.toNumber()

  const intrinsic =
    type === OptionType.CALL
      ? Math.max(Fn - Kn, 0)
      : Math.max(Kn - Fn, 0)

  if (intrinsic === 0) return new Decimal(0)

  const sign = side === PositionSide.LONG ? 1 : -1

  return new Decimal(sign * intrinsic * contracts).mul(TAIFEX_POINT_VALUE)
}
