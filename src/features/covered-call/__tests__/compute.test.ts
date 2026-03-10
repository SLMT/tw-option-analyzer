import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../../../lib/options-engine/pricing/black76'
import { computeCoveredCall } from '../compute'

// F=20000, costBasis=19500, K=20500, σ=0.20, T=30d, fee=50
const F          = new Decimal(20000)
const COST_BASIS = new Decimal(19500)
const K          = new Decimal(20500)
const SIGMA      = new Decimal(0.20)
const DAYS       = 30
const FEE        = new Decimal(50)
const T          = new Decimal(DAYS).div(365)

const marketCallPremium = priceBlack76({ F, K, T, sigma: SIGMA, type: 'CALL' })

const validValues = {
  F:            F.toString(),
  costBasis:    COST_BASIS.toString(),
  K:            K.toString(),
  callPremium:  marketCallPremium.toString(),
  daysToExpiry: String(DAYS),
  fee:          FEE.toString(),
  contracts:    '1',
}

describe('computeCoveredCall — success', () => {
  const output = computeCoveredCall(validValues)

  it('應回傳 ok: true', () => {
    expect(output.ok).toBe(true)
  })

  it('maxProfit 應為正數', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxProfit)).toBeGreaterThan(0)
  })

  it('maxProfit 應符合手算：(K−costBasis)×PV + callPremium×(1−TAX)×PV − 2×fee', () => {
    if (!output.ok) throw new Error('expected ok')
    const PV  = TAIFEX_POINT_VALUE
    const TAX = TAIFEX_OPTIONS_TAX_RATE
    const expected = K.minus(COST_BASIS).mul(PV)
      .plus(marketCallPremium.mul(PV).mul(new Decimal(1).minus(TAX)))
      .minus(FEE.mul(2))
    expect(Number(output.metrics.maxProfit)).toBeCloseTo(expected.toNumber(), 0)
  })

  it('capital 應為正數', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.capital)).toBeGreaterThan(0)
  })

  it('maxLoss 應等於 capital 的負值', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxLoss)).toBeCloseTo(-Number(output.metrics.capital), 0)
  })

  it('breakeven 低於 costBasis', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.breakeven)).toBeLessThan(COST_BASIS.toNumber())
  })

  it('inferredIV 應為百分比字串', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.inferredIV).toMatch(/^\d+\.\d+%$/)
  })

  it('curves 應包含 current 與 expiry 陣列且不為空', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.curves.current.length).toBeGreaterThan(0)
    expect(output.curves.expiry.length).toBeGreaterThan(0)
  })
})

describe('computeCoveredCall — IV 反推失敗', () => {
  it('callPremium 低於內在價值應回傳 ok: false 且帶 message', () => {
    // K=18000（深度 ITM），內在值 2000 點；callPremium=100 → 無解
    const output = computeCoveredCall({ ...validValues, K: '18000', callPremium: '100' })
    expect(output.ok).toBe(false)
    if (!output.ok) {
      expect(typeof output.message).toBe('string')
    }
  })
})
