import { toHex } from 'viem'
import type { GrantPermissionRequest, PermissionObject } from '@/types/permissions'

export function buildGrantRequest(
  address: `0x${string}`,
  chainId: number,
  expiryUnixSec: number,
  permissions: PermissionObject[],
): GrantPermissionRequest {
  return {
    chainId: toHex(chainId),
    address,
    expiry: expiryUnixSec,
    permissions,
    signer: {
      type: 'account',
      data: { id: address },
    },
  }
}
