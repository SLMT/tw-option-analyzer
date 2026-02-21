import type Decimal from 'decimal.js'

/** P&L 曲線上的單一資料點 */
export interface PnlPoint {
  /** 此點對應的標的（台指期）價格 */
  F: Decimal
  /** 該價格下的損益（TWD） */
  pnl: Decimal
}

/** 策略的 P&L 曲線（目前 vs 到期） */
export interface PnlCurves {
  /** 距到期 X 天時的 P&L 曲線 */
  current: PnlPoint[]
  /** 到期當日的 P&L 曲線 */
  expiry: PnlPoint[]
}
