import { describe, expect, it } from 'vitest'
import {
  COVERED_CALL_DEFAULTS,
  isCoveredCallFormValid,
  validateCoveredCallForm,
} from '../schema'

describe('COVERED_CALL_DEFAULTS', () => {
  it('預設值應通過驗證', () => {
    expect(isCoveredCallFormValid(COVERED_CALL_DEFAULTS)).toBe(true)
  })

  it('預設值欄位應全部存在且為字串', () => {
    const keys = ['F', 'costBasis', 'K', 'callPremium', 'daysToExpiry', 'fee', 'contracts'] as const
    for (const key of keys) {
      expect(typeof COVERED_CALL_DEFAULTS[key]).toBe('string')
    }
  })
})

describe('validateCoveredCallForm', () => {
  it('有效輸入應回傳空錯誤物件', () => {
    const errors = validateCoveredCallForm({
      F: '33285',
      costBasis: '33000',
      K: '33500',
      callPremium: '300',
      daysToExpiry: '30',
      fee: '25',
      contracts: '1',
    })
    expect(errors).toEqual({})
  })

  it('F 為 0 時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, F: '0' })
    expect(errors.F).toBeDefined()
  })

  it('F 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, F: '-100' })
    expect(errors.F).toBeDefined()
  })

  it('F 為非數字時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, F: 'abc' })
    expect(errors.F).toBeDefined()
  })

  it('costBasis 為 0 時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, costBasis: '0' })
    expect(errors.costBasis).toBeDefined()
  })

  it('costBasis 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, costBasis: '-100' })
    expect(errors.costBasis).toBeDefined()
  })

  it('K 為 0 時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, K: '0' })
    expect(errors.K).toBeDefined()
  })

  it('K 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, K: '-500' })
    expect(errors.K).toBeDefined()
  })

  it('callPremium 為 0 時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, callPremium: '0' })
    expect(errors.callPremium).toBeDefined()
  })

  it('callPremium 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, callPremium: '-10' })
    expect(errors.callPremium).toBeDefined()
  })

  it('daysToExpiry 為 0 時應通過（到期日當天）', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, daysToExpiry: '0' })
    expect(errors.daysToExpiry).toBeUndefined()
  })

  it('daysToExpiry 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, daysToExpiry: '-1' })
    expect(errors.daysToExpiry).toBeDefined()
  })

  it('fee 為 0 時應通過（手續費可為 0）', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, fee: '0' })
    expect(errors.fee).toBeUndefined()
  })

  it('fee 為負數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, fee: '-1' })
    expect(errors.fee).toBeDefined()
  })

  it('contracts 為 0 時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, contracts: '0' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為小數時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, contracts: '1.5' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為非整數字串時應回傳錯誤', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, contracts: 'abc' })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為 1 時應通過', () => {
    const errors = validateCoveredCallForm({ ...COVERED_CALL_DEFAULTS, contracts: '1' })
    expect(errors.contracts).toBeUndefined()
  })

  it('多欄位同時錯誤應分別回傳對應錯誤', () => {
    const errors = validateCoveredCallForm({
      F: '0',
      costBasis: '-100',
      K: '0',
      callPremium: 'abc',
      daysToExpiry: '-5',
      fee: '-1',
      contracts: '0',
    })
    expect(errors.F).toBeDefined()
    expect(errors.costBasis).toBeDefined()
    expect(errors.K).toBeDefined()
    expect(errors.callPremium).toBeDefined()
    expect(errors.daysToExpiry).toBeDefined()
    expect(errors.fee).toBeDefined()
    expect(errors.contracts).toBeDefined()
  })
})
