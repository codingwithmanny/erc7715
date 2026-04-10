'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { verifyMessage } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { useSessionKey } from '@/hooks/useSessionKey'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { FEATURE_PERMISSION_TYPES } from '@/lib/permissionTypes'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "signer-key",
  "data": {
    "address": "<SESSION_KEY_ADDRESS>",
    "expiry": "<UNIX_TIMESTAMP>",
    "scopes": ["erc20-token-transfer", "native-token-transfer"]
  }
}`

export function SessionKey() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { account, generateKey, clear } = useSessionKey()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [expiryOffset, setExpiryOffset] = useState('86400')
  const [scopes, setScopes] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FEATURE_PERMISSION_TYPES.map((f) => [f.id, false])),
  )
  const [lastMsg, setLastMsg] = useState('')
  const [registered, setRegistered] = useState(false)
  const [verifyResult, setVerifyResult] = useState('')

  const selectedScopes = useMemo(
    () => FEATURE_PERMISSION_TYPES.filter((f) => scopes[f.id]).map((f) => f.id),
    [scopes],
  )

  const permission = useMemo(() => {
    const exp =
      Math.floor(Date.now() / 1000) + Math.max(60, parseInt(expiryOffset || '86400', 10) || 86400)
    return {
      type: 'signer-key',
      data: {
        address: account?.address ?? '',
        publicKey: account?.publicKey ?? '',
        expiry: String(exp),
        scopes: selectedScopes,
      },
    }
  }, [account, expiryOffset, selectedScopes])

  const onRegister = async () => {
    if (!address || !account) {
      setLastMsg('Generate a session key first.')
      return
    }
    setLastMsg('')
    try {
      const exp =
        Math.floor(Date.now() / 1000) +
        Math.max(60, parseInt(expiryOffset || '86400', 10) || 86400)
      await grant(buildGrantRequest(address, chainId, exp + 3600, [permission]))
      setRegistered(true)
      addActivity({
        actionType: 'grant',
        permissionType: 'signer-key',
        status: 'confirmed',
        message: `Session key ${account.address}`,
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'signer-key',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  const onTestSign = async () => {
    if (!account) return
    setVerifyResult('')
    const message = `ERC-7715 demo sign · ${chainId} · ${Date.now()}`
    const sig = await account.signMessage({ message })
    const ok = await verifyMessage({
      address: account.address,
      message,
      signature: sig,
    })
    setVerifyResult(ok ? 'Signature verified locally (viem verifyMessage).' : 'Verification failed.')
    addActivity({
      actionType: 'sign',
      permissionType: 'signer-key',
      status: ok ? 'confirmed' : 'failed',
      message: 'Session key test sign',
    })
  }

  return (
    <PermissionSection
      title="Session Key / Custom Signer"
      tag="signer-key"
      borderClass="border-l-4 border-l-violet-500"
      description="Delegates signing to an ephemeral secp256k1 key for the lifetime of the permission. Keys live only in sessionStorage; use for scoped automation demos."
      examplePayload={EXAMPLE}
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => generateKey()}
          className="rounded-xl bg-[#2A2A2A] px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Generate Session Key
        </button>
        <button
          type="button"
          onClick={() => {
            clear()
            setRegistered(false)
            setVerifyResult('')
          }}
          className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          Clear key
        </button>
      </div>
      {account ? (
        <p className="mt-3 break-all font-mono text-xs text-[#22C55E]">
          Session key address: {account.address}
        </p>
      ) : (
        <p className="mt-3 text-xs text-zinc-500">No session key in this tab.</p>
      )}
      <label className="mt-4 flex max-w-xs flex-col gap-1 text-xs text-zinc-400">
        Expiry offset (seconds from now)
        <input
          value={expiryOffset}
          onChange={(e) => setExpiryOffset(e.target.value)}
          className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
        />
      </label>
      <fieldset className="mt-4">
        <legend className="text-xs font-medium text-zinc-400">Scopes (other permission types)</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {FEATURE_PERMISSION_TYPES.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={scopes[f.id] ?? false}
                onChange={(e) => setScopes((s) => ({ ...s, [f.id]: e.target.checked }))}
              />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!isConnected || isLoading || !account}
          onClick={() => void onRegister()}
          className="rounded-xl bg-[#F5A623] px-4 py-2 text-sm font-semibold text-black hover:bg-[#FFB84D] disabled:opacity-50"
        >
          {isLoading ? 'Registering…' : 'Register Session Key'}
        </button>
        {registered && account ? (
          <button
            type="button"
            onClick={() => void onTestSign()}
            className="rounded-xl border border-[#F5A623] px-4 py-2 text-sm font-semibold text-[#F5A623] hover:bg-[#F5A623]/10"
          >
            Test Sign
          </button>
        ) : null}
      </div>
      {registered && account ? (
        <p className="mt-2 font-mono text-xs text-zinc-400">
          Registered key {account.address} · expiry offset {expiryOffset}s
        </p>
      ) : null}
      {verifyResult ? <p className="mt-2 text-xs text-[#22C55E]">{verifyResult}</p> : null}
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
