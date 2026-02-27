import { afterEach, describe, expect, it } from 'vitest'
import { loadStrategyState, saveStrategyState } from '../strategyStorage'

afterEach(() => {
  localStorage.clear()
})

describe('saveStrategyState / loadStrategyState', () => {
  it('returns null when nothing has been saved', () => {
    expect(loadStrategyState('long-call')).toBeNull()
  })

  it('round-trips a plain object', () => {
    const state = { f: 20000, k: 20000, premium: 150, days: 30 }
    saveStrategyState('long-call', state)
    expect(loadStrategyState('long-call')).toEqual(state)
  })

  it('uses the correct namespaced key in localStorage', () => {
    saveStrategyState('long-put', { x: 1 })
    expect(localStorage.getItem('tw-option-analyzer:long-put')).toBe('{"x":1}')
  })

  it('isolates different strategy keys from each other', () => {
    saveStrategyState('long-call', { a: 1 })
    saveStrategyState('long-put', { b: 2 })
    expect(loadStrategyState<{ a: number }>('long-call')).toEqual({ a: 1 })
    expect(loadStrategyState<{ b: number }>('long-put')).toEqual({ b: 2 })
  })

  it('returns null when stored JSON is malformed', () => {
    localStorage.setItem('tw-option-analyzer:long-call', '{bad json')
    expect(loadStrategyState('long-call')).toBeNull()
  })

  it('overwrites a previously saved value', () => {
    saveStrategyState('long-call', { premium: 100 })
    saveStrategyState('long-call', { premium: 200 })
    expect(loadStrategyState<{ premium: number }>('long-call')).toEqual({ premium: 200 })
  })
})
