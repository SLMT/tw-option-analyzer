import type Decimal from 'decimal.js'
import type { OptionType, PositionSide } from './enums'

/** 策略中的單一選擇權腳位（一個策略可包含多個腳位） */
export interface OptionLeg {
  type: OptionType
  side: PositionSide
  /** 履約價 */
  K: Decimal
  /** 市場權利金（每點，未乘口數） */
  premium: Decimal
  /** 口數（正整數） */
  contracts: number
}

/** 策略計算所需的市場輸入資料 */
export interface MarketInputs {
  /** 近月台指期價格 */
  F: Decimal
  /** 距到期的日曆天數（0 = 今日即到期） */
  daysToExpiry: number
  /** 單向手續費（每口，TWD） */
  fee: Decimal
  /** 策略腳位列表（單腳策略長度為 1） */
  legs: OptionLeg[]
}
