import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { generatePnlCurves } from '../strategies/common/pnlCurve'
import { OptionType, PositionSide, type MarketInputs } from '../types'

const POINT_VALUE = TAIFEX_POINT_VALUE.toNumber()

/** 計算單一腳位的入場交易稅（TWD） */
function entryTax(premium: Decimal, contracts: number): Decimal {
  return premium.mul(contracts).mul(TAIFEX_POINT_VALUE).mul(TAIFEX_OPTIONS_TAX_RATE)
}

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
// ──────────────────────────────────────────────────────────────────────────────

const F0 = new Decimal(18000)
const K = new Decimal(18000)
const SIGMA = new Decimal(0.20)
const DAYS = 30
const FEE = new Decimal(50) // TWD per contract, one-way

const entryPremium = priceBlack76({
  F: F0,
  K,
  T: new Decimal(DAYS).div(365),
  sigma: SIGMA,
  type: OptionType.CALL,
})

const longCallMarket: MarketInputs = {
  F: F0,
  daysToExpiry: DAYS,
  fee: FEE,
  legs: [
    {
      type: OptionType.CALL,
      side: PositionSide.LONG,
      K,
      premium: entryPremium,
      contracts: 1,
    },
  ],
}

// ──────────────────────────────────────────────────────────────────────────────
// 測試：Long Call，小範圍 3 點（F: 17000 / 18000 / 19000，step: 1000）
// ──────────────────────────────────────────────────────────────────────────────

describe('generatePnlCurves — Long Call 小範圍 3 點', () => {
  const range = {
    min: new Decimal(17000),
    max: new Decimal(19000),
    step: new Decimal(1000),
  }
  const result = generatePnlCurves({ market: longCallMarket, sigmas: [SIGMA], range })
  const tax = entryTax(entryPremium, 1)

  it('生成 3 個 current 曲線資料點', () => {
    expect(result.curves.current).toHaveLength(3)
  })

  it('生成 3 個 expiry 曲線資料點', () => {
    expect(result.curves.expiry).toHaveLength(3)
  })

  it('到期曲線：F=17000（OTM）— P&L = −entryPremium×50 − tax − fee', () => {
    // intrinsic = 0；P&L = (0 − entryPremium) * 50 − tax − fee
    const expected = entryPremium.neg().mul(POINT_VALUE).minus(tax).minus(FEE).toNumber()
    expect(result.curves.expiry[0].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('到期曲線：F=18000（ATM）— P&L = −entryPremium×50 − tax − fee', () => {
    // intrinsic = 0（ATM 到期無內在價值）
    const expected = entryPremium.neg().mul(POINT_VALUE).minus(tax).minus(FEE).toNumber()
    expect(result.curves.expiry[1].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('到期曲線：F=19000（ITM 1000 點）— P&L = (1000 − entryPremium)×50 − tax − fee', () => {
    // intrinsic = 1000
    const expected = new Decimal(1000).minus(entryPremium).mul(POINT_VALUE).minus(tax).minus(FEE).toNumber()
    expect(result.curves.expiry[2].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('目前曲線：F=18000、與入場條件相同 → P&L = −tax − fee', () => {
    // 理論價格 = 入場價格，P&L = 0 − tax − fee
    const expected = tax.plus(FEE).neg().toNumber()
    expect(result.curves.current[1].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('損益平衡點恰好 1 個（到期曲線 18000→19000 段跨越 0）', () => {
    expect(result.breakevens).toHaveLength(1)
  })

  it('損益平衡點 ≈ K + entryPremium×(1 + TAX_RATE) + fee/POINT_VALUE', () => {
    // 解析解：(F − K) × 50 − entryPremium × 50 − tax − fee = 0
    //   tax = entryPremium × 50 × 0.001
    //  → F = K + entryPremium × (1 + 0.001) + fee/50
    const expected = K
      .plus(entryPremium.mul(new Decimal(1).plus(TAIFEX_OPTIONS_TAX_RATE)))
      .plus(FEE.div(POINT_VALUE))
      .toNumber()
    expect(result.breakevens[0].toNumber()).toBeCloseTo(expected, 2)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 測試：currentDays 覆寫（slider 情境）
// ──────────────────────────────────────────────────────────────────────────────

describe('generatePnlCurves — currentDays 覆寫', () => {
  it('currentDays=0 時，current 曲線應與 expiry 曲線相同', () => {
    const range = {
      min: new Decimal(17000),
      max: new Decimal(19000),
      step: new Decimal(1000),
    }
    const result = generatePnlCurves({
      market: longCallMarket,
      sigmas: [SIGMA],
      range,
      currentDays: 0,
    })

    for (let i = 0; i < result.curves.current.length; i++) {
      expect(result.curves.current[i].pnl.toNumber()).toBeCloseTo(
        result.curves.expiry[i].pnl.toNumber(),
        6,
      )
    }
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 測試：多腳位（Long Call + Short Call，Bull Call Spread 簡化版）
// ──────────────────────────────────────────────────────────────────────────────

describe('generatePnlCurves — Bull Call Spread（K1=18000 買入，K2=19000 賣出）', () => {
  const K2 = new Decimal(19000)
  const sigma2 = SIGMA // 簡化：使用相同 sigma

  const entryPremium2 = priceBlack76({
    F: F0,
    K: K2,
    T: new Decimal(DAYS).div(365),
    sigma: sigma2,
    type: OptionType.CALL,
  })

  const spreadMarket: MarketInputs = {
    F: F0,
    daysToExpiry: DAYS,
    fee: FEE,
    legs: [
      {
        type: OptionType.CALL,
        side: PositionSide.LONG,
        K,
        premium: entryPremium,
        contracts: 1,
      },
      {
        type: OptionType.CALL,
        side: PositionSide.SHORT,
        K: K2,
        premium: entryPremium2,
        contracts: 1,
      },
    ],
  }

  const range = {
    min: new Decimal(16000),
    max: new Decimal(21000),
    step: new Decimal(1000),
  }
  const result = generatePnlCurves({
    market: spreadMarket,
    sigmas: [SIGMA, sigma2],
    range,
  })

  const tax1 = entryTax(entryPremium, 1)
  const tax2 = entryTax(entryPremium2, 1)
  const totalTax = tax1.plus(tax2)

  it('生成 6 個到期曲線資料點（16000~21000 step 1000）', () => {
    expect(result.curves.expiry).toHaveLength(6)
  })

  it('到期曲線：F=16000（雙腳均 OTM）— P&L = −netDebit×50 − totalTax − fee×2', () => {
    const netDebit = entryPremium.minus(entryPremium2)
    const expected = netDebit.neg().mul(POINT_VALUE).minus(totalTax).minus(FEE.mul(2)).toNumber()
    expect(result.curves.expiry[0].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('到期曲線：F=21000（雙腳均 ITM）— P&L = (K2−K1)×50 − netDebit×50 − totalTax − fee×2', () => {
    // 淨內在值 = 19000 − 18000 = 1000
    const netIntrinsic = new Decimal(1000)
    const netDebit = entryPremium.minus(entryPremium2)
    const expected = netIntrinsic.minus(netDebit).mul(POINT_VALUE).minus(totalTax).minus(FEE.mul(2)).toNumber()
    expect(result.curves.expiry[5].pnl.toNumber()).toBeCloseTo(expected, 4)
  })

  it('損益平衡點恰好 1 個（Bull Call Spread 只有一個 breakeven）', () => {
    expect(result.breakevens).toHaveLength(1)
  })
})
