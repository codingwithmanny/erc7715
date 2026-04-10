import { parseWalletError } from '@/types/permissions'

export function isUnsupported7715Error(err: unknown): boolean {
  const p = parseWalletError(err)
  return p.code === 'UNSUPPORTED' || p.code === 4200
}

export function friendlyWalletMessage(err: unknown): string {
  return parseWalletError(err).message
}
