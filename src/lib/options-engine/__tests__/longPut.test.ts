import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { calcLongPut } from '../strategies/long-put'

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
// F=20000, K=20000, T=30d, σ=0.20, fee=預設(25 TWD), contracts=1
// ──────────────────────────────────────────────────────────────────────────────

const F = new Decimal(20000)
const K = new Decimal(20000)
const SIGMA = new Decimal(0.20)
const DAYS = 30
const PV = TAIFEX_POINT_VALUE.toNumber()
const TAX = TAIFEX_OPTIONS_TAX_RATE.toNumber()
const DEFAULT_FEE_NUM = 25

const marketPremium = priceBlack76({
  F, K,
  T: new Decimal(DAYS).div(365),
  sigma: SIGMA,
  type: 'PUT',
})

const range = {
  min: new Decimal(16000),
  max: new Decimal(24000),
  step: new Decimal(100),
}

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1：入場成本、最大收益、maxLoss、breakeven（手算）
// ──────────────────────────────────────────────────────────────────────────────

describe('calcLongPut — Golden Case 1：入場成本與損益指標（手算）', () => {
  const result = calcLongPut({ F, K, premium: marketPremium, daysToExpiry: DAYS, range })

  it('IV 反推成功', () => {
    expect(result.ok).toBe(true)
  })

  it('capital = premium × 50 × (1 + TAX_RATE) + DEFAULT_FEE', () => {
    if (!result.ok) return
    const expected = marketPremium.toNumber() * PV * (1 + TAX) + DEFAULT_FEE_NUM
    expect(result.value.metrics.capital.toNumber()).toBeCloseTo(expected, 4)
  })

  it('maxLoss = −capital', () => {
    if (!result.ok) return
    const { capital, maxLoss } = result.value.metrics
    expect(maxLoss!.toNumber()).toBeCloseTo(-capital.toNumber(), 6)
  })

  it('maxProfit = K × 50 − capital（F → 0 時的極限收益）', () => {
    if (!result.ok) return
    const { capital, maxProfit } = result.value.metrics
    const expected = K.toNumber() * PV - capital.toNumber()
    expect(maxProfit!.toNumber()).toBeCloseTo(expected, 4)
  })

  it('maxReturnRate = maxProfit / capital', () => {
    if (!result.ok) return
    const { capital, maxProfit, maxReturnRate } = result.value.metrics
    const expected = maxProfit!.toNumber() / capital.toNumber()
    expect(maxReturnRate!.toNumber()).toBeCloseTo(expected, 6)
  })

  it('損益平衡點數量 = 1', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens).toHaveLength(1)
  })

  it('損益平衡點 = K − premium × (1 + TAX_RATE) − fee / POINT_VALUE（解析解）', () => {
    if (!result.ok) return
    const expected = K.toNumber()
      - marketPremium.toNumber() * (1 + TAX)
      - DEFAULT_FEE_NUM / PV
    expect(result.value.metrics.breakevens[0].toNumber()).toBeCloseTo(expected, 4)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1（續）：到期 P&L 曲線（手算）
// ──────────────────────────────────────────────────────────────────────────────

describe('calcLongPut — Golden Case 1（續）：到期 P&L 曲線手算驗證', () => {
  const result = calcLongPut({ F, K, premium: marketPremium, daysToExpiry: DAYS, range })

  it('到期曲線：F=20000（ATM）— P&L = −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const point = curves.expiry.find(p => p.F.toNumber() === 20000)
    expect(point).toBeDefined()
    expect(point!.pnl.toNumber()).toBeCloseTo(-metrics.capital.toNumber(), 4)
  })

  it('到期曲線：F=19000（ITM 1000 點）— P&L = 1000×50 − capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const point = curves.expiry.find(p => p.F.toNumber() === 19000)
    expect(point).toBeDefined()
    const expected = 1000 * PV - metrics.capital.toNumber()
    expect(point!.pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('到期曲線：F=21000（OTM）— P&L = −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const point = curves.expiry.find(p => p.F.toNumber() === 21000)
    expect(point).toBeDefined()
    expect(point!.pnl.toNumber()).toBeCloseTo(-metrics.capital.toNumber(), 4)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 2：Greeks（對第三方計算器參考值）
//
// F=K=20000, T=30/365, σ=0.20, r=0
//   d1 ≈ 0.028671，φ(d1) ≈ 0.39878，N(d1) ≈ 0.51143
//
//   delta  = N(d1) − 1                         ≈ −0.48857
//   gamma  = φ(d1) / (F × σ × sqrtT)           ≈  3.478e-4  (同 call，r=0)
//   vega   = F × φ(d1) × sqrtT                 ≈  2286.5    (同 call，r=0)
//   theta  = −F × σ × φ(d1) / (2 × sqrtT × 365) ≈ −7.622   (同 call，r=0)
// ──────────────────────────────────────────────────────────────────────────────

describe('calcLongPut — Golden Case 2：Greeks 對第三方參考值', () => {
  const result = calcLongPut({ F, K, premium: marketPremium, daysToExpiry: DAYS, range })

  it('delta ≈ −0.48857（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.delta.toNumber() - (-0.48857))).toBeLessThan(1e-4)
  })

  it('gamma ≈ 3.478e-4（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.gamma.toNumber() - 3.478e-4)).toBeLessThan(1e-4)
  })

  it('vega ≈ 2286.5（tol 2.0，< 0.1% 相對誤差）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.vega.toNumber() - 2286.5)).toBeLessThan(2.0)
  })

  it('theta ≈ −7.622（tol 0.01）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.theta.toNumber() - (-7.622))).toBeLessThan(0.01)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 錯誤情境
// ──────────────────────────────────────────────────────────────────────────────

describe('calcLongPut — 錯誤情境', () => {
  it('premium 低於內在價值（ITM put）→ IMPLIED_VOL_NOT_FOUND', () => {
    // ITM put：F=19000, K=20000，內在值=1000，給 premium=100 → 無解
    const result = calcLongPut({
      F: new Decimal(19000),
      K: new Decimal(20000),
      premium: new Decimal(100),
      daysToExpiry: 30,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})
