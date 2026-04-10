'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { JsonCode } from '@/components/JsonCode'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { FEATURE_PERMISSION_TYPES } from '@/lib/permissionTypes'
import { defaultPermissionForType } from '@/lib/batchTemplates'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

export function BatchPermissions() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FEATURE_PERMISSION_TYPES.map((f) => [f.id, false])),
  )
  const [lastMsg, setLastMsg] = useState('')

  const mergedPermissions = useMemo(() => {
    if (!address) return []
    return FEATURE_PERMISSION_TYPES.filter((f) => selected[f.id]).map((f) =>
      defaultPermissionForType(f.id, address),
    )
  }, [selected, address])

  const mergedJson = useMemo(
    () =>
      JSON.stringify(
        address
          ? buildGrantRequest(
              address,
              chainId,
              Math.floor(Date.now() / 1000) + 86400 * 30,
              mergedPermissions,
            )
          : {},
        null,
        2,
      ),
    [address, chainId, mergedPermissions],
  )

  const onSubmit = async () => {
    if (!address || mergedPermissions.length === 0) return
    setLastMsg('')
    try {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30
      await grant(buildGrantRequest(address, chainId, expiry, mergedPermissions))
      addActivity({
        actionType: 'batch_grant',
        permissionType: 'multiple',
        status: 'confirmed',
        message: `${mergedPermissions.length} permissions`,
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'batch_grant',
        permissionType: 'multiple',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  return (
    <PermissionSection
      title="Batch Permissions Request"
      tag="wallet_grantPermissions"
      borderClass="border-l-4 border-l-fuchsia-500"
      description="Select multiple ERC-7715 permission objects and submit them in a single wallet_grantPermissions call. Defaults are sensible for Berachain demos—adjust individual sections for fine control."
      examplePayload={`{
  "chainId": "0x138de",
  "address": "<YOU>",
  "expiry": "<UNIX>",
  "permissions": [ /* merged array */ ],
  "signer": { "type": "account", "data": { "id": "<YOU>" } }
}`}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {FEATURE_PERMISSION_TYPES.map((f) => (
          <label key={f.id} className="flex items-center gap-2 rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={selected[f.id] ?? false}
              onChange={(e) => setSelected((s) => ({ ...s, [f.id]: e.target.checked }))}
            />
            <span>{f.label}</span>
          </label>
        ))}
      </div>
      <p className="mt-4 text-xs font-medium text-zinc-400">Merged request preview</p>
      <JsonCode code={mergedJson} />
      <div className="mt-4">
        <button
          type="button"
          disabled={!isConnected || isLoading || mergedPermissions.length === 0}
          onClick={() => void onSubmit()}
          className="rounded-xl bg-[#F5A623] px-4 py-2 text-sm font-semibold text-black hover:bg-[#FFB84D] disabled:opacity-50"
        >
          {isLoading ? 'Submitting…' : 'Submit batch grant'}
        </button>
      </div>
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
