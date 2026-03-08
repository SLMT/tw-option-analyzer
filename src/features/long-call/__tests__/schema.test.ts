import { describe, expect, it } from 'vitest'
import {
  isLongCallFormValid,
  LONG_CALL_DEFAULTS,
  validateLongCallForm,
} from '../schema'

describe('LONG_CALL_DEFAULTS', () => {
  it('預設值應通過驗證', () => {
    expect(isLongCallFormValid(LONG_CALL_DEFAULTS)).toBe(true)
  })

  it('預設值欄位應全部存在且為字串', () => {
    const keys = ['F', 'K', 'premium', 'daysToExpiry', 'fee', 'contracts'] as const
    for (const key of keys) {
      expect(typeof LONG_CALL_DEFAULTS[key]).toBe('string')
    }
  })
})

describe('validateLongCallForm', () => {
  it('有效輸入應回傳空錯誤物件', () => {
    const errors = validateLongCallForm({
      F: '22000',
      K: '22000',
      premium: '200',
      daysToExpiry: '30',
      fee: '25',
      contracts: '1',
    })
    expect(errors).toEqual({})
  })

  it('F 為 0 時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, F: '0' })
    expect(errors.F).toBeDefined()
  })

  it('F 為負數時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, F: '-1' })
    expect(errors.F).toBeDefined()
  })

  it('K 為空字串時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, K: '' })
    expect(errors.K).toBeDefined()
  })

  it('premium 為 0 時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, premium: '0' })
    expect(errors.premium).toBeDefined()
  })

  it('daysToExpiry 為負數時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, daysToExpiry: '-1' })
    expect(errors.daysToExpiry).toBeDefined()
  })

  it('daysToExpiry 為非整數時應通過（引擎支援小數天）', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, daysToExpiry: '1.5' })
    expect(errors.daysToExpiry).toBeUndefined()
  })

  it('daysToExpiry 為 0 時應通過（到期日當天）', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, daysToExpiry: '0' })
    expect(errors.daysToExpiry).toBeUndefined()
  })

  it('fee 為 0 時應通過（手續費可為 0）', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, fee: '0' })
    expect(errors.fee).toBeUndefined()
  })

  it('fee 為負數時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, fee: '-1' })
    expect(errors.fee).toBeDefined()
  })

  it('contracts 為 0 時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, contracts: '0' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為非整數字串時應回傳錯誤', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, contracts: 'abc' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為 1 時應通過', () => {
    const errors = validateLongCallForm({ ...LONG_CALL_DEFAULTS, contracts: '1' })
    expect(errors.contracts).toBeUndefined()
  })

  it('多欄位同時錯誤應分別回傳對應錯誤', () => {
    const errors = validateLongCallForm({
      F: '0',
      K: '-100',
      premium: 'abc',
      daysToExpiry: '-5',
      fee: '-1',
      contracts: '0',
    })
    expect(errors.F).toBeDefined()
    expect(errors.K).toBeDefined()
    expect(errors.premium).toBeDefined()
    expect(errors.daysToExpiry).toBeDefined()
    expect(errors.fee).toBeDefined()
    expect(errors.contracts).toBeDefined()
  })
})
