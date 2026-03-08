/** Bull Put Spread 表單欄位（字串形式，對應 <input> 的原始值）
 *
 * 策略：賣高履約價 Put（K2）、買低履約價 Put（K1），K2 > K1，同到期日。
 * 淨收入（net credit）= premium2 − premium1。
 */
export interface BullPutSpreadFormValues {
  /** 近月台指期價格 */
  F: string
  /** 買入 Put 履約價（低履約價） */
  K1: string
  /** 賣出 Put 履約價（高履約價） */
  K2: string
  /** 買入 Put 市場權利金（指數點） */
  premium1: string
  /** 賣出 Put 市場權利金（指數點） */
  premium2: string
  /** 距到期的日曆天數 */
  daysToExpiry: string
  /** 單向手續費（每口，TWD） */
  fee: string
  /** 口數 */
  contracts: string
}

/** 表單預設值 */
export const BULL_PUT_SPREAD_DEFAULTS: BullPutSpreadFormValues = {
  F: '33285',
  K1: '32800',
  K2: '33200',
  premium1: '200',
  premium2: '600',
  daysToExpiry: '30',
  fee: '25',
  contracts: '1',
}

export interface BullPutSpreadValidationErrors {
  F?: string
  K1?: string
  K2?: string
  premium1?: string
  premium2?: string
  daysToExpiry?: string
  fee?: string
  contracts?: string
}

/** 驗證表單並回傳錯誤訊息（空物件代表無錯誤） */
export function validateBullPutSpreadForm(
  values: BullPutSpreadFormValues,
): BullPutSpreadValidationErrors {
  const errors: BullPutSpreadValidationErrors = {}

  const F = Number(values.F)
  if (!values.F || isNaN(F) || F <= 0) {
    errors.F = '近月期貨價格須為正數'
  }

  const K1 = Number(values.K1)
  if (!values.K1 || isNaN(K1) || K1 <= 0) {
    errors.K1 = '買入履約價須為正數'
  }

  const K2 = Number(values.K2)
  if (!values.K2 || isNaN(K2) || K2 <= 0) {
    errors.K2 = '賣出履約價須為正數'
  }

  if (!errors.K1 && !errors.K2 && K2 <= K1) {
    errors.K2 = '賣出履約價（K2）須大於買入履約價（K1）'
  }

  const premium1 = Number(values.premium1)
  if (!values.premium1 || isNaN(premium1) || premium1 <= 0) {
    errors.premium1 = '買入權利金須為正數'
  }

  const premium2 = Number(values.premium2)
  if (!values.premium2 || isNaN(premium2) || premium2 <= 0) {
    errors.premium2 = '賣出權利金須為正數'
  }

  if (!errors.premium1 && !errors.premium2 && premium2 <= premium1) {
    errors.premium2 = '賣出權利金（premium2）須大於買入權利金（premium1）'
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
export function isBullPutSpreadFormValid(values: BullPutSpreadFormValues): boolean {
  return Object.keys(validateBullPutSpreadForm(values)).length === 0
}
