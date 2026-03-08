import { describe, expect, it } from 'vitest'
import {
  BULL_CALL_SPREAD_DEFAULTS,
  isBullCallSpreadFormValid,
  validateBullCallSpreadForm,
} from '../schema'

describe('BULL_CALL_SPREAD_DEFAULTS', () => {
  it('預設值應通過驗證', () => {
    expect(isBullCallSpreadFormValid(BULL_CALL_SPREAD_DEFAULTS)).toBe(true)
  })

  it('預設值欄位應全部存在且為字串', () => {
    const keys = ['F', 'K1', 'K2', 'premium1', 'premium2', 'daysToExpiry', 'fee', 'contracts'] as const
    for (const key of keys) {
      expect(typeof BULL_CALL_SPREAD_DEFAULTS[key]).toBe('string')
    }
  })

  it('預設值 K2 應大於 K1', () => {
    expect(Number(BULL_CALL_SPREAD_DEFAULTS.K2)).toBeGreaterThan(
      Number(BULL_CALL_SPREAD_DEFAULTS.K1),
    )
  })
})

describe('validateBullCallSpreadForm', () => {
  it('有效輸入應回傳空錯誤物件', () => {
    const errors = validateBullCallSpreadForm({
      F: '22000',
      K1: '22000',
      K2: '22500',
      premium1: '300',
      premium2: '100',
      daysToExpiry: '30',
      fee: '25',
      contracts: '1',
    })
    expect(errors).toEqual({})
  })

  it('F 為 0 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, F: '0' })
    expect(errors.F).toBeDefined()
  })

  it('K1 為負數時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, K1: '-100' })
    expect(errors.K1).toBeDefined()
  })

  it('K2 為 0 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, K2: '0' })
    expect(errors.K2).toBeDefined()
  })

  it('K2 等於 K1 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({
      ...BULL_CALL_SPREAD_DEFAULTS,
      K1: '33000',
      K2: '33000',
    })
    expect(errors.K2).toBeDefined()
  })

  it('K2 小於 K1 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({
      ...BULL_CALL_SPREAD_DEFAULTS,
      K1: '33500',
      K2: '33000',
    })
    expect(errors.K2).toBeDefined()
  })

  it('K2 大於 K1 時不應有 K2 錯誤', () => {
    const errors = validateBullCallSpreadForm({
      ...BULL_CALL_SPREAD_DEFAULTS,
      K1: '33000',
      K2: '33500',
    })
    expect(errors.K2).toBeUndefined()
  })

  it('premium1 為 0 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, premium1: '0' })
    expect(errors.premium1).toBeDefined()
  })

  it('premium2 為 0 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, premium2: '0' })
    expect(errors.premium2).toBeDefined()
  })

  it('daysToExpiry 為 0 時應通過（到期日當天）', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, daysToExpiry: '0' })
    expect(errors.daysToExpiry).toBeUndefined()
  })

  it('daysToExpiry 為負數時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({
      ...BULL_CALL_SPREAD_DEFAULTS,
      daysToExpiry: '-1',
    })
    expect(errors.daysToExpiry).toBeDefined()
  })

  it('fee 為 0 時應通過（手續費可為 0）', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, fee: '0' })
    expect(errors.fee).toBeUndefined()
  })

  it('fee 為負數時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, fee: '-1' })
    expect(errors.fee).toBeDefined()
  })

  it('K1 無效時不觸發 K2 > K1 的跨欄驗證', () => {
    const errors = validateBullCallSpreadForm({
      ...BULL_CALL_SPREAD_DEFAULTS,
      K1: 'abc',
      K2: '33000',
    })
    expect(errors.K1).toBeDefined()
    // K2 本身有效，跨欄驗證因 K1 無效而跳過
    expect(errors.K2).toBeUndefined()
  })

  it('contracts 為 0 時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, contracts: '0' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為非整數字串時應回傳錯誤', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, contracts: 'abc' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為 1 時應通過', () => {
    const errors = validateBullCallSpreadForm({ ...BULL_CALL_SPREAD_DEFAULTS, contracts: '1' })
    expect(errors.contracts).toBeUndefined()
  })

  it('多欄位同時錯誤應分別回傳對應錯誤', () => {
    const errors = validateBullCallSpreadForm({
      F: '0',
      K1: '-100',
      K2: '-50',
      premium1: 'abc',
      premium2: '-1',
      daysToExpiry: '-5',
      fee: '-1',
      contracts: '0',
    })
    expect(errors.F).toBeDefined()
    expect(errors.K1).toBeDefined()
    expect(errors.K2).toBeDefined()
    expect(errors.premium1).toBeDefined()
    expect(errors.premium2).toBeDefined()
    expect(errors.daysToExpiry).toBeDefined()
    expect(errors.fee).toBeDefined()
    expect(errors.contracts).toBeDefined()
  })
})
