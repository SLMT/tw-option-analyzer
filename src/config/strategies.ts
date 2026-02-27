export interface StrategyConfig {
  label: string
  path: string
}

export const STRATEGIES: StrategyConfig[] = [
  { label: 'Long Call', path: '/long-call' },
  { label: 'Long Put', path: '/long-put' },
  { label: 'Covered Call', path: '/covered-call' },
  { label: 'Bull Call Spread', path: '/bull-call-spread' },
  { label: 'Bull Put Spread', path: '/bull-put-spread' },
  { label: 'Call Calendar Spread', path: '/call-calendar-spread' },
]
