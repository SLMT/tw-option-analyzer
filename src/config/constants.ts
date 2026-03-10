import Decimal from 'decimal.js'

/** TAIFEX 台指選擇權每點金額（台幣） */
export const TAIFEX_POINT_VALUE = new Decimal(50)

/** TAIFEX 台指選擇權期貨交易稅率（千分之一，依法規） */
export const TAIFEX_OPTIONS_TAX_RATE = new Decimal(0.001)

/** 預設單向手續費（每口，TWD） */
export const DEFAULT_FEE = new Decimal(25)

/**
 * 小台指期（MTX）每口原始保證金（TWD）。
 * MTX 每點 50 TWD，與台指選擇權相同，故 Covered Call 以此作為期貨保證金基準。
 * 來源：TAIFEX 保證金一覽表 https://www.taifex.com.tw/cht/5/indexMarging
 * 最後確認日期：2026-02-26
 */
export const TAIFEX_TX_INITIAL_MARGIN = new Decimal(103000)
