import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { calcCoveredCall } from '../strategies/covered-call'

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
// F=20000, costBasis=19500, K=20500, σ=0.20, T=30d, fee=50, contracts=1
// ──────────────────────────────────────────────────────────────────────────────

const F          = new Decimal(20000)
const COST_BASIS = new Decimal(19500)
const K          = new Decimal(20500)
const SIGMA      = new Decimal(0.20)
const DAYS       = 30
const FEE        = new Decimal(50)
const PV         = TAIFEX_POINT_VALUE.toNumber()
const TAX        = TAIFEX_OPTIONS_TAX_RATE.toNumber()
const T          = new Decimal(DAYS).div(365)

// 從 Black-76 反推 premium（保證 IV 反推能成功）
const callPremium = priceBlack76({ F, K, T, sigma: SIGMA, type: 'CALL' })

const range = {
  min: new Decimal(16000),
  max: new Decimal(24000),
  step: new Decimal(100),
}

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1：capital、maxProfit、maxLoss、breakeven（手算）
//
// netCallPerPoint = callPremium × (1−TAX)
// maxProfit = (K−costBasis) × PV + netCallPerPoint × PV − 2×fee
//           = (20500−19500)×50 + callPremium×(1−TAX)×50 − 100
// capital   = costBasis × PV − netCallPerPoint × PV + 2×fee
//           = 19500×50 − callPremium×(1−TAX)×50 + 100
// maxLoss   = −capital
// breakeven = costBasis − netCallPerPoint + 2×fee/PV
//           = 19500 − callPremium×(1−TAX) + 2×50/50 = 19502 − callPremium×0.999
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCoveredCall — Golden Case 1：入場指標（手算）', () => {
  const result = calcCoveredCall({
    F, costBasis: COST_BASIS, K, callPremium, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('IV 反推成功', () => {
    expect(result.ok).toBe(true)
  })

  it('maxProfit = (K−costBasis)×PV + callPremium×(1−TAX)×PV − 2×fee', () => {
    if (!result.ok) return
    const expected =
      (K.toNumber() - COST_BASIS.toNumber()) * PV
      + callPremium.toNumber() * (1 - TAX) * PV
      - 2 * FEE.toNumber()
    expect(result.value.metrics.maxProfit!.toNumber()).toBeCloseTo(expected, 4)
  })

  it('capital = costBasis×PV − callPremium×(1−TAX)×PV + 2×fee', () => {
    if (!result.ok) return
    const expected =
      COST_BASIS.toNumber() * PV
      - callPremium.toNumber() * (1 - TAX) * PV
      + 2 * FEE.toNumber()
    expect(result.value.metrics.capital.toNumber()).toBeCloseTo(expected, 4)
  })

  it('capital 應為正數', () => {
    if (!result.ok) return
    expect(result.value.metrics.capital.toNumber()).toBeGreaterThan(0)
  })

  it('maxLoss = −capital', () => {
    if (!result.ok) return
    const { capital, maxLoss } = result.value.metrics
    expect(maxLoss!.toNumber()).toBeCloseTo(-capital.toNumber(), 6)
  })

  it('損益平衡點數量 = 1', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens).toHaveLength(1)
  })

  it('breakeven = costBasis − callPremium×(1−TAX) + 2×fee/PV（解析解）', () => {
    if (!result.ok) return
    const expected =
      COST_BASIS.toNumber()
      - callPremium.toNumber() * (1 - TAX)
      + (2 * FEE.toNumber()) / PV
    expect(result.value.metrics.breakevens[0].toNumber()).toBeCloseTo(expected, 2)
  })

  it('breakeven 低於 costBasis（收到的 premium 使盈虧平衡點下移）', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens[0].toNumber()).toBeLessThan(COST_BASIS.toNumber())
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
// F > K（Call 被 assign）→ P&L = maxProfit（封頂）
// F < K（Call OTM 到期）  → P&L = (F−costBasis)×PV + callPremium×(1−TAX)×PV − 2×fee（線性）
// F = breakeven           → P&L ≈ 0
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCoveredCall — Golden Case 1（續）：到期 P&L 曲線', () => {
  const result = calcCoveredCall({
    F, costBasis: COST_BASIS, K, callPremium, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('F=22000（Call 被 assign，F > K）→ P&L = maxProfit', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 22000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(metrics.maxProfit!.toNumber(), 2)
  })

  it('F=21000（Call 被 assign，F > K）→ P&L = maxProfit', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 21000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(metrics.maxProfit!.toNumber(), 2)
  })

  it('F=19000（Call OTM）→ P&L = (19000−costBasis)×PV + callPremium×(1−TAX)×PV − 2×fee', () => {
    if (!result.ok) return
    const { curves } = result.value
    const spotF = 19000
    const pt = curves.expiry.find(p => p.F.toNumber() === spotF)
    expect(pt).toBeDefined()
    const expected =
      (spotF - COST_BASIS.toNumber()) * PV
      + callPremium.toNumber() * (1 - TAX) * PV
      - 2 * FEE.toNumber()
    expect(pt!.pnl.toNumber()).toBeCloseTo(expected, 2)
  })

  it('F=17000（Call OTM，大幅虧損）→ P&L 為大負值', () => {
    if (!result.ok) return
    const { curves } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === 17000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeLessThan(0)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 2：Greeks 對照手算
//
// F=20000, K=20500, T=30/365, σ=0.20
//
//   d1 = (ln(20000/20500) + 0.5×0.04×30/365) / (0.20×√(30/365))
//      = (−0.02469 + 0.001644) / 0.057341 ≈ −0.40174
//
//   callDelta = N(d1) = N(−0.40174) ≈ 0.3440
//   net delta = 1 − callDelta ≈ 0.6560
//
//   phi(d1=−0.40174) ≈ 0.36797
//   F×σ×√T ≈ 20000×0.20×0.28690 ≈ 1147.6
//
//   callGamma = phi / (F×σ×√T) ≈ 0.36797 / 1147.6 ≈ 3.207e−4
//   net gamma ≈ −3.207e−4
//
//   callVega = F×phi×√T ≈ 20000×0.36797×0.28690 ≈ 2112.2
//   net vega ≈ −2112.2
//
//   callTheta = −F×σ×phi / (2×√T×365) ≈ −7.022 per day
//   net theta ≈ 7.022
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCoveredCall — Golden Case 2：Greeks 對照手算', () => {
  const result = calcCoveredCall({
    F, costBasis: COST_BASIS, K, callPremium, daysToExpiry: DAYS, fee: FEE, range,
  })

  it('net delta ≈ 0.6560（tol 0.001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.delta.toNumber() - 0.6560)).toBeLessThan(1e-3)
  })

  it('net gamma ≈ −3.207e−4（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.gamma.toNumber() - (-3.207e-4))).toBeLessThan(1e-4)
  })

  it('net vega ≈ −2111（tol 5.0）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.vega.toNumber() - (-2111))).toBeLessThan(5.0)
  })

  it('net theta ≈ 7.022（tol 0.05）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.theta.toNumber() - 7.022)).toBeLessThan(0.05)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 錯誤情境
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCoveredCall — 錯誤情境', () => {
  it('callPremium 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    // K=18000（深度 ITM Call, F=20000），內在值 = 2000 點；premium=100 → 無解
    const result = calcCoveredCall({
      F: new Decimal(20000),
      costBasis: COST_BASIS,
      K: new Decimal(18000),
      callPremium: new Decimal(100),
      daysToExpiry: DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})
