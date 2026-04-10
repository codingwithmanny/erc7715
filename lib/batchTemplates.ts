import { TOKEN_HONEY } from '@/lib/constants'
import type { PermissionObject } from '@/types/permissions'

export function defaultPermissionForType(type: string, owner: `0x${string}`): PermissionObject {
  const now = Math.floor(Date.now() / 1000)
  switch (type) {
    case 'erc20-token-transfer':
      return {
        type,
        data: {
          token: TOKEN_HONEY,
          allowance: '100000000000000000000',
          period: '86400',
          start: String(now),
          recipient: owner,
        },
        required: true,
      }
    case 'erc20-token-stream':
      return {
        type,
        data: {
          token: TOKEN_HONEY,
          flowRate: '11574074074074',
          duration: '86400',
          recipient: owner,
        },
      }
    case 'erc20-revoke-approval':
      return {
        type,
        data: {
          token: TOKEN_HONEY,
          spender: '0x0000000000000000000000000000000000000000',
        },
      }
    case 'native-token-transfer':
      return {
        type,
        data: {
          allowance: '100000000000000000',
          period: '86400',
          recipient: owner,
        },
      }
    case 'native-token-stream':
      return {
        type,
        data: {
          flowRate: '2777777777777',
          duration: '86400',
          recipient: owner,
        },
      }
    case 'contract-call':
      return {
        type,
        data: {
          address: TOKEN_HONEY,
          abi: [
            {
              type: 'function',
              name: 'transfer',
              stateMutability: 'nonpayable',
              inputs: [
                { name: 'to', type: 'address' },
                { name: 'amount', type: 'uint256' },
              ],
              outputs: [{ name: '', type: 'bool' }],
            },
          ],
          functions: ['transfer(address,uint256)'],
          valueLimit: '0',
        },
      }
    case 'batch-transaction':
      return {
        type,
        data: {
          maxCalls: '10',
          allowedContracts: [TOKEN_HONEY],
        },
      }
    case 'signer-key':
      return {
        type,
        data: {
          publicKey: '',
          expiry: String(now + 86400),
          scopes: ['erc20-token-transfer'],
        },
      }
    default:
      return { type, data: {} }
  }
}
