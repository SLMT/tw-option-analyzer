import type Decimal from 'decimal.js'

export interface Greeks {
  delta: Decimal
  gamma: Decimal
  vega: Decimal
  /** Theta（每日衰減，Long option 通常為負值） */
  theta: Decimal
}
