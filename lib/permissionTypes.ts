/** Dashboard + batch checklist feature ids */
export const FEATURE_PERMISSION_TYPES = [
  {
    id: 'erc20-token-transfer',
    label: 'ERC20 Periodic Allowance',
    tag: 'erc20-token-transfer',
  },
  {
    id: 'erc20-token-stream',
    label: 'ERC20 Streaming Allowance',
    tag: 'erc20-token-stream',
  },
  {
    id: 'erc20-revoke-approval',
    label: 'ERC20 Revoke Approval',
    tag: 'erc20-revoke-approval',
  },
  {
    id: 'native-token-transfer',
    label: 'Native Token Periodic',
    tag: 'native-token-transfer',
  },
  {
    id: 'native-token-stream',
    label: 'Native Token Streaming',
    tag: 'native-token-stream',
  },
  {
    id: 'contract-call',
    label: 'Contract Call Permission',
    tag: 'contract-call',
  },
  {
    id: 'batch-transaction',
    label: 'Batch Transaction Permission',
    tag: 'batch-transaction',
  },
  {
    id: 'signer-key',
    label: 'Custom Signer / Session Key',
    tag: 'signer-key',
  },
] as const

export type FeaturePermissionTypeId = (typeof FEATURE_PERMISSION_TYPES)[number]['id']
