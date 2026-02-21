export const OptionType = {
  CALL: 'CALL',
  PUT: 'PUT',
} as const
export type OptionType = (typeof OptionType)[keyof typeof OptionType]

export const PositionSide = {
  LONG: 'LONG',
  SHORT: 'SHORT',
} as const
export type PositionSide = (typeof PositionSide)[keyof typeof PositionSide]
