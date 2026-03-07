import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { calcBullCallSpread } from '../strategies/bull-call-spread'

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
// F=20000, K1=20000 (ATM), K2=21000 (OTM), σ=0.20, T=30d, fee=50
// ──────────────────────────────────────────────────────────────────────────────

const F    = new Decimal(20000)
const K1   = new Decimal(20000)
const K2   = new Decimal(21000)
const SIGMA = new Decimal(0.20)
const DAYS = 30
const FEE  = new Decimal(50)
const PV   = TAIFEX_POINT_VALUE.toNumber()
const TAX  = TAIFEX_OPTIONS_TAX_RATE.toNumber()
const T    = new Decimal(DAYS).div(365)

const premium1 = priceBlack76({ F, K: K1, T, sigma: SIGMA, type: 'CALL' })
const premium2 = priceBlack76({ F, K: K2, T, sigma: SIGMA, type: 'CALL' })

const range = {
  min: new Decimal(16000),
  max: new Decimal(24000),
  step: new Decimal(100),
}

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1：capital、maxProfit、maxLoss、breakeven（手算）
//
// capital = p1 × PV × (1+TAX) − p2 × PV × (1−TAX) + 2 × fee
// maxProfit = (K2−K1) × PV − capital = 50000 − capital
// breakeven = K1 + capital / PV = 20000 + capital / 50
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullCallSpread — Golden Case 1：入場成本與關鍵指標（手算）', () => {
  const result = calcBullCallSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('IV 反推成功', () => {
    expect(result.ok).toBe(true)
  })

  it('capital = p1×PV×(1+TAX) − p2×PV×(1−TAX) + 2×fee', () => {
    if (!result.ok) return
    const expected =
      premium1.toNumber() * PV * (1 + TAX)
      - premium2.toNumber() * PV * (1 - TAX)
      + 2 * FEE.toNumber()
    expect(result.value.metrics.capital.toNumber()).toBeCloseTo(expected, 4)
  })

  it('capital 應為正數（debit spread）', () => {
    if (!result.ok) return
    expect(result.value.metrics.capital.toNumber()).toBeGreaterThan(0)
  })

  it('maxLoss = −capital', () => {
    if (!result.ok) return
    const { capital, maxLoss } = result.value.metrics
    expect(maxLoss!.toNumber()).toBeCloseTo(-capital.toNumber(), 6)
  })

  it('maxProfit = (K2−K1)×PV − capital', () => {
    if (!result.ok) return
    const { capital, maxProfit } = result.value.metrics
    const expected = (K2.toNumber() - K1.toNumber()) * PV - capital.toNumber()
    expect(maxProfit!.toNumber()).toBeCloseTo(expected, 4)
  })

  it('maxProfit < (K2−K1)×PV（收益低於最大 payoff）', () => {
    if (!result.ok) return
    expect(result.value.metrics.maxProfit!.toNumber()).toBeLessThan(
      (K2.toNumber() - K1.toNumber()) * PV,
    )
  })

  it('損益平衡點數量 = 1', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens).toHaveLength(1)
  })

  it('breakeven = K1 + capital / PV（解析解）', () => {
    if (!result.ok) return
    const { capital, breakevens } = result.value.metrics
    const expected = K1.toNumber() + capital.toNumber() / PV
    expect(breakevens[0].toNumber()).toBeCloseTo(expected, 2)
  })

  it('breakeven 介於 K1 與 K2 之間', () => {
    if (!result.ok) return
    const be = result.value.metrics.breakevens[0].toNumber()
    expect(be).toBeGreaterThan(K1.toNumber())
    expect(be).toBeLessThan(K2.toNumber())
  })

  it('maxReturnRate = maxProfit / capital（正值）', () => {
    if (!result.ok) return
    const { maxProfit, capital, maxReturnRate } = result.value.metrics
    const expected = maxProfit!.div(capital).toNumber()
    expect(maxReturnRate!.toNumber()).toBeCloseTo(expected, 6)
    expect(maxReturnRate!.toNumber()).toBeGreaterThan(0)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1（續）：到期 P&L 曲線手算驗證
//
// F < K1  → 兩腿均 OTM，P&L = −capital
// K1 < F < K2 → Long K1 ITM，Short K2 OTM
//   P&L = (F − K1) × PV − capital
// F > K2  → 兩腿均 ITM，P&L = maxProfit
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullCallSpread — Golden Case 1（續）：到期 P&L 曲線', () => {
  const result = calcBullCallSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('F=18000（兩腿均 OTM）→ P&L = −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 18000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(-metrics.capital.toNumber(), 2)
  })

  it('F=20500（Long K1 ITM，Short K2 OTM）→ P&L ≈ (20500−20000)×50 − capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 20500)
    expect(pt).toBeDefined()
    const expected = (20500 - K1.toNumber()) * PV - metrics.capital.toNumber()
    expect(pt!.pnl.toNumber()).toBeCloseTo(expected, 2)
  })

  it('F=22000（兩腿均 ITM）→ P&L = maxProfit', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 22000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(metrics.maxProfit!.toNumber(), 2)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 2：Greeks（對第三方計算器參考值）
//
// F=K1=20000, T=30/365, σ=0.20（兩腿共用）
//   d1(K1) = (ln(1) + 0.5×0.04×30/365) / (0.20×√(30/365))
//           = 0.001644 / 0.057341 ≈ 0.02867
//   delta1 = N(0.02867) ≈ 0.51143
//
// F=20000, K2=21000, T=30/365, σ=0.20
//   d1(K2) = (ln(20000/21000) + 0.5×0.04×30/365) / (0.20×√(30/365))
//           = (−0.04879 + 0.001644) / 0.057341 ≈ −0.8222
//   delta2 = N(−0.8222) ≈ 0.2056
//
//   delta_spread  ≈ 0.51143 − 0.2056 ≈ 0.3060
//
//   phi(d1_K1=0.02867)  ≈ 0.39878
//   phi(d1_K2=−0.8222) ≈ 0.28474
//
//   gamma1 = phi1 / (F×σ×√T) ≈ 0.39878 / 1147 ≈ 3.478e−4
//   gamma2 = phi2 / (F×σ×√T) ≈ 0.28474 / 1147 ≈ 2.483e−4
//   gamma_spread ≈ 3.478e−4 − 2.483e−4 ≈ 9.95e−5
//
//   vega1  = F×phi1×√T ≈ 20000×0.39878×0.28696 ≈ 2288
//   vega2  = F×phi2×√T ≈ 20000×0.28474×0.28696 ≈ 1634
//   vega_spread ≈ 655
//
//   theta1 = −F×σ×phi1 / (2×√T×365) ≈ −7.622
//   theta2 = −F×σ×phi2 / (2×√T×365) ≈ −5.441
//   theta_spread ≈ −7.622 − (−5.441) = −2.181
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullCallSpread — Golden Case 2：Greeks 對第三方參考值', () => {
  const result = calcBullCallSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('delta_spread ≈ 0.3060（tol 0.001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.delta.toNumber() - 0.3060)).toBeLessThan(1e-3)
  })

  it('gamma_spread ≈ 9.95e−5（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.gamma.toNumber() - 9.95e-5)).toBeLessThan(1e-4)
  })

  it('vega_spread ≈ 655（tol 2.0）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.vega.toNumber() - 655)).toBeLessThan(2.0)
  })

  it('theta_spread ≈ −2.184（tol 0.01）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.theta.toNumber() - (-2.184))).toBeLessThan(0.01)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 錯誤情境
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullCallSpread — 錯誤情境', () => {
  it('premium1 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    // K1=20000, F=21000（ITM 1000 點），內在值 1000×50=50000；premium=100 → 無解
    const result = calcBullCallSpread({
      F: new Decimal(21000),
      K1: new Decimal(20000),
      K2: new Decimal(22000),
      premium1: new Decimal(100),
      premium2,
      daysToExpiry: DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })

  it('premium2 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    const result = calcBullCallSpread({
      F: new Decimal(23000),
      K1: new Decimal(20000),
      K2: new Decimal(21000),
      premium1,
      premium2: new Decimal(100), // ITM 2000 點，100 遠低於內在值
      daysToExpiry: DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})
