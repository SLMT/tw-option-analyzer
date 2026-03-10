import { useEffect, useRef, useState } from 'react'
import { loadStrategyState, saveStrategyState } from '../lib/storage/strategyStorage'

const SAVE_DEBOUNCE_MS = 1000

/**
 * Manages form state for a strategy with automatic localStorage persistence.
 *
 * Persistence rules:
 * - Debounced: state is written to localStorage 1000ms after the last setState call.
 * - Immediate: call saveNow() on field blur to write without delay.
 *
 * Initial state is loaded from localStorage; falls back to `defaultState` when
 * nothing has been saved yet.
 */
export function usePersistedStrategyState<T>(strategyKey: string, defaultState: T) {
  const [state, setStateInternal] = useState<T>(() => {
    const saved = loadStrategyState<T>(strategyKey)
    if (saved === null) return defaultState
    // Merge with defaults so newly-added fields are populated even when loading
    // an older persisted state that pre-dates those fields.
    return { ...defaultState, ...saved }
  })

  // Ref tracks the latest state so the debounce timer closure always saves
  // the most recent value, even if called multiple times before the timer fires.
  const latestState = useRef(state)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Clear any pending timer on unmount to avoid saving stale state.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  function setState(value: T | ((prev: T) => T)) {
    // Update React state; also keep latestState ref in sync for the timer closure.
    setStateInternal(prev => {
      const next = typeof value === 'function' ? (value as (p: T) => T)(prev) : value
      latestState.current = next
      return next
    })

    // Restart debounce timer.
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      saveStrategyState(strategyKey, latestState.current)
      timerRef.current = null
    }, SAVE_DEBOUNCE_MS)
  }

  /** Save immediately and cancel any pending debounce timer (call on field blur). */
  function saveNow() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    saveStrategyState(strategyKey, latestState.current)
  }

  return { state, setState, saveNow }
}
