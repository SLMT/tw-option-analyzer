import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { OptionType } from '../types'
import { priceBlack76 } from '../pricing/black76'
import { impliedVolBlack76 } from '../pricing/impliedVol'

/** 將日曆天數轉為 T（年） */
const toT = (days: number) => new Decimal(days).div(365)

/** 容許 sigma 誤差 = 0.01%（0.0001） */
const SIGMA_TOL = 1e-4

/**
 * Round-trip 測試：用 priceBlack76 算出 premium，再以 impliedVolBlack76 反推，
 * 確保還原的 sigma 與原始值差距在容許誤差內。
 */
describe('impliedVolBlack76 — round-trip（priceBlack76 → impliedVol）', () => {
  it('ATM call: σ=0.20, F=K=20000, 30d', () => {
    const sigma = 0.20
    const base = { F: new Decimal(20000), K: new Decimal(20000), T: toT(30) }
    const premium = priceBlack76({ ...base, sigma: new Decimal(sigma), type: OptionType.CALL })
    const result = impliedVolBlack76({ ...base, type: OptionType.CALL, premium })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Math.abs(result.value.toNumber() - sigma)).toBeLessThan(SIGMA_TOL)
    }
  })

  it('OTM call: σ=0.20, F=20000, K=21000, 30d', () => {
    const sigma = 0.20
    const base = { F: new Decimal(20000), K: new Decimal(21000), T: toT(30) }
    const premium = priceBlack76({ ...base, sigma: new Decimal(sigma), type: OptionType.CALL })
    const result = impliedVolBlack76({ ...base, type: OptionType.CALL, premium })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Math.abs(result.value.toNumber() - sigma)).toBeLessThan(SIGMA_TOL)
    }
  })

  it('OTM put: σ=0.20, F=20000, K=19000, 30d', () => {
    const sigma = 0.20
    const base = { F: new Decimal(20000), K: new Decimal(19000), T: toT(30) }
    const premium = priceBlack76({ ...base, sigma: new Decimal(sigma), type: OptionType.PUT })
    const result = impliedVolBlack76({ ...base, type: OptionType.PUT, premium })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Math.abs(result.value.toNumber() - sigma)).toBeLessThan(SIGMA_TOL)
    }
  })

  it('高波動率 σ=0.50, OTM put, 60d', () => {
    const sigma = 0.50
    const base = { F: new Decimal(20000), K: new Decimal(18000), T: toT(60) }
    const premium = priceBlack76({ ...base, sigma: new Decimal(sigma), type: OptionType.PUT })
    const result = impliedVolBlack76({ ...base, type: OptionType.PUT, premium })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Math.abs(result.value.toNumber() - sigma)).toBeLessThan(SIGMA_TOL)
    }
  })

  it('低波動率 σ=0.05, ATM put, 7d', () => {
    const sigma = 0.05
    const base = { F: new Decimal(20000), K: new Decimal(20000), T: toT(7) }
    const premium = priceBlack76({ ...base, sigma: new Decimal(sigma), type: OptionType.PUT })
    const result = impliedVolBlack76({ ...base, type: OptionType.PUT, premium })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(Math.abs(result.value.toNumber() - sigma)).toBeLessThan(SIGMA_TOL)
    }
  })
})

describe('impliedVolBlack76 — 輸入驗證錯誤', () => {
  const base = { F: new Decimal(20000), K: new Decimal(20000), T: toT(30), type: OptionType.CALL }

  it('premium = 0 → INVALID_INPUT', () => {
    const result = impliedVolBlack76({ ...base, premium: new Decimal(0) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT')
  })

  it('premium < 0 → INVALID_INPUT', () => {
    const result = impliedVolBlack76({ ...base, premium: new Decimal(-1) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT')
  })

  it('T = 0（已到期）→ INVALID_INPUT', () => {
    const result = impliedVolBlack76({ ...base, T: new Decimal(0), premium: new Decimal(100) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT')
  })

  it('T < 0 → INVALID_INPUT', () => {
    const result = impliedVolBlack76({ ...base, T: new Decimal(-1), premium: new Decimal(100) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('INVALID_INPUT')
  })
})

describe('impliedVolBlack76 — 無解情境', () => {
  it('call premium 遠高於 F（違反上界）→ IMPLIED_VOL_NOT_FOUND', () => {
    // call price <= F（現值），25000 > 20000 → 無法由任何 sigma 產生
    const result = impliedVolBlack76({
      F: new Decimal(20000),
      K: new Decimal(20000),
      T: toT(30),
      type: OptionType.CALL,
      premium: new Decimal(25000),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })

  it('premium 低於內在價值（ITM call，違反下界）→ IMPLIED_VOL_NOT_FOUND', () => {
    // ITM call：F=21000, K=20000，內在價值=1000，給 premium=100 → 無解
    const result = impliedVolBlack76({
      F: new Decimal(21000),
      K: new Decimal(20000),
      T: toT(30),
      type: OptionType.CALL,
      premium: new Decimal(100),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})
