import { describe, expect, it } from 'vitest'
import {
  err,
  impliedVolNotFound,
  invalidInput,
  ok,
  type EngineError,
  type EngineResult,
} from '../errors'

describe('EngineError factories', () => {
  it('impliedVolNotFound 產生正確的 code', () => {
    const error = impliedVolNotFound()
    expect(error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })

  it('impliedVolNotFound 使用自訂訊息', () => {
    const error = impliedVolNotFound('custom message')
    expect(error.message).toBe('custom message')
  })

  it('invalidInput 產生正確的 code 與 message', () => {
    const error = invalidInput('數值必須為正數', 'premium')
    expect(error.code).toBe('INVALID_INPUT')
    expect(error.message).toBe('數值必須為正數')
  })

  it('invalidInput 帶有 field 欄位', () => {
    const error = invalidInput('數值必須為正數', 'premium')
    if (error.code === 'INVALID_INPUT') {
      expect(error.field).toBe('premium')
    }
  })

  it('invalidInput 不帶 field 時 field 為 undefined', () => {
    const error = invalidInput('無效輸入')
    if (error.code === 'INVALID_INPUT') {
      expect(error.field).toBeUndefined()
    }
  })
})

describe('EngineResult helpers', () => {
  it('ok 包裝成功值', () => {
    const result: EngineResult<number> = ok(42)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value).toBe(42)
    }
  })

  it('err 包裝錯誤', () => {
    const error: EngineError = impliedVolNotFound()
    const result: EngineResult<number> = err(error)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
    }
  })
})
