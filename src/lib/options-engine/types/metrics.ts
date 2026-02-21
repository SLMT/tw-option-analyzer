import type Decimal from 'decimal.js'
import type { Greeks } from './greeks'

/** 策略計算的彙總結果 */
export interface ResultMetrics {
  /** 所需資本（含手續費，TWD，正值） */
  capital: Decimal
  /** 最大收益；null 表示理論上無上限 */
  maxProfit: Decimal | null
  /** 最大損失；null 表示理論上無下限 */
  maxLoss: Decimal | null
  /** 損益平衡點（標的價格，可能有多個） */
  breakevens: Decimal[]
  /** 最大報酬率 = maxProfit / capital；maxProfit 為 null 時此欄亦為 null */
  maxReturnRate: Decimal | null
  /** 在當前市場下的 Greeks 加總 */
  greeks: Greeks
}
