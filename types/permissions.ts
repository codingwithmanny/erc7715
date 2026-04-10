import type { Hex } from 'viem'

/** Top-level request passed to `wallet_grantPermissions`. */
export type GrantPermissionRequest = {
  chainId: Hex
  address: `0x${string}`
  expiry: number
  permissions: PermissionObject[]
  signer: {
    type: 'account'
    data: { id: `0x${string}` }
  }
}

export type PermissionObject = {
  type: string
  data?: Record<string, unknown>
  policies?: unknown[]
  required?: boolean
}

export type WalletPermissionRecord = {
  id?: string
  type?: string
  data?: Record<string, unknown>
  expiry?: number
  chainId?: Hex
}

export type PermissionStatusState = 'active' | 'inactive' | 'expired'

export type PermissionStatus = {
  state: PermissionStatusState
  expiry?: number
  permissionId?: string
  raw?: unknown
}

export type ActivityStatus = 'pending' | 'confirmed' | 'failed'

export type ActivityEntry = {
  id: string
  timestamp: number
  actionType: string
  permissionType?: string
  txHash?: Hex
  status: ActivityStatus
  message?: string
}

export type ERC7715ErrorCode = 4001 | 4100 | 4200 | 'UNSUPPORTED' | 'UNKNOWN'

export function parseWalletError(err: unknown): {
  code: ERC7715ErrorCode | number
  message: string
} {
  if (err && typeof err === 'object') {
    const o = err as Record<string, unknown>
    const nested = o.cause ?? o.data
    if (
      typeof o.code !== 'number' &&
      nested &&
      typeof nested === 'object' &&
      'code' in nested &&
      typeof (nested as { code?: unknown }).code === 'number'
    ) {
      return parseWalletError(nested)
    }
  }
  if (err && typeof err === 'object' && 'code' in err) {
    const o = err as Record<string, unknown>
    const code = typeof o.code === 'number' ? o.code : undefined
    const message = typeof o.message === 'string' ? o.message : 'Wallet error'
    if (code === 4001) return { code: 4001, message: 'You rejected the request in your wallet.' }
    if (code === 4100) return { code: 4100, message: 'Wallet is locked or unauthorized. Unlock MetaMask and try again.' }
    if (code === 4200) return { code: 4200, message: 'This wallet does not support this method. Update MetaMask.' }
    // JSON-RPC 2.0: method not found. MetaMask often uses this for unsupported wallet_* methods (not EIP-1193 4200).
    if (code === -32601) {
      const lower = message.toLowerCase()
      const is7715 =
        lower.includes('wallet_grantpermissions') ||
        lower.includes('wallet_getpermissions') ||
        lower.includes('wallet_revokepermissions') ||
        lower.includes('does not exist') ||
        lower.includes('not available')
      if (is7715) {
        return {
          code: 'UNSUPPORTED',
          message:
            'ERC-7715 is not available in this wallet build (JSON-RPC -32601: method not found). Use MetaMask Flask or upgrade MetaMask when stable support ships for wallet_grantPermissions.',
        }
      }
      return { code: -32601, message }
    }
    return { code: code ?? 'UNKNOWN', message }
  }
  if (err instanceof Error) {
    const m = err.message.toLowerCase()
    if (m.includes('wallet_grantpermissions') && m.includes('not found'))
      return { code: 'UNSUPPORTED', message: err.message }
    if (m.includes('does not exist') || m.includes('unsupported method'))
      return { code: 'UNSUPPORTED', message: err.message }
    return { code: 'UNKNOWN', message: err.message }
  }
  return { code: 'UNKNOWN', message: 'Unknown error' }
}
