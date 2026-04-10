'use client'

import { PermissionCard } from '@/components/PermissionCard'
import { FEATURE_PERMISSION_TYPES } from '@/lib/permissionTypes'
import type { PermissionStatus } from '@/types/permissions'
import { useRevokePermission } from '@/hooks/useERC7715'

type Props = {
  connected: boolean
  statusByType: Record<string, PermissionStatus>
}

function contractFromRaw(status: PermissionStatus): string | undefined {
  const r = status.raw
  if (!r || typeof r !== 'object') return undefined
  const row = r as { data?: Record<string, unknown> }
  const d = row.data
  if (!d || typeof d !== 'object') return undefined
  const token = d.token
  const addr = d.address
  if (typeof token === 'string' && token.startsWith('0x')) return token
  if (typeof addr === 'string' && addr.startsWith('0x')) return addr
  return undefined
}

const CONTRACT_HINT: Partial<Record<string, string>> = {
  'erc20-token-transfer': 'ERC20 token contract',
  'erc20-token-stream': 'ERC20 token contract',
  'erc20-revoke-approval': 'Token / spender pair',
  'native-token-transfer': '—',
  'native-token-stream': '—',
  'contract-call': 'Target contract',
  'batch-transaction': 'Multiple',
  'signer-key': 'Session signer',
}

export function StatusDashboard({ connected, statusByType }: Props) {
  const { revoke, isLoading: revoking } = useRevokePermission()

  if (!connected) {
    return (
      <div className="rounded-xl border border-dashed border-[#2A2A2A] bg-[#1A1A1A]/50 p-8 text-center text-sm text-zinc-500">
        Connect your wallet to load permission status from <code className="text-zinc-400">wallet_getPermissions</code>.
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {FEATURE_PERMISSION_TYPES.map((f) => {
        const st = statusByType[f.id] ?? { state: 'inactive' as const }
        const hint = CONTRACT_HINT[f.id]
        const contractLine = contractFromRaw(st) ?? hint
        return (
          <PermissionCard
            key={f.id}
            title={f.label}
            permissionType={f.tag}
            status={st}
            contractAddress={contractLine}
            revokeLoading={revoking}
            onRevoke={
              st.permissionId
                ? () => {
                    void revoke(st.permissionId!)
                  }
                : undefined
            }
          />
        )
      })}
    </div>
  )
}
