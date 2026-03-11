import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'
import { TAIFEX_OPTIONS_TAX_RATE, TAIFEX_POINT_VALUE } from '../../../config/constants'
import { priceBlack76 } from '../pricing/black76'
import { calcCallCalendarSpread } from '../strategies/call-calendar-spread'

// ──────────────────────────────────────────────────────────────────────────────
// 共用測試參數
//
// F_near = F_far = 20000（ATM，同一期貨底價方便手算）
// K_near = K_far = 20000（同履約價 ATM Calendar Spread）
// σ_near = 0.20，σ_far = 0.22（遠月 IV 略高）
// nearDaysToExpiry = 30，farDaysToExpiry = 60（spreadDays = 30）
// fee = 50 TWD/口，contracts = 1
//
// 從 Black-76 正向計算 premium 以確保 IV 反推成功。
// ──────────────────────────────────────────────────────────────────────────────

const F       = new Decimal(20000)
const K       = new Decimal(20000)
const SIGMA_N = new Decimal(0.20)
const SIGMA_F = new Decimal(0.22)
const NEAR_DAYS = 30
const FAR_DAYS  = 60
const SPREAD_DAYS = FAR_DAYS - NEAR_DAYS  // 30
const FEE     = new Decimal(50)
const PV      = TAIFEX_POINT_VALUE.toNumber()
const TAX     = TAIFEX_OPTIONS_TAX_RATE.toNumber()
const tNear = new Decimal(NEAR_DAYS).div(365)
const tFar  = new Decimal(FAR_DAYS).div(365)

// 以 Black-76 正向定價確保 IV 反推有解
const nearPremium = priceBlack76({ F, K, T: tNear, sigma: SIGMA_N, type: 'CALL' })
const farPremium  = priceBlack76({ F, K, T: tFar,  sigma: SIGMA_F, type: 'CALL' })

