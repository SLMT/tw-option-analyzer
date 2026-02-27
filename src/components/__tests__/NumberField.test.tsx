import { render, screen, fireEvent } from '@testing-library/react'
import Decimal from 'decimal.js'
import { describe, expect, it, vi } from 'vitest'
import NumberField from '../NumberField'

function setup(value: Decimal, onChange = vi.fn()) {
  render(<NumberField label="Test" value={value} onChange={onChange} />)
  return { input: screen.getByRole('textbox'), onChange }
}

describe('NumberField', () => {
  it('renders with the initial value', () => {
    const { input } = setup(new Decimal('123.45'))
    expect(input).toHaveValue('123.45')
  })

  it('calls onChange with a Decimal when input is valid', () => {
    const onChange = vi.fn()
    const { input } = setup(new Decimal('0'), onChange)
    fireEvent.change(input, { target: { value: '42.5' } })
    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange.mock.calls[0][0]).toBeInstanceOf(Decimal)
    expect(onChange.mock.calls[0][0].toString()).toBe('42.5')
  })

  it('shows error and does not call onChange when input is empty', () => {
    const onChange = vi.fn()
    const { input } = setup(new Decimal('100'), onChange)
    fireEvent.change(input, { target: { value: '' } })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('請輸入有效數字')).toBeInTheDocument()
  })

  it('shows error and does not call onChange when input is non-numeric', () => {
    const onChange = vi.fn()
    const { input } = setup(new Decimal('100'), onChange)
    fireEvent.change(input, { target: { value: 'abc' } })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('請輸入有效數字')).toBeInTheDocument()
  })

  it('shows error for lone minus sign (partial input)', () => {
    const onChange = vi.fn()
    const { input } = setup(new Decimal('0'), onChange)
    fireEvent.change(input, { target: { value: '-' } })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('請輸入有效數字')).toBeInTheDocument()
  })

  it('accepts a custom invalidText message', () => {
    const onChange = vi.fn()
    render(
      <NumberField
        label="Test"
        value={new Decimal('0')}
        onChange={onChange}
        invalidText="Invalid number"
      />,
    )
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByText('Invalid number')).toBeInTheDocument()
  })

  it('does not throw on extreme values', () => {
    const onChange = vi.fn()
    const { input } = setup(new Decimal('0'), onChange)
    expect(() => {
      fireEvent.change(input, { target: { value: '1e308' } })
    }).not.toThrow()
  })
})
