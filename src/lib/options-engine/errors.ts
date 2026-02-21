// ---- Error model for the options engine ----

/** All error codes the engine can produce */
export type EngineErrorCode = 'IMPLIED_VOL_NOT_FOUND' | 'INVALID_INPUT'

/**
 * Discriminated union of engine errors.
 * Use `switch (error.code)` for exhaustive handling.
 */
export type EngineError =
  | { readonly code: 'IMPLIED_VOL_NOT_FOUND'; readonly message: string }
  | { readonly code: 'INVALID_INPUT'; readonly message: string; readonly field?: string }

// ---- Result type ----

/**
 * Either a successful value or an EngineError.
 * Mirrors the pattern used throughout the engine (e.g. IV solver).
 */
export type EngineResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: EngineError }

// ---- Factory helpers ----

export function impliedVolNotFound(
  message = '無法解出 Implied Volatility，請確認輸入的權利金是否合理',
): EngineError {
  return { code: 'IMPLIED_VOL_NOT_FOUND', message }
}

export function invalidInput(message: string, field?: string): EngineError {
  return { code: 'INVALID_INPUT', message, field }
}

export function ok<T>(value: T): EngineResult<T> {
  return { ok: true, value }
}

export function err(error: EngineError): EngineResult<never> {
  return { ok: false, error }
}
