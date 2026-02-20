import Decimal from 'decimal.js'

export function toDecimal(x: number | string | Decimal): Decimal {
  return new Decimal(x)
}

export function round2(d: Decimal): Decimal {
  return d.toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
}

export function fmt2(d: Decimal): string {
  return round2(d).toFixed(2)
}
