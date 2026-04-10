/** Berachain Mainnet token addresses */
export const TOKEN_HONEY = '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce' as const
export const TOKEN_WBERA = '0x6969696969696969696969696969696969696969' as const
export const TOKEN_BGT = '0xbDa130737BDd9618301681329bF2e46A016ff9Ad' as const

export const BERASCAN_TX = (hash: string) => `https://berascan.com/tx/${hash}`

export const PERIOD_SECONDS = {
  minute: 60,
  '5min': 300,
  hour: 3600,
  day: 86400,
  week: 604800,
  month: 2592000, // ~30 days
} as const

export type PeriodKey = keyof typeof PERIOD_SECONDS
