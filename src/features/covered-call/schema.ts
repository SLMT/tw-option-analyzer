/** Covered Call 表單欄位（字串形式，對應 <input> 的原始值）
 *
 * 策略：持有近月台指期多頭部位（long futures），同時賣出 Call 選擇權（short call），
 * 以收取的權利金降低持有成本或增加收益。
 * F 同時作為當前期貨價格與持倉成本基準。
 */
export interface CoveredCallFormValues {
  /** 近月台指期現價（同時作為期貨持倉成本） */
  F: string
  /** 賣出 Call 履約價 */
  K: string
  /** 賣出 Call 市場權利金（指數點） */
  callPremium: string
  /** 距到期的日曆天數 */
  daysToExpiry: string
  /** 單向手續費（每口，TWD） */
  fee: string
  /** 口數 */
  contracts: string
}

/** 表單預設值 */
export const COVERED_CALL_DEFAULTS: CoveredCallFormValues = {
  F: '33285',
  K: '33500',
  callPremium: '300',
  daysToExpiry: '30',
  fee: '25',
  contracts: '1',
}

export interface CoveredCallValidationErrors {
  F?: string
  K?: string
  callPremium?: string
  daysToExpiry?: string
  fee?: string
  contracts?: string
}

/** 驗證表單並回傳錯誤訊息（空物件代表無錯誤） */
export function validateCoveredCallForm(
  values: CoveredCallFormValues,
): CoveredCallValidationErrors {
  const errors: CoveredCallValidationErrors = {}

  const F = Number(values.F)
  if (!values.F || isNaN(F) || F <= 0) {
    errors.F = '近月期貨價格須為正數'
  }

  const K = Number(values.K)
  if (!values.K || isNaN(K) || K <= 0) {
    errors.K = '賣出 Call 履約價須為正數'
  }

  const callPremium = Number(values.callPremium)
  if (!values.callPremium || isNaN(callPremium) || callPremium <= 0) {
    errors.callPremium = '賣出 Call 權利金須為正數'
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
export function isCoveredCallFormValid(values: CoveredCallFormValues): boolean {
  return Object.keys(validateCoveredCallForm(values)).length === 0
}
