import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { optionPayoff } from '../payoff/optionPayoff'
import { OptionType, PositionSide } from '../types'

const F = (n: number) => new Decimal(n)
const K = new Decimal(20000)

describe('optionPayoff — Long Call（手算 golden case）', () => {
  it('ITM: F=21000, K=20000 → (21000−20000) × 1 × 50 = 50000', () => {
    expect(optionPayoff({ F: F(21000), K, type: OptionType.CALL, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(50000)
  })

  it('ATM: F=20000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(20000), K, type: OptionType.CALL, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(0)
  })

  it('OTM: F=19000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(19000), K, type: OptionType.CALL, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(0)
  })

  it('ITM, contracts=2 → 100000', () => {
    expect(optionPayoff({ F: F(21000), K, type: OptionType.CALL, side: PositionSide.LONG, contracts: 2 }).toNumber()).toBe(100000)
  })
})

describe('optionPayoff — Short Call（手算 golden case）', () => {
  it('ITM: F=21000, K=20000 → −50000', () => {
    expect(optionPayoff({ F: F(21000), K, type: OptionType.CALL, side: PositionSide.SHORT, contracts: 1 }).toNumber()).toBe(-50000)
  })

  it('OTM: F=19000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(19000), K, type: OptionType.CALL, side: PositionSide.SHORT, contracts: 1 }).toNumber()).toBe(0)
  })
})

describe('optionPayoff — Long Put（手算 golden case）', () => {
  it('ITM: F=19000, K=20000 → (20000−19000) × 1 × 50 = 50000', () => {
    expect(optionPayoff({ F: F(19000), K, type: OptionType.PUT, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(50000)
  })

  it('ATM: F=20000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(20000), K, type: OptionType.PUT, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(0)
  })

  it('OTM: F=21000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(21000), K, type: OptionType.PUT, side: PositionSide.LONG, contracts: 1 }).toNumber()).toBe(0)
  })
})

describe('optionPayoff — Short Put（手算 golden case）', () => {
  it('ITM: F=19000, K=20000 → −50000', () => {
    expect(optionPayoff({ F: F(19000), K, type: OptionType.PUT, side: PositionSide.SHORT, contracts: 1 }).toNumber()).toBe(-50000)
  })

  it('OTM: F=21000, K=20000 → 0', () => {
    expect(optionPayoff({ F: F(21000), K, type: OptionType.PUT, side: PositionSide.SHORT, contracts: 1 }).toNumber()).toBe(0)
  })
})
