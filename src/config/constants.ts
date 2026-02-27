import Decimal from 'decimal.js'

/** TAIFEX 台指選擇權每點金額（台幣） */
export const TAIFEX_POINT_VALUE = new Decimal(50)

/** TAIFEX 台指選擇權期貨交易稅率（千分之一，依法規） */
export const TAIFEX_OPTIONS_TAX_RATE = new Decimal(0.001)

/** 預設單向手續費（每口，TWD） */
export const DEFAULT_FEE = new Decimal(25)
