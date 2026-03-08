/** Long Call 表單欄位（字串形式，對應 <input> 的原始值） */
export interface LongCallFormValues {
  /** 近月台指期價格 */
  F: string
  /** 履約價 */
  K: string
  /** 市場權利金（指數點） */
  premium: string
  /** 距到期的日曆天數 */
  daysToExpiry: string
  /** 單向手續費（每口，TWD） */
  fee: string
  /** 口數 */
  contracts: string
}

/** 表單預設值（F 以當下近月台指期報價為準；K 取最近 100 點整數履約價） */
export const LONG_CALL_DEFAULTS: LongCallFormValues = {
  F: '33285',
  K: '33300',
  premium: '800',
  daysToExpiry: '30',
  fee: '25',
  contracts: '1',
}

export interface LongCallValidationErrors {
  F?: string
  K?: string
  premium?: string
  daysToExpiry?: string
  fee?: string
  contracts?: string
}

/** 驗證表單並回傳錯誤訊息（空物件代表無錯誤） */
export function validateLongCallForm(
  values: LongCallFormValues,
): LongCallValidationErrors {
  const errors: LongCallValidationErrors = {}

  const F = Number(values.F)
  if (!values.F || isNaN(F) || F <= 0) {
    errors.F = '近月期貨價格須為正數'
  }

  const K = Number(values.K)
  if (!values.K || isNaN(K) || K <= 0) {
    errors.K = '履約價須為正數'
  }

  const premium = Number(values.premium)
  if (!values.premium || isNaN(premium) || premium <= 0) {
    errors.premium = '權利金須為正數'
  }

  const daysToExpiry = Number(values.daysToExpiry)
  if (!values.daysToExpiry || isNaN(daysToExpiry) || daysToExpiry < 0) {
    errors.daysToExpiry = '距到期日數須為非負數'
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
export function isLongCallFormValid(values: LongCallFormValues): boolean {
  return Object.keys(validateLongCallForm(values)).length === 0
}
