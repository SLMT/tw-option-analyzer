import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { priceBlack76 } from '../../../lib/options-engine/pricing/black76'
import { computeCallCalendarSpread } from '../compute'

// F_near = F_far = 20000（ATM，同一底價方便手算）
// K_near = K_far = 20000（ATM Calendar Spread）
// σ_near = 0.20，σ_far = 0.22
// nearDaysToExpiry = 30，farDaysToExpiry = 60，fee = 50

const F    = new Decimal(20000)
const K    = new Decimal(20000)
const tNear = new Decimal(30).div(365)
const tFar  = new Decimal(60).div(365)

const nearPremium = priceBlack76({ F, K, T: tNear, sigma: new Decimal(0.20), type: 'CALL' })
const farPremium  = priceBlack76({ F, K, T: tFar,  sigma: new Decimal(0.22), type: 'CALL' })

const validValues = {
  F_near:           F.toString(),
  F_far:            F.toString(),
  K_near:           K.toString(),
  K_far:            K.toString(),
  nearPremium:      nearPremium.toString(),
  farPremium:       farPremium.toString(),
  nearDaysToExpiry: '30',
  farDaysToExpiry:  '60',
  fee:              '50',
  contracts:        '1',
}

describe('computeCallCalendarSpread — success', () => {
  const output = computeCallCalendarSpread(validValues)

  it('應回傳 ok: true', () => {
    expect(output.ok).toBe(true)
  })

  it('capital 應為正數', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.capital)).toBeGreaterThan(0)
  })

  it('maxProfit 應為正數', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxProfit)).toBeGreaterThan(0)
  })

  it('maxLoss 應為負數且絕對值等於 capital', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.maxLoss)).toBeLessThan(0)
    expect(Math.abs(Number(output.metrics.maxLoss))).toBeCloseTo(Number(output.metrics.capital), 0)
  })

  it('maxReturnRate 應為百分比字串', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.maxReturnRate).toMatch(/^\d+\.\d+%$/)
  })

  it('breakeven1 與 breakeven2 應為字串且不為 "—"', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.breakeven1).not.toBe('—')
    expect(output.metrics.breakeven2).not.toBe('—')
  })

  it('breakeven1 < K < breakeven2（tent 形 P&L）', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(Number(output.metrics.breakeven1)).toBeLessThan(K.toNumber())
    expect(Number(output.metrics.breakeven2)).toBeGreaterThan(K.toNumber())
  })

  it('inferredIVNear 應為百分比字串（≈ 20.0%）', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.inferredIVNear).toMatch(/^\d+\.\d+%$/)
    expect(output.metrics.inferredIVNear).toBe('20.0%')
  })

  it('inferredIVFar 應為百分比字串（≈ 22.0%）', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.metrics.inferredIVFar).toMatch(/^\d+\.\d+%$/)
    expect(output.metrics.inferredIVFar).toBe('22.0%')
  })

  it('curves 應包含 current 與 expiry 陣列且不為空', () => {
    if (!output.ok) throw new Error('expected ok')
    expect(output.curves.current.length).toBeGreaterThan(0)
    expect(output.curves.expiry.length).toBeGreaterThan(0)
  })

  it('currentDays 參數應影響 current 曲線', () => {
    const outputMid = computeCallCalendarSpread(validValues, 15)
    if (!outputMid.ok) throw new Error('expected ok')
    if (!output.ok) throw new Error('expected ok')
    // current 曲線 ATM 點在 currentDays=15 時應與 currentDays=30 不同
    const ptFull = output.curves.current.find(p => p.F.toNumber() === K.toNumber())
    const ptMid  = outputMid.curves.current.find(p => p.F.toNumber() === K.toNumber())
    expect(ptFull).toBeDefined()
    expect(ptMid).toBeDefined()
    expect(ptFull!.pnl.toNumber()).not.toBeCloseTo(ptMid!.pnl.toNumber(), 0)
  })
})

describe('computeCallCalendarSpread — IV 反推失敗', () => {
  it('nearPremium 低於內在價值應回傳 ok: false 且帶 message', () => {
    // K_near=18000（深度 ITM），內在值 2000 點；nearPremium=100 → 無解
    const output = computeCallCalendarSpread({ ...validValues, K_near: '18000', nearPremium: '100' })
    expect(output.ok).toBe(false)
    if (!output.ok) expect(typeof output.message).toBe('string')
  })

  it('farPremium 低於內在價值應回傳 ok: false 且帶 message', () => {
    // K_far=18000（深度 ITM），內在值 2000 點；farPremium=100 → 無解
    const output = computeCallCalendarSpread({ ...validValues, K_far: '18000', farPremium: '100' })
    expect(output.ok).toBe(false)
    if (!output.ok) expect(typeof output.message).toBe('string')
  })
})