const range = {
  min: new Decimal(16000),
  max: new Decimal(24000),
  step: new Decimal(50),
}

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1：入場指標（capital、maxLoss、maxProfit 方向）
//
// capital = [farPremium×(1+TAX) − nearPremium×(1−TAX)] × PV + 2×fee
// maxLoss = −capital
// maxProfit = expiry 曲線最大值（ATM 時遠月時間價值最大，應大於 0）
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCallCalendarSpread — Golden Case 1：入場指標', () => {
  const result = calcCallCalendarSpread({
    F_near: F, F_far: F, K_near: K, K_far: K,
    nearPremium, farPremium,
    nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
    fee: FEE, range,
  })

  it('IV 反推成功', () => {
    expect(result.ok).toBe(true)
  })

  it('sigmaNear ≈ 0.20（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.sigmaNear.toNumber() - 0.20)).toBeLessThan(1e-4)
  })

  it('sigmaFar ≈ 0.22（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.sigmaFar.toNumber() - 0.22)).toBeLessThan(1e-4)
  })

  it('capital = [farPremium×(1+TAX) − nearPremium×(1−TAX)] × PV + 2×fee', () => {
    if (!result.ok) return
    const expected =
      (farPremium.toNumber() * (1 + TAX) - nearPremium.toNumber() * (1 - TAX)) * PV
      + 2 * FEE.toNumber()
    expect(result.value.metrics.capital.toNumber()).toBeCloseTo(expected, 2)
  })

  it('capital 應為正數（net debit 策略）', () => {
    if (!result.ok) return
    expect(result.value.metrics.capital.toNumber()).toBeGreaterThan(0)
  })

  it('maxLoss = −capital', () => {
    if (!result.ok) return
    const { maxLoss, capital } = result.value.metrics
    expect(maxLoss!.toNumber()).toBeCloseTo(-capital.toNumber(), 2)
  })

  it('maxLoss 應為負數', () => {
    if (!result.ok) return
    expect(result.value.metrics.maxLoss!.toNumber()).toBeLessThan(0)
  })

  it('maxProfit 應為正數（ATM 到期時遠月時間價值 > 0）', () => {
    if (!result.ok) return
    expect(result.value.metrics.maxProfit!.toNumber()).toBeGreaterThan(0)
  })

  it('maxProfit < farPremium × PV（上限受初始成本限制）', () => {
    if (!result.ok) return
    expect(result.value.metrics.maxProfit!.toNumber()).toBeLessThan(farPremium.toNumber() * PV)
  })

  it('maxReturnRate = maxProfit / capital（正值）', () => {
    if (!result.ok) return
    const { maxProfit, capital, maxReturnRate } = result.value.metrics
    const expected = maxProfit!.div(capital).toNumber()
    expect(maxReturnRate!.toNumber()).toBeCloseTo(expected, 6)
    expect(maxReturnRate!.toNumber()).toBeGreaterThan(0)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 1（續）：到期 P&L 曲線手算驗證
//
// 近月到期時（nearDays=0，farDays=spreadDays=30）：
//
// spotF = K（ATM）：
//   shortNear = (nearPremium − 0) × PV − nearPremium×PV×TAX − fee
//   longFar   = (farCallATM(30d) − farPremium) × PV − farPremium×PV×TAX − fee
//
// spotF >> K（deep ITM for both）：
//   P&L ≈ −capital（時間價值喪失，近月 intrinsic 損失 ≈ 遠月 intrinsic 增益，net ≈ 0）
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCallCalendarSpread — Golden Case 1（續）：到期 P&L 曲線', () => {
  const result = calcCallCalendarSpread({
    F_near: F, F_far: F, K_near: K, K_far: K,
    nearPremium, farPremium,
    nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
    fee: FEE, range,
  })

  it('近月到期 spotF=K（ATM）→ P&L 應為策略最大值', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === K.toNumber())
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeCloseTo(metrics.maxProfit!.toNumber(), 1)
  })

  it('近月到期 spotF=K（ATM）→ P&L 手算驗證', () => {
    if (!result.ok) return
    const { curves } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === K.toNumber())
    expect(pt).toBeDefined()

    // shortNear: nearCall(T=0) = 0（ATM 到期無時間價值）
    const shortNear =
      (nearPremium.toNumber() - 0) * PV
      - nearPremium.toNumber() * PV * TAX
      - FEE.toNumber()
    // longFar: 遠月尚有 SPREAD_DAYS 天
    const farCallAtm = priceBlack76({ F: K, K, T: new Decimal(SPREAD_DAYS).div(365), sigma: SIGMA_F, type: 'CALL' })
    const longFar =
      (farCallAtm.toNumber() - farPremium.toNumber()) * PV
      - farPremium.toNumber() * PV * TAX
      - FEE.toNumber()
    const expected = shortNear + longFar
    expect(pt!.pnl.toNumber()).toBeCloseTo(expected, 2)
  })

  it('近月到期 spotF=K+3000（deep ITM）→ P&L 接近 −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === K.toNumber() + 3000)
    expect(pt).toBeDefined()
    // 大幅 ITM 時，近月 intrinsic 損失與遠月 intrinsic 增益近似相抵，
    // 剩餘時間價值差縮小，P&L 趨近 −capital
    expect(pt!.pnl.toNumber()).toBeLessThan(-metrics.capital.toNumber() * 0.8)
  })

  it('近月到期 spotF=K−3000（deep OTM）→ P&L 接近 −capital', () => {
    if (!result.ok) return
    const { curves, metrics } = result.value
    const pt = curves.expiry.find(p => p.F.toNumber() === K.toNumber() - 3000)
    expect(pt).toBeDefined()
    expect(pt!.pnl.toNumber()).toBeLessThan(-metrics.capital.toNumber() * 0.8)
  })

  it('損益平衡點數量為 2（tent 形 P&L 曲線）', () => {
    if (!result.ok) return
    expect(result.value.metrics.breakevens).toHaveLength(2)
  })

  it('損益平衡點 1 在履約價下方（K−2000 ~ K）', () => {
    if (!result.ok) return
    const be = result.value.metrics.breakevens[0].toNumber()
    expect(be).toBeGreaterThan(K.toNumber() - 2000)
    expect(be).toBeLessThan(K.toNumber())
  })

  it('損益平衡點 2 在履約價上方（K ~ K+2000）', () => {
    if (!result.ok) return
    const be = result.value.metrics.breakevens[1].toNumber()
    expect(be).toBeGreaterThan(K.toNumber())
    expect(be).toBeLessThan(K.toNumber() + 2000)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// Golden Case 2：Greeks 對照手算
//
// F=20000, K=20000（ATM）
// σ_near=0.20, T_near=30/365; σ_far=0.22, T_far=60/365
//
// d1_near = (ln(1) + 0.5×0.04×30/365) / (0.20×√(30/365))
//         = (0 + 0.001644) / 0.057341 ≈ 0.02867
// deltaNear = N(0.02867) ≈ 0.5114
//
// d1_far = (ln(1) + 0.5×0.0484×60/365) / (0.22×√(60/365))
//        = (0 + 0.003979) / 0.08127 ≈ 0.04898
// deltaFar = N(0.04898) ≈ 0.5195
//
// netDelta ≈ 0.5195 − 0.5114 = 0.0081（tol 0.001）
//
// 因 ATM Call：phi(d1≈0) ≈ 0.3989
// gammaNear ≈ 0.3989 / (20000×0.20×0.2867) ≈ 3.477e−4
// gammaFar  ≈ 0.3989 / (20000×0.22×0.4053) ≈ 2.232e−4（σ_far=0.22 使用 F_far=F=20000）
// netGamma ≈ 2.232e−4 − 3.477e−4 ≈ −1.245e−4（tol 0.0001）
//
// vegaNear ≈ 20000×0.3989×0.2867 ≈ 2287（指數點單位）
// vegaFar  ≈ 20000×0.3989×0.4053 ≈ 3234
// netVega ≈ 3234 − 2287 ≈ 947（tol 10）
//
// thetaNear ≈ −20000×0.20×0.3989/(2×0.2867×365) ≈ −7.62/day
// thetaFar  ≈ −20000×0.22×0.3989/(2×0.4053×365) ≈ −5.93/day
// netTheta ≈ −5.93 − (−7.62) ≈ +1.69（tol 0.05）
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCallCalendarSpread — Golden Case 2：Greeks 對照手算', () => {
  const result = calcCallCalendarSpread({
    F_near: F, F_far: F, K_near: K, K_far: K,
    nearPremium, farPremium,
    nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
    fee: FEE, range,
  })

  it('netDelta ≈ 0.0064（tol 0.001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.delta.toNumber() - 0.0064)).toBeLessThan(1e-3)
  })

  it('netGamma ≈ −1.245e−4（tol 0.0001）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.gamma.toNumber() - (-1.245e-4))).toBeLessThan(1e-4)
  })

  it('netVega ≈ 945（tol 10）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.vega.toNumber() - 945)).toBeLessThan(10)
  })

  it('netTheta ≈ +1.697（tol 0.05）', () => {
    if (!result.ok) return
    expect(Math.abs(result.value.metrics.greeks.theta.toNumber() - 1.697)).toBeLessThan(0.05)
  })

  it('netTheta > 0（時間衰減對持有方有利）', () => {
    if (!result.ok) return
    expect(result.value.metrics.greeks.theta.toNumber()).toBeGreaterThan(0)
  })

  it('netVega > 0（遠月 vega > 近月 vega）', () => {
    if (!result.ok) return
    expect(result.value.metrics.greeks.vega.toNumber()).toBeGreaterThan(0)
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 錯誤情境
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCallCalendarSpread — 錯誤情境', () => {
  it('nearPremium 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    // K_near=18000（深度 ITM，內在值=2000），premium=100 → 無解
    const result = calcCallCalendarSpread({
      F_near: F, F_far: F,
      K_near: new Decimal(18000), K_far: K,
      nearPremium: new Decimal(100), farPremium,
      nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })

  it('farPremium 低於內在價值 → IMPLIED_VOL_NOT_FOUND', () => {
    // K_far=18000（深度 ITM），premium=100 → 無解
    const result = calcCallCalendarSpread({
      F_near: F, F_far: F,
      K_near: K, K_far: new Decimal(18000),
      nearPremium, farPremium: new Decimal(100),
      nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
      fee: FEE,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('IMPLIED_VOL_NOT_FOUND')
  })
})

// ──────────────────────────────────────────────────────────────────────────────
// 結構性驗證：curves 形狀與 currentDays 參數
// ──────────────────────────────────────────────────────────────────────────────

describe('calcCallCalendarSpread — 結構性驗證', () => {
  const result = calcCallCalendarSpread({
    F_near: F, F_far: F, K_near: K, K_far: K,
    nearPremium, farPremium,
    nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
    fee: FEE, range,
  })

  it('curves.current 與 curves.expiry 點數相同', () => {
    if (!result.ok) return
    expect(result.value.curves.current.length).toBe(result.value.curves.expiry.length)
  })

  it('curves 點數對應 range 範圍（step=50）', () => {
    if (!result.ok) return
    const expectedCount = (range.max.minus(range.min).div(range.step).toNumber()) + 1
    expect(result.value.curves.current.length).toBe(expectedCount)
  })

  it('current 曲線在 ATM 附近 P&L 應低於 expiry 曲線（尚有時間成本）', () => {
    if (!result.ok) return
    const { current, expiry } = result.value.curves
    const cPt = current.find(p => p.F.toNumber() === K.toNumber())
    const ePt = expiry.find(p => p.F.toNumber() === K.toNumber())
    expect(cPt).toBeDefined()
    expect(ePt).toBeDefined()
    // 近月 ATM 時 expiry 遠月時間價值 > current（ATM expiry P&L 為策略峰值）
    expect(ePt!.pnl.toNumber()).toBeGreaterThan(cPt!.pnl.toNumber())
  })

  it('使用 currentDays=0 的 current 曲線應等於 expiry 曲線', () => {
    const r2 = calcCallCalendarSpread({
      F_near: F, F_far: F, K_near: K, K_far: K,
      nearPremium, farPremium,
      nearDaysToExpiry: NEAR_DAYS, farDaysToExpiry: FAR_DAYS,
      fee: FEE, range, currentDays: 0,
    })
    if (!r2.ok) return
    const { current, expiry } = r2.value.curves
    for (let i = 0; i < current.length; i++) {
      expect(current[i].pnl.toNumber()).toBeCloseTo(expiry[i].pnl.toNumber(), 6)
    }
  })
})
