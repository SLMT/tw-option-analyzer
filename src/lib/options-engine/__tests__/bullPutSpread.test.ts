import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { calcBullPutSpread } from '../strategies/bull-put-spread'

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
// F=20000, K1=19000 (OTM Put), K2=20000 (ATM Put), σ=0.20, T=30d, fee=50
// ──────────────────────────────────────────────────────────────────────────────

const F    = new Decimal(20000)
const K1   = new Decimal(19000)
const K2   = new Decimal(20000)
const SIGMA = new Decimal(0.20)
const DAYS = 30
const FEE  = new Decimal(50)
const PV   = TAIFEX_POINT_VALUE.toNumber()
const TAX  = TAIFEX_OPTIONS_TAX_RATE.toNumber()
const T    = new Decimal(DAYS).div(365)

const premium1 = priceBlack76({ F, K: K1, T, sigma: SIGMA, type: 'PUT' })
const premium2 = priceBlack76({ F, K: K2, T, sigma: SIGMA, type: 'PUT' })

const range = {
  min: new Decimal(16000),
  max: new Decimal(24000),
  step: new Decimal(100),
}

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1：netCredit、capital、maxProfit、maxLoss、breakeven（手算）
//
// netCredit = p2 × PV × (1−TAX) − p1 × PV × (1+TAX) − 2 × fee
// maxProfit = netCredit（contracts=1）
// capital = (K2−K1) × PV − maxProfit = 50000 − maxProfit
// breakeven = K2 − netCredit / PV = 20000 − netCredit / 50
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullPutSpread — Golden Case 1：入場收入與關鍵指標（手算）', () => {
  const result = calcBullPutSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('IV 反推成功', () => {
    expect(result.ok).toBe(true)
  })

  it('netCredit = p2×PV×(1−TAX) − p1×PV×(1+TAX) − 2×fee（等同 maxProfit）', () => {
    if (!result.ok) return
    const expected =
      premium2.toNumber() * PV * (1 - TAX)
      - premium1.toNumber() * PV * (1 + TAX)
      - 2 * FEE.toNumber()
    expect(result.value.metrics.maxProfit!.toNumber()).toBeCloseTo(expected, 4)
  })

  it('maxProfit 應為正數（credit spread）', () => {
    if (!result.ok) return
    expect(result.value.metrics.maxProfit!.toNumber()).toBeGreaterThan(0)
  })

  it('capital = (K2−K1)×PV − maxProfit', () => {
    if (!result.ok) return
    const { capital, maxProfit } = result.value.metrics
    const expected = (K2.toNumber() - K1.toNumber()) * PV - maxProfit!.toNumber()
    expect(capital.toNumber()).toBeCloseTo(expected, 4)
  })

  it('capital 應為正數（所需保證金）', () => {
    if (!result.ok) return
    expect(result.value.metrics.capital.toNumber()).toBeGreaterThan(0)
  })

  it('maxLoss = −capital', () => {
    if (!result.ok) return
    const { capital, maxLoss } = result.value.metrics
    expect(maxLoss!.toNumber()).toBeCloseTo(-capital.toNumber(), 6)
  })

  it('|maxLoss| < (K2−K1)×PV（損失低於最大 payoff）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.maxLoss!.toNumber())).toBeLessThan(
      (K2.toNumber() - K1.toNumber()) * PV,
    )
  })

  it('損益平衡點數量 = 1', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens).toHaveLength(1)
  })

  it('breakeven = K2 − netCredit / PV（解析解）', () => {
    if (!result.ok) return
    const { maxProfit, breakevens } = result.value.metrics
    const expected = K2.toNumber() - maxProfit!.toNumber() / PV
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
// F > K2  → 兩腿均 OTM，P&L = maxProfit
// K1 < F < K2 → Short K2 ITM，Long K1 OTM
//   P&L = −(K2−F) × PV + maxProfit
// F < K1  → 兩腿均 ITM，P&L = −(K2−K1) × PV + maxProfit = −capital
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullPutSpread — Golden Case 1（續）：到期 P&L 曲線', () => {
  const result = calcBullPutSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('F=22000（兩腿均 OTM）→ P&L = maxProfit', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 22000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(metrics.maxProfit!.toNumber(), 2)
  })

  it('F=19500（Short K2 ITM，Long K1 OTM）→ P&L ≈ −(20000−19500)×50 + maxProfit', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 19500)
    expect(pt).toBeDefined()
    const expected = -(K2.toNumber() - 19500) * PV + metrics.maxProfit!.toNumber()
    expect(pt!.pnl.toNumber()).toBeCloseTo(expected, 2)
  })

  it('F=17000（兩腿均 ITM）→ P&L = −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 17000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(-metrics.capital.toNumber(), 2)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 2：Greeks（對第三方計算器參考值）
//
// F=20000, K1=19000, K2=20000, T=30/365, σ=0.20（兩腿共用，同 σ）
//
//   d1(K1) = (ln(20000/19000) + 0.5×0.04×30/365) / (0.20×√(30/365))
//           = (0.05129 + 0.001644) / 0.057341 ≈ 0.9231
//   d1(K2) = (ln(20000/20000) + 0.5×0.04×30/365) / (0.20×√(30/365))
//           = 0.001644 / 0.057341 ≈ 0.02867
//
//   delta_K1(put) = N(d1(K1)) − 1 = N(0.9231) − 1 ≈ 0.8220 − 1 = −0.1780
//   delta_K2(put) = N(d1(K2)) − 1 = N(0.02867) − 1 ≈ 0.5114 − 1 = −0.4886
//   delta_spread = delta_K1 − delta_K2 = −0.1780 − (−0.4886) ≈ 0.3106
//
//   phi(d1(K1)=0.9231) ≈ 0.26044
//   phi(d1(K2)=0.02867) ≈ 0.39878
//   F×σ×√T = 20000×0.20×0.28696 ≈ 1147.85
//
//   gamma_K1 = phi(K1) / (F×σ×√T) ≈ 0.26044 / 1147.85 ≈ 2.269e−4
//   gamma_K2 = phi(K2) / (F×σ×√T) ≈ 0.39878 / 1147.85 ≈ 3.474e−4
//   gamma_spread = gamma_K1 − gamma_K2 ≈ −1.205e−4
//
//   vega_K1 = F×phi(K1)×√T ≈ 20000×0.26044×0.28696 ≈ 1494.7
//   vega_K2 = F×phi(K2)×√T ≈ 20000×0.39878×0.28696 ≈ 2288.5
//   vega_spread = vega_K1 − vega_K2 ≈ −793.8
//
//   theta_K1 = −F×σ×phi(K1)/(2×√T×365) ≈ −4.970
//   theta_K2 = −F×σ×phi(K2)/(2×√T×365) ≈ −7.607
//   theta_spread = theta_K1 − theta_K2 ≈ 2.637
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullPutSpread — Golden Case 2：Greeks 對第三方參考值', () => {
  const result = calcBullPutSpread({
    F, K1, K2, premium1, premium2, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('delta_spread ≈ 0.3106（tol 0.001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.delta.toNumber() - 0.3106)).toBeLessThan(1e-3)
  })

  it('gamma_spread ≈ −1.205e−4（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.gamma.toNumber() - (-1.205e-4))).toBeLessThan(1e-4)
  })

  it('vega_spread ≈ −793.8（tol 2.0）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.vega.toNumber() - (-793.8))).toBeLessThan(2.0)
  })

  it('theta_spread ≈ 2.637（tol 0.01）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.theta.toNumber() - 2.637)).toBeLessThan(0.01)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 錯誤情境
// ──────────────────────────────────────────────────────────────────────────────

describe('calcBullPutSpread — 錯誤情境', () => {
  it('premium1 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    // K1=21000, F=20000（K1 ITM 1000 點），內在值 1000×50=50000；premium=100 → 無解
    const result = calcBullPutSpread({
      F: new Decimal(20000),
      K1: new Decimal(21000),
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
    // K2=23000, F=20000（K2 ITM 3000 點），內在值 3000×50=150000；premium2 小 → 無解
    const result = calcBullPutSpread({
      F: new Decimal(20000),
      K1: new Decimal(19000),
      K2: new Decimal(23000),
      premium1,
      premium2: new Decimal(100),
      daysToExpiry: DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})
