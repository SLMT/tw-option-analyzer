import { describe, expect, it } from 'vitest'
import {
  CALL_CALENDAR_SPREAD_DEFAULTS,
  isCallCalendarSpreadFormValid,
  validateCallCalendarSpreadForm,
} from '../schema'

describe('CALL_CALENDAR_SPREAD_DEFAULTS', () => {
  it('預設值應通過驗證', () => {
    expect(isCallCalendarSpreadFormValid(CALL_CALENDAR_SPREAD_DEFAULTS)).toBe(true)
  })

  it('預設值欄位應全部存在且為字串', () => {
    const keys = [
      'F_near',
      'F_far',
      'K_near',
      'K_far',
      'nearPremium',
      'farPremium',
      'nearDaysToExpiry',
      'farDaysToExpiry',
      'fee',
      'contracts',
    ] as const
    for (const key of keys) {
      expect(typeof CALL_CALENDAR_SPREAD_DEFAULTS[key]).toBe('string')
    }
  })

  it('預設值 farDaysToExpiry 應大於 nearDaysToExpiry', () => {
    expect(Number(CALL_CALENDAR_SPREAD_DEFAULTS.farDaysToExpiry)).toBeGreaterThan(
      Number(CALL_CALENDAR_SPREAD_DEFAULTS.nearDaysToExpiry),
    )
  })
})

describe('validateCallCalendarSpreadForm', () => {
  it('有效輸入應回傳空錯誤物件', () => {
    const errors = validateCallCalendarSpreadForm({
      F_near: '33285',
      F_far: '33350',
      K_near: '33500',
      K_far: '33500',
      nearPremium: '250',
      farPremium: '450',
      nearDaysToExpiry: '15',
      farDaysToExpiry: '45',
      fee: '25',
      contracts: '1',
    })
    expect(errors).toEqual({})
  })

  it('F_near 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({ ...CALL_CALENDAR_SPREAD_DEFAULTS, F_near: '0' })
    expect(errors.F_near).toBeDefined()
  })

  it('F_near 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      F_near: '-100',
    })
    expect(errors.F_near).toBeDefined()
  })

  it('F_near 為非數字時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      F_near: 'abc',
    })
    expect(errors.F_near).toBeDefined()
  })

  it('F_far 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({ ...CALL_CALENDAR_SPREAD_DEFAULTS, F_far: '0' })
    expect(errors.F_far).toBeDefined()
  })

  it('F_far 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      F_far: '-100',
    })
    expect(errors.F_far).toBeDefined()
  })

  it('K_near 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      K_near: '0',
    })
    expect(errors.K_near).toBeDefined()
  })

  it('K_near 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      K_near: '-500',
    })
    expect(errors.K_near).toBeDefined()
  })

  it('K_far 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({ ...CALL_CALENDAR_SPREAD_DEFAULTS, K_far: '0' })
    expect(errors.K_far).toBeDefined()
  })

  it('K_far 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      K_far: '-500',
    })
    expect(errors.K_far).toBeDefined()
  })

  it('nearPremium 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearPremium: '0',
    })
    expect(errors.nearPremium).toBeDefined()
  })

  it('nearPremium 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearPremium: '-10',
    })
    expect(errors.nearPremium).toBeDefined()
  })

  it('farPremium 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      farPremium: '0',
    })
    expect(errors.farPremium).toBeDefined()
  })

  it('farPremium 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      farPremium: '-10',
    })
    expect(errors.farPremium).toBeDefined()
  })

  it('nearDaysToExpiry 為 0 時應通過（到期日當天）', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '0',
    })
    expect(errors.nearDaysToExpiry).toBeUndefined()
  })

  it('nearDaysToExpiry 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '-1',
    })
    expect(errors.nearDaysToExpiry).toBeDefined()
  })

  it('farDaysToExpiry 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      farDaysToExpiry: '-1',
    })
    expect(errors.farDaysToExpiry).toBeDefined()
  })

  it('farDaysToExpiry 等於 nearDaysToExpiry 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '30',
      farDaysToExpiry: '30',
    })
    expect(errors.farDaysToExpiry).toBeDefined()
  })

  it('farDaysToExpiry 小於 nearDaysToExpiry 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '45',
      farDaysToExpiry: '15',
    })
    expect(errors.farDaysToExpiry).toBeDefined()
  })

  it('farDaysToExpiry 大於 nearDaysToExpiry 時不應有 farDaysToExpiry 錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '15',
      farDaysToExpiry: '45',
    })
    expect(errors.farDaysToExpiry).toBeUndefined()
  })

  it('nearDaysToExpiry 無效時不觸發跨欄 farDaysToExpiry 驗證', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      nearDaysToExpiry: '-1',
      farDaysToExpiry: '15',
    })
    expect(errors.nearDaysToExpiry).toBeDefined()
    // farDaysToExpiry 本身有效，跨欄驗證因 nearDaysToExpiry 無效而跳過
    expect(errors.farDaysToExpiry).toBeUndefined()
  })

  it('fee 為 0 時應通過（手續費可為 0）', () => {
    const errors = validateCallCalendarSpreadForm({ ...CALL_CALENDAR_SPREAD_DEFAULTS, fee: '0' })
    expect(errors.fee).toBeUndefined()
  })

  it('fee 為負數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({ ...CALL_CALENDAR_SPREAD_DEFAULTS, fee: '-1' })
    expect(errors.fee).toBeDefined()
  })

  it('contracts 為 0 時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      contracts: '0',
    })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為小數時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      contracts: '1.5',
    })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為非整數字串時應回傳錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      contracts: 'abc',
    })
    expect(errors.contracts).toBeDefined()
  })

  it('contracts 為 1 時應通過', () => {
    const errors = validateCallCalendarSpreadForm({
      ...CALL_CALENDAR_SPREAD_DEFAULTS,
      contracts: '1',
    })
    expect(errors.contracts).toBeUndefined()
  })

  it('多欄位同時錯誤應分別回傳對應錯誤', () => {
    const errors = validateCallCalendarSpreadForm({
      F_near: '0',
      F_far: '-1',
      K_near: 'abc',
      K_far: '0',
      nearPremium: '-10',
      farPremium: '0',
      nearDaysToExpiry: '-5',
      farDaysToExpiry: '-1',
      fee: '-1',
      contracts: '0',
    })
    expect(errors.F_near).toBeDefined()
    expect(errors.F_far).toBeDefined()
    expect(errors.K_near).toBeDefined()
    expect(errors.K_far).toBeDefined()
    expect(errors.nearPremium).toBeDefined()
    expect(errors.farPremium).toBeDefined()
    expect(errors.nearDaysToExpiry).toBeDefined()
    expect(errors.farDaysToExpiry).toBeDefined()
    expect(errors.fee).toBeDefined()
    expect(errors.contracts).toBeDefined()
  })
})
