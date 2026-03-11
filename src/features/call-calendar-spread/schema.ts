/** Call Calendar Spread 表單欄位（字串形式，對應 <input> 的原始值）
 *
 * 策略：賣出近月 Call（short near-month call）、買入遠月 Call（long far-month call），
 * 同一履約價（或可分別設定），以收取時間價值差為目標。
 * 淨成本（net debit）= farPremium − nearPremium（遠月通常較貴）。
 */
export interface CallCalendarSpreadFormValues {
  /** 近月台指期現價（用於近月選擇權定價） */
  F_near: string
  /** 遠月台指期現價（用於遠月選擇權定價） */
  F_far: string
  /** 近月 Call 履約價 */
  K_near: string
  /** 遠月 Call 履約價 */
  K_far: string
  /** 近月賣出 Call 市場權利金（指數點） */
  nearPremium: string
  /** 遠月買入 Call 市場權利金（指數點） */
  farPremium: string
  /** 近月 Call 距到期的日曆天數 */
  nearDaysToExpiry: string
  /** 遠月 Call 距到期的日曆天數 */
  farDaysToExpiry: string
  /** 單向手續費（每口，TWD） */
  fee: string
  /** 口數 */
  contracts: string
}

/** 表單預設值 */
export const CALL_CALENDAR_SPREAD_DEFAULTS: CallCalendarSpreadFormValues = {
  F_near: '33285',
  F_far: '33350',
  K_near: '33500',
  K_far: '33500',
  nearPremium: '250',
  farPremium: '450',
  nearDaysToExpiry: '15',
  farDaysToExpiry: '45',
  fee: '25',
  contracts: '1',
}

export interface CallCalendarSpreadValidationErrors {
  F_near?: string
  F_far?: string
  K_near?: string
  K_far?: string
  nearPremium?: string
  farPremium?: string
  nearDaysToExpiry?: string
  farDaysToExpiry?: string
  fee?: string
  contracts?: string
}

/** 驗證表單並回傳錯誤訊息（空物件代表無錯誤） */
export function validateCallCalendarSpreadForm(
  values: CallCalendarSpreadFormValues,
): CallCalendarSpreadValidationErrors {
  const errors: CallCalendarSpreadValidationErrors = {}

  const fNear = Number(values.F_near)
  if (!values.F_near || isNaN(fNear) || fNear <= 0) {
    errors.F_near = '近月期貨價格須為正數'
  }

  const fFar = Number(values.F_far)
  if (!values.F_far || isNaN(fFar) || fFar <= 0) {
    errors.F_far = '遠月期貨價格須為正數'
  }

  const kNear = Number(values.K_near)
  if (!values.K_near || isNaN(kNear) || kNear <= 0) {
    errors.K_near = '近月 Call 履約價須為正數'
  }

  const kFar = Number(values.K_far)
  if (!values.K_far || isNaN(kFar) || kFar <= 0) {
    errors.K_far = '遠月 Call 履約價須為正數'
  }

  const nearPremium = Number(values.nearPremium)
  if (!values.nearPremium || isNaN(nearPremium) || nearPremium <= 0) {
    errors.nearPremium = '近月賣出 Call 權利金須為正數'
  }

  const farPremium = Number(values.farPremium)
  if (!values.farPremium || isNaN(farPremium) || farPremium <= 0) {
    errors.farPremium = '遠月買入 Call 權利金須為正數'
  }

  const nearDaysToExpiry = Number(values.nearDaysToExpiry)
  if (!values.nearDaysToExpiry || isNaN(nearDaysToExpiry) || nearDaysToExpiry < 0) {
    errors.nearDaysToExpiry = '近月距到期日數須為非負數'
  }

  const farDaysToExpiry = Number(values.farDaysToExpiry)
  if (!values.farDaysToExpiry || isNaN(farDaysToExpiry) || farDaysToExpiry < 0) {
    errors.farDaysToExpiry = '遠月距到期日數須為非負數'
  }

  if (!errors.nearDaysToExpiry && !errors.farDaysToExpiry && farDaysToExpiry <= nearDaysToExpiry) {
    errors.farDaysToExpiry = '遠月距到期日數須大於近月距到期日數'
  }

  const fee = Number(values.fee)
  if (!values.fee || isNaN(fee) || fee < 0) {
    errors.fee = '手續費須為非負數'
  }

  const contracts = Number(values.contracts)
  if (!values.contracts || isNaN(contracts) || contracts < 1 || !Number.isInteger(contracts)) {
    errors.contracts = '口數須為正整數'
  }

  return errors
}

/** 判斷表單是否無驗證錯誤 */
export function isCallCalendarSpreadFormValid(values: CallCalendarSpreadFormValues): boolean {
  return Object.keys(validateCallCalendarSpreadForm(values)).length === 0
}
