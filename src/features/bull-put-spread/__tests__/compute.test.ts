import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../../../lib/options-engine/pricing/black76'
import { computeBullPutSpread } from '../compute'

// F=20000, K1=19000 (OTM Put), K2=20000 (ATM Put), σ=0.20, T=30d, fee=50
const F      = new Decimal(20000)
const K1     = new Decimal(19000)
const K2     = new Decimal(20000)
const SIGMA  = new Decimal(0.20)
const DAYS   = 30
const FEE    = new Decimal(50)
const T      = new Decimal(DAYS).div(365)

const marketPremium1 = priceBlack76({ F, K: K1, T, sigma: SIGMA, type: 'PUT' })
const marketPremium2 = priceBlack76({ F, K: K2, T, sigma: SIGMA, type: 'PUT' })

const validValues = {
  F:            F.toString(),
  K1:           K1.toString(),
  K2:           K2.toString(),
  premium1:     marketPremium1.toString(),
  premium2:     marketPremium2.toString(),
  daysToExpiry: String(DAYS),
  fee:          FEE.toString(),
  contracts:    '1',
}

describe('computeBullPutSpread — success', () => {
  const output = computeBullPutSpread(validValues)

  it('應回傳 ok: true', () => {
    expect(output.ok).toBe(true)
  })

  it('maxProfit 應為正數（credit spread）', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxProfit)).toBeGreaterThan(0)
  })

  it('maxProfit 應符合手算：p2×PV×(1−TAX) − p1×PV×(1+TAX) − 2×fee', () => {
    if (!output.ok) throw new Error('expected ok')
    const PV  = TAIFEX_POINT_VALUE
    const TAX = TAIFEX_OPTIONS_TAX_RATE
    const expected = marketPremium2.mul(PV).mul(new Decimal(1).minus(TAX))
      .minus(marketPremium1.mul(PV).mul(new Decimal(1).plus(TAX)))
      .minus(FEE.mul(2))
    expect(Number(output.metrics.maxProfit)).toBeCloseTo(expected.toNumber(), 0)
  })

  it('capital 應為正數（所需保證金）', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.capital)).toBeGreaterThan(0)
  })

  it('maxLoss 應等於 capital 的負值', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxLoss)).toBeCloseTo(-Number(output.metrics.capital), 0)
  })

  it('breakeven 介於 K1 與 K2 之間', () => {
    if (!output.ok) throw new Error('expected ok')
    const be = Number(output.metrics.breakeven)
    expect(be).toBeGreaterThan(K1.toNumber())
    expect(be).toBeLessThan(K2.toNumber())
  })

  it('inferredIV1 與 inferredIV2 應為百分比字串', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.inferredIV1).toMatch(/^\d+\.\d+%$/)
    expect(output.metrics.inferredIV2).toMatch(/^\d+\.\d+%$/)
  })

  it('curves 應包含 current 與 expiry 陣列且不為空', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.curves.current.length).toBeGreaterThan(0)
    expect(output.curves.expiry.length).toBeGreaterThan(0)
  })
})

describe('computeBullPutSpread — IV 反推失敗', () => {
  it('premium2 低於內在價值應回傳 ok: false 且帶 message', () => {
    // K2=23000, F=20000 → K2 ITM 3000 點，內在值 150000；premium2=100 遠低於內在值
    const output = computeBullPutSpread({ ...validValues, K2: '23000', premium2: '100' })
    expect(output.ok).toBe(false)
    if (!output.ok) {
      expect(typeof output.message).toBe('string')
    }
  })
})
