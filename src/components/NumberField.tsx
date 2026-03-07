import Decimal from 'decimal.js'
import { useState } from 'react'

interface NumberFieldProps {
  label: string
  value: Decimal
  onChange: (value: Decimal) => void
  onBlur?: () => void
  invalidText?: string
  className?: string
}

/**
 * Decimal-aware text field.
 *
 * Internal string state lets users type partial input (e.g. "1.") without
 * prematurely rejecting it.  onChange fires only when the raw string parses
 * to a valid Decimal.
 *
 * To reset internal state from outside (e.g. after loading from storage),
 * change the component's `key` prop — React will remount it with the new
 * initial value.
 */
export default function NumberField({
  label,
  value,
  onChange,
  onBlur,
  invalidText = '請輸入有效數字',
  className,
}: NumberFieldProps) {
  const [raw, setRaw] = useState(() => value.toString())
  const [hasError, setHasError] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const str = e.target.value
    setRaw(str)

    if (str === '' || str === '-') {
      setHasError(true)
      return
    }

    try {
      const d = new Decimal(str)
      setHasError(false)
      onChange(d)
    } catch {
      setHasError(true)
    }
  }

  return (
    <div className={className}>
      <label className="block text-sm text-slate-500 uppercase font-bold mb-1">
        {label}
      </label>
      <input
        type="text"
        inputMode="decimal"
        value={raw}
        onChange={handleChange}
        onBlur={onBlur}
        className={[
          'w-full bg-slate-900 rounded-md py-1.5 px-3 text-base text-white font-mono outline-none transition-colors',
          hasError
            ? 'border border-rose-500 focus:border-rose-400'
            : 'border border-slate-700 focus:border-slate-500',
        ].join(' ')}
      />
      {hasError && (
        <p className="text-[10px] text-rose-400 mt-1">{invalidText}</p>
      )}
    </div>
  )
}
