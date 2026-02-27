const NAMESPACE = 'tw-option-analyzer'

function storageKey(strategyKey: string): string {
  return `${NAMESPACE}:${strategyKey}`
}

/**
 * Load persisted form state for a strategy.
 * Returns null when the key is absent or the stored value cannot be parsed.
 */
export function loadStrategyState<T>(strategyKey: string): T | null {
  try {
    const raw = localStorage.getItem(storageKey(strategyKey))
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/**
 * Persist form state for a strategy.
 * Silently ignores errors (e.g. storage quota exceeded).
 */
export function saveStrategyState<T>(strategyKey: string, state: T): void {
  try {
    localStorage.setItem(storageKey(strategyKey), JSON.stringify(state))
  } catch {
    // ignore
  }
}
