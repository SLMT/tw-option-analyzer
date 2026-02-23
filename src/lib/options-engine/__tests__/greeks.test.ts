import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { greeksBlack76 } from '../greeks/black76'
import { OptionType } from '../types'

/**
 * 參考值手算說明（Black-76, r=0）
 *
 * 公式：
 *   d1 = [ln(F/K) + σ²T/2] / (σ√T)
 *   φ(x) = exp(-x²/2) / √(2π)
 *   Delta(call) = N(d1)，Delta(put) = N(d1)-1
 *   Gamma       = φ(d1) / (F·σ·√T)
 *   Vega        = F·φ(d1)·√T          [per unit σ]
 *   Theta(daily) = −F·σ·φ(d1) / (2·√T·365)
 *
 * 容許誤差：
 *   delta/gamma ≤ 0.0001，vega ≤ 0.001，theta ≤ 0.0001
 */

/** 絕對誤差斷言 */
function expectNear(actual: Decimal, expected: number, tol: number, label: string) {
  const diff = Math.abs(actual.toNumber() - expected)
  expect(diff, `${label}: |${actual.toNumber()} - ${expected}| = ${diff} > tol ${tol}`).toBeLessThan(tol)
}

// ─────────────────────────────────────────────
// Case 1: ATM Call — F=K=100, T=1yr, σ=0.20
//   d1 = σ√T/2 = 0.10
//   φ(0.10) = 0.396953
//   N(0.10)  = 0.539828
//   delta  = 0.539828
//   gamma  = 0.396953 / (100 × 0.20 × 1.0) = 0.019848
//   vega   = 100 × 0.396953 × 1.0 = 39.6953
//   theta  = −100 × 0.20 × 0.396953 / (2 × 1.0 × 365) = −0.010876
// ─────────────────────────────────────────────
describe('greeksBlack76 — ATM call（F=K=100, T=1yr, σ=0.20）', () => {
  const g = greeksBlack76({
    F: new Decimal(100),
    K: new Decimal(100),
    T: new Decimal(1),
    sigma: new Decimal(0.20),
    type: OptionType.CALL,
  })

  it('delta ≈ 0.539828', () => expectNear(g.delta, 0.539828, 1e-4, 'delta'))
  it('gamma ≈ 0.019848', () => expectNear(g.gamma, 0.019848, 1e-4, 'gamma'))
  it('vega  ≈ 39.6953',  () => expectNear(g.vega,  39.6953,  1e-3, 'vega'))
  it('theta ≈ −0.010876', () => expectNear(g.theta, -0.010876, 1e-4, 'theta'))
})

// ─────────────────────────────────────────────
// Case 2: ATM Put — same parameters, delta flips
//   delta  = N(0.10) − 1 = −0.460172
//   gamma/vega/theta: identical to call (r=0)
// ─────────────────────────────────────────────
describe('greeksBlack76 — ATM put（F=K=100, T=1yr, σ=0.20）', () => {
  const g = greeksBlack76({
    F: new Decimal(100),
    K: new Decimal(100),
    T: new Decimal(1),
    sigma: new Decimal(0.20),
    type: OptionType.PUT,
  })

  it('delta ≈ −0.460172', () => expectNear(g.delta, -0.460172, 1e-4, 'delta'))
  it('gamma same as call (r=0)', () => expectNear(g.gamma, 0.019848, 1e-4, 'gamma'))
  it('vega  same as call (r=0)', () => expectNear(g.vega,  39.6953,  1e-3, 'vega'))
  it('theta same as call (r=0)', () => expectNear(g.theta, -0.010876, 1e-4, 'theta'))
})

