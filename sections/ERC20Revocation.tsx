'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId, useReadContract, useWriteContract } from 'wagmi'
import { berachain } from 'wagmi/chains'
import { formatUnits } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { TOKEN_HONEY } from '@/lib/constants'
import { erc20Abi } from '@/lib/erc20Abi'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "erc20-revoke-approval",
  "data": {
    "token": "<TOKEN_ADDRESS>",
    "spender": "<SPENDER_ADDRESS>"
  }
}`

type TriggerMode = 'session_expiry' | 'immediate' | 'manual'

export function ERC20Revocation() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { writeContractAsync } = useWriteContract()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [token, setToken] = useState<string>(TOKEN_HONEY)
  const [spender, setSpender] = useState('')
  const [trigger, setTrigger] = useState<TriggerMode>('manual')
  const [lastMsg, setLastMsg] = useState('')
  const [granted, setGranted] = useState(false)

  const { data: decimals } = useReadContract({
    address: token as `0x${string}`,
    abi: erc20Abi,
    functionName: 'decimals',
    chainId: berachain.id,
    query: { enabled: isConnected && !!token },
  })

  const dec = decimals ?? 18

  const { data: allowance, refetch } = useReadContract({
    address: token as `0x${string}`,
    abi: erc20Abi,
    functionName: 'allowance',
    args: address && spender ? [address, spender as `0x${string}`] : undefined,
    chainId: berachain.id,
    query: { enabled: isConnected && !!address && !!spender },
  })

  const permission = useMemo(
    () => ({
      type: 'erc20-revoke-approval',
      data: {
        token,
        spender: spender || '0x0000000000000000000000000000000000000000',
        trigger,
      },
    }),
    [token, spender, trigger],
  )

  const onGrant = async () => {
    if (!address) return
    setLastMsg('')
    try {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 14
      await grant(buildGrantRequest(address, chainId, expiry, [permission]))
      setGranted(true)
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-revoke-approval',
        status: 'confirmed',
        message: 'Revocation permission granted',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-revoke-approval',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  const onRevokeExecute = async () => {
    if (!spender) return
    setLastMsg('')
    try {
      const hash = await writeContractAsync({
        address: token as `0x${string}`,
        abi: erc20Abi,
        functionName: 'approve',
        args: [spender as `0x${string}`, 0n],
        chainId,
      })
      addActivity({
        actionType: 'tx',
        permissionType: 'erc20-revoke-approval',
        status: 'pending',
        txHash: hash,
        message: 'approve(spender, 0)',
      })
      setLastMsg(`Revocation tx: ${hash}`)
      void refetch()
    } catch (e) {
      setLastMsg(friendlyWalletMessage(e))
    }
  }

  return (
    <PermissionSection
      title="ERC20 Revocation"
      tag="erc20-revoke-approval"
      borderClass="border-l-4 border-l-rose-500"
      description="Grants the dapp permission to revoke an ERC20 approval for a spender—useful for automatic cleanup when a session ends."
      examplePayload={EXAMPLE}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Token address
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Spender
          <input
            value={spender}
            onChange={(e) => setSpender(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Trigger condition
          <select
            value={trigger}
            onChange={(e) => setTrigger(e.target.value as TriggerMode)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white"
          >
            <option value="session_expiry">On session expiry</option>
            <option value="immediate">Immediately</option>
            <option value="manual">Manual</option>
          </select>
        </label>
      </div>
      <div className="mt-3 font-mono text-xs text-zinc-400">
        Current allowance (owner → spender):{' '}
        {allowance !== undefined ? formatUnits(allowance, dec) : '—'}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!isConnected || isLoading}
          onClick={() => void onGrant()}
          className="rounded-xl bg-[#F5A623] px-4 py-2 text-sm font-semibold text-black hover:bg-[#FFB84D] disabled:opacity-50"
        >
          {isLoading ? 'Requesting…' : 'Request Permission'}
        </button>
        {granted ? (
          <>
            <button
              type="button"
              onClick={() => void onRevokeExecute()}
              className="rounded-xl border border-[#F5A623] px-4 py-2 text-sm font-semibold text-[#F5A623] hover:bg-[#F5A623]/10"
            >
              Execute Revocation
            </button>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-xl border border-[#2A2A2A] px-4 py-2 text-sm text-zinc-300 hover:border-zinc-500"
            >
              Check Allowance
            </button>
          </>
        ) : null}
      </div>
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
