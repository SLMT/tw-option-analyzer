import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadStrategyState } from '../../lib/storage/strategyStorage'
import { usePersistedStrategyState } from '../usePersistedStrategyState'

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('usePersistedStrategyState', () => {
  it('initialises with defaultState when nothing is stored', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    expect(result.current.state).toEqual({ premium: 100 })
  })

  it('initialises from localStorage when a value was previously saved', () => {
    localStorage.setItem('tw-option-analyzer:long-call', JSON.stringify({ premium: 200 }))
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    expect(result.current.state).toEqual({ premium: 200 })
  })

  it('setState updates state immediately', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 150 }))
    expect(result.current.state).toEqual({ premium: 150 })
  })

  it('setState accepts a functional updater', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { count: 1 }),
    )
    act(() => result.current.setState(prev => ({ count: prev.count + 1 })))
    expect(result.current.state).toEqual({ count: 2 })
  })

  it('does not write to localStorage before the debounce period elapses', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 150 }))
    // 999ms — timer has not fired yet
    act(() => vi.advanceTimersByTime(999))
    expect(loadStrategyState('long-call')).toBeNull()
  })

  it('writes to localStorage after 1000ms of inactivity', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 150 }))
    act(() => vi.advanceTimersByTime(1000))
    expect(loadStrategyState('long-call')).toEqual({ premium: 150 })
  })

  it('resets the debounce timer on rapid successive calls, saving only the latest value', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 150 }))
    act(() => vi.advanceTimersByTime(500))
    act(() => result.current.setState({ premium: 200 }))
    act(() => vi.advanceTimersByTime(999))
    // Only 500+999 ms since second call — should not have saved yet
    expect(loadStrategyState('long-call')).toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(loadStrategyState('long-call')).toEqual({ premium: 200 })
  })

  it('saveNow writes immediately without waiting for the timer', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 300 }))
    // Timer has not fired
    act(() => result.current.saveNow())
    expect(loadStrategyState('long-call')).toEqual({ premium: 300 })
  })

  it('saveNow cancels the pending debounce timer', () => {
    const { result } = renderHook(() =>
      usePersistedStrategyState('long-call', { premium: 100 }),
    )
    act(() => result.current.setState({ premium: 300 }))
    act(() => result.current.saveNow())
    // Advance past the original debounce period — no duplicate writes
    act(() => vi.advanceTimersByTime(1000))
    expect(loadStrategyState('long-call')).toEqual({ premium: 300 })
  })
})