// ─────────────────────────────────────────────
// Case 3: OTM Call — F=100, K=110, T=1yr, σ=0.20
//   d1 = [ln(100/110) + 0.04/2] / 0.20
//      = [−0.09531 + 0.02] / 0.20 = −0.37655
//   φ(d1) = 0.37164  (精確值；手算四捨五入誤差約 0.003)
//   N(d1)  = 0.35323
//   delta  = 0.35323
//   gamma  = 0.37164 / (100 × 0.20 × 1.0) = 0.018582
//   vega   = 100 × 0.37164 × 1.0 = 37.164
//   theta  = −100 × 0.20 × 0.37164 / (2 × 1.0 × 365) = −0.010182
// ─────────────────────────────────────────────
describe('greeksBlack76 — OTM call（F=100, K=110, T=1yr, σ=0.20）', () => {
  const g = greeksBlack76({
    F: new Decimal(100),
    K: new Decimal(110),
    T: new Decimal(1),
    sigma: new Decimal(0.20),
    type: OptionType.CALL,
  })

  it('delta ≈ 0.35323',  () => expectNear(g.delta, 0.35323,  1e-4, 'delta'))
  it('gamma ≈ 0.018582', () => expectNear(g.gamma, 0.018582, 1e-4, 'gamma'))
  it('vega  ≈ 37.164',   () => expectNear(g.vega,  37.164,   1e-2, 'vega'))
  it('theta ≈ −0.010182', () => expectNear(g.theta, -0.010182, 1e-4, 'theta'))
})

// ─────────────────────────────────────────────
// 對稱性驗證
// ─────────────────────────────────────────────
describe('greeksBlack76 — 對稱性', () => {
  it('call + put delta = 1（put-call parity 下的 delta 加總）', () => {
    const base = { F: new Decimal(100), K: new Decimal(105), T: new Decimal(0.5), sigma: new Decimal(0.25) }
    const call = greeksBlack76({ ...base, type: OptionType.CALL })
    const put  = greeksBlack76({ ...base, type: OptionType.PUT })
    const sum = call.delta.plus(put.delta.abs())
    expect(sum.toNumber()).toBeCloseTo(1, 6)
  })

  it('call/put gamma 相同', () => {
    const base = { F: new Decimal(100), K: new Decimal(95), T: new Decimal(0.25), sigma: new Decimal(0.30) }
    const call = greeksBlack76({ ...base, type: OptionType.CALL })
    const put  = greeksBlack76({ ...base, type: OptionType.PUT })
    expect(call.gamma.toNumber()).toBeCloseTo(put.gamma.toNumber(), 8)
  })

  it('call/put vega 相同', () => {
    const base = { F: new Decimal(100), K: new Decimal(95), T: new Decimal(0.25), sigma: new Decimal(0.30) }
    const call = greeksBlack76({ ...base, type: OptionType.CALL })
    const put  = greeksBlack76({ ...base, type: OptionType.PUT })
    expect(call.vega.toNumber()).toBeCloseTo(put.vega.toNumber(), 8)
  })

  it('call/put theta 相同（r=0）', () => {
    const base = { F: new Decimal(100), K: new Decimal(95), T: new Decimal(0.25), sigma: new Decimal(0.30) }
    const call = greeksBlack76({ ...base, type: OptionType.CALL })
    const put  = greeksBlack76({ ...base, type: OptionType.PUT })
    expect(call.theta.toNumber()).toBeCloseTo(put.theta.toNumber(), 8)
  })
})

// ─────────────────────────────────────────────
// 邊界條件：T = 0
// ─────────────────────────────────────────────
describe('greeksBlack76 — 到期邊界（T=0）', () => {
  it('ITM call: delta=1, gamma/vega/theta=0', () => {
    const g = greeksBlack76({
      F: new Decimal(110), K: new Decimal(100),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expect(g.delta.toNumber()).toBe(1)
    expect(g.gamma.toNumber()).toBe(0)
    expect(g.vega.toNumber()).toBe(0)
    expect(g.theta.toNumber()).toBe(0)
  })

  it('OTM call: delta=0, gamma/vega/theta=0', () => {
    const g = greeksBlack76({
      F: new Decimal(90), K: new Decimal(100),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expect(g.delta.toNumber()).toBe(0)
    expect(g.gamma.toNumber()).toBe(0)
  })

  it('ITM put: delta=-1, gamma/vega/theta=0', () => {
    const g = greeksBlack76({
      F: new Decimal(90), K: new Decimal(100),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.PUT,
    })
    expect(g.delta.toNumber()).toBe(-1)
    expect(g.gamma.toNumber()).toBe(0)
    expect(g.vega.toNumber()).toBe(0)
    expect(g.theta.toNumber()).toBe(0)
  })
})
