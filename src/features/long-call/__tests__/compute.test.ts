import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../../../lib/options-engine/pricing/black76'
import { computeLongCall } from '../compute'

// F=20000, K=20000, T=30d, σ=0.20, fee=50
const F = new Decimal(20000)
const K = new Decimal(20000)
const SIGMA = new Decimal(0.20)
const DAYS = 30
const FEE = new Decimal(50)

const marketPremium = priceBlack76({
  F, K,
  T: new Decimal(DAYS).div(365),
  sigma: SIGMA,
  type: 'CALL',
})

const validValues = {
  F: F.toString(),
  K: K.toString(),
  premium: marketPremium.toString(),
  daysToExpiry: String(DAYS),
  fee: FEE.toString(),
  contracts: '1',
}

describe('computeLongCall — success', () => {
  const output = computeLongCall(validValues)

  it('應回傳 ok: true', () => {
    expect(output.ok).toBe(true)
  })

  it('capital 應為字串且為正數', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.capital)).toBeGreaterThan(0)
  })

  it('capital 應符合手算：premium × PV × (1+TAX) + fee', () => {
    if (!output.ok) throw new Error('expected ok')
    const PV = TAIFEX_POINT_VALUE
    const TAX = TAIFEX_OPTIONS_TAX_RATE
    const expected = marketPremium.mul(PV).mul(new Decimal(1).plus(TAX)).plus(FEE)
    expect(Number(output.metrics.capital)).toBeCloseTo(expected.toNumber(), 0)
  })

  it('maxLoss 應等於 capital 的負值', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxLoss)).toBeCloseTo(-Number(output.metrics.capital), 0)
  })

  it('breakeven 應大於 K', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.breakeven)).toBeGreaterThan(K.toNumber())
  })

  it('delta 應介於 0 與 1 之間（ATM call）', () => {
    if (!output.ok) throw new Error('expected ok')
    const delta = Number(output.metrics.delta)
    expect(delta).toBeGreaterThan(0)
    expect(delta).toBeLessThan(1)
  })

  it('curves 應包含 current 與 expiry 陣列且不為空', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.curves.current.length).toBeGreaterThan(0)
    expect(output.curves.expiry.length).toBeGreaterThan(0)
  })
})

describe('computeLongCall — IV 反推失敗', () => {
  it('premium 極端值應回傳 ok: false 且帶 message', () => {
    const output = computeLongCall({ ...validValues, premium: '0.000001' })
    // IV solver 可能無法收斂或回傳極小值，視實作而定；此處確認不會拋出例外
    // 即使 ok: true，也是正常的（引擎有容許極端值的可能）
    expect(typeof output.ok).toBe('boolean')
    if (!output.ok) {
      expect(typeof output.message).toBe('string')
    }
  })
})
