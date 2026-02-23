import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { OptionType } from '../types'
import { normCdf, priceBlack76 } from '../pricing/black76'

/** 將日曆天數轉為 T（年） */
const toT = (days: number) => new Decimal(days).div(365)

/** 驗證價格在期望值的容許誤差內（單位：指數點） */
function expectPrice(actual: Decimal, expected: number, tol = 2.0) {
  expect(Math.abs(actual.toNumber() - expected)).toBeLessThan(tol)
}

describe('normCdf', () => {
  it('N(0) = 0.5（A&S 近似誤差 < 7.5e-8）', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6)
  })

  it('N(∞) → 1', () => {
    expect(normCdf(8)).toBeCloseTo(1, 6)
  })

  it('N(-∞) → 0', () => {
    expect(normCdf(-8)).toBeCloseTo(0, 6)
  })

  it('N(-x) = 1 - N(x)', () => {
    const x = 1.23
    expect(normCdf(-x)).toBeCloseTo(1 - normCdf(x), 10)
  })
})

describe('priceBlack76 — 已知輸入對照（手算 Black-76，r=0）', () => {
  /**
   * Case 1: ATM call — F=K=20000, T=30d, σ=0.20
   * d1 =  σ√T/2 =  0.02867
   * d2 = -σ√T/2 = -0.02867
   * N(d1)≈0.51143, N(d2)≈0.48857
   * Price = 20000*(0.51143-0.48857) ≈ 457.2
   */
  it('ATM call 價格接近手算結果 (~457)', () => {
    const price = priceBlack76({
      F: new Decimal(20000),
      K: new Decimal(20000),
      T: toT(30),
      sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expectPrice(price, 457.2)
  })

  /**
   * Case 2: OTM call — F=20000, K=21000, T=30d, σ=0.20
   * d1 = -0.82232, d2 = -0.87966
   * N(d1)≈0.20545, N(d2)≈0.18952
   * Price = 20000*0.20545 - 21000*0.18952 ≈ 129.1
   */
  it('OTM call 價格接近手算結果 (~129)', () => {
    const price = priceBlack76({
      F: new Decimal(20000),
      K: new Decimal(21000),
      T: toT(30),
      sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expectPrice(price, 129.1)
  })

  /**
   * Case 3: OTM put — F=20000, K=19000, T=30d, σ=0.20
   * d1 = 0.92328, d2 = 0.86594
   * N(-d2)≈0.19326, N(-d1)≈0.17794
   * Price = 19000*0.19326 - 20000*0.17794 ≈ 113.1
   * (驗算：ITM call = 1113.1，parity: 1113.1 - 1000 = 113.1 ✓)
   */
  it('OTM put 價格接近手算結果 (~113)', () => {
    const price = priceBlack76({
      F: new Decimal(20000),
      K: new Decimal(19000),
      T: toT(30),
      sigma: new Decimal(0.20),
      type: OptionType.PUT,
    })
    expectPrice(price, 113.1)
  })
})

describe('priceBlack76 — Put-call parity (C - P = F - K, r=0)', () => {
  it('ATM: call = put', () => {
    const base = { F: new Decimal(20000), K: new Decimal(20000), T: toT(30), sigma: new Decimal(0.20) }
    const call = priceBlack76({ ...base, type: OptionType.CALL })
    const put  = priceBlack76({ ...base, type: OptionType.PUT })
    expect(call.minus(put).toNumber()).toBeCloseTo(0, 6)
  })

  it('OTM call / ITM put: C - P = F - K = -1000', () => {
    const base = { F: new Decimal(20000), K: new Decimal(21000), T: toT(30), sigma: new Decimal(0.20) }
    const call = priceBlack76({ ...base, type: OptionType.CALL })
    const put  = priceBlack76({ ...base, type: OptionType.PUT })
    expect(call.minus(put).toNumber()).toBeCloseTo(-1000, 4)
  })

  it('ITM call / OTM put: C - P = F - K = +1000', () => {
    const base = { F: new Decimal(20000), K: new Decimal(19000), T: toT(30), sigma: new Decimal(0.20) }
    const call = priceBlack76({ ...base, type: OptionType.CALL })
    const put  = priceBlack76({ ...base, type: OptionType.PUT })
    expect(call.minus(put).toNumber()).toBeCloseTo(1000, 4)
  })
})

describe('priceBlack76 — 到期邊界條件 (T=0)', () => {
  it('ITM call 回傳內在價值 F-K', () => {
    const price = priceBlack76({
      F: new Decimal(20000), K: new Decimal(19000),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expect(price.toNumber()).toBe(1000)
  })

  it('OTM call 回傳 0', () => {
    const price = priceBlack76({
      F: new Decimal(20000), K: new Decimal(21000),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.CALL,
    })
    expect(price.toNumber()).toBe(0)
  })

  it('ITM put 回傳內在價值 K-F', () => {
    const price = priceBlack76({
      F: new Decimal(20000), K: new Decimal(21000),
      T: new Decimal(0), sigma: new Decimal(0.20),
      type: OptionType.PUT,
    })
    expect(price.toNumber()).toBe(1000)
  })
})
