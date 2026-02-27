import TextField, { TextFieldProps } from '@mui/material/TextField'
import Decimal from 'decimal.js'
import { useState } from 'react'

type NumberFieldProps = Omit<TextFieldProps, 'value' | 'onChange' | 'type'> & {
  /** Current numeric value (used only to initialise internal string state) */
  value: Decimal
  onChange: (value: Decimal) => void
  /** Error message shown when input is empty or non-numeric */
  invalidText?: string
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
  value,
  onChange,
  invalidText = '請輸入有效數字',
  helperText,
  ...rest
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
    <TextField
      {...rest}
      value={raw}
      onChange={handleChange}
      error={hasError || rest.error}
      helperText={hasError ? invalidText : helperText}
      inputProps={{ inputMode: 'decimal', ...rest.inputProps }}
    />
  )
}
