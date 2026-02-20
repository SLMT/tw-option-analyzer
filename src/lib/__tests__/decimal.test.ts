import { describe, it, expect } from 'vitest'
import Decimal from 'decimal.js'
import { toDecimal, round2, fmt2 } from '../decimal'

describe('toDecimal', () => {
  it('converts a number', () => {
    expect(toDecimal(1.5).equals(new Decimal('1.5'))).toBe(true)
  })

  it('converts a string', () => {
    expect(toDecimal('3.14').equals(new Decimal('3.14'))).toBe(true)
  })

  it('passes through a Decimal unchanged', () => {
    const d = new Decimal('2.71828')
    expect(toDecimal(d).equals(d)).toBe(true)
  })
})

describe('round2 — ROUND_HALF_UP', () => {
  it('rounds down when below .005', () => {
    expect(round2(toDecimal('1.004')).equals(new Decimal('1.00'))).toBe(true)
  })

  it('rounds up when at .005', () => {
    expect(round2(toDecimal('1.005')).equals(new Decimal('1.01'))).toBe(true)
  })

  it('rounds up when above .005', () => {
    expect(round2(toDecimal('1.006')).equals(new Decimal('1.01'))).toBe(true)
  })

  it('rounds away from zero for negative values', () => {
    expect(round2(toDecimal('-1.005')).equals(new Decimal('-1.01'))).toBe(true)
  })
})

describe('fmt2', () => {
  it('formats an integer with two decimal places', () => {
    expect(fmt2(toDecimal(1))).toBe('1.00')
  })

  it('formats a value with one decimal place', () => {
    expect(fmt2(toDecimal('1.5'))).toBe('1.50')
  })

  it('rounds and formats correctly', () => {
    expect(fmt2(toDecimal('1.005'))).toBe('1.01')
  })
})
