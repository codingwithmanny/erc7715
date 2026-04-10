'use client'

import { useMemo, useState } from 'react'
import { useAccount, useBalance, useChainId, useSendTransaction } from 'wagmi'
import { berachain } from 'wagmi/chains'
import { formatEther, parseEther } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { PERIOD_SECONDS } from '@/lib/constants'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "native-token-transfer",
  "data": {
    "allowance": "<WEI>",
    "period": "<SECONDS>"
  }
}`

type NativePeriod = 'hour' | 'day' | 'week'

export function NativePeriodic() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { sendTransactionAsync } = useSendTransaction()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [amountBera, setAmountBera] = useState('0.1')
  const [period, setPeriod] = useState<NativePeriod>('day')
  const [recipient, setRecipient] = useState('')
  const [capBera, setCapBera] = useState('')
  const [lastMsg, setLastMsg] = useState('')
  const [granted, setGranted] = useState(false)

  const { data: bal } = useBalance({
    address,
    chainId: berachain.id,
    query: { enabled: !!address },
  })

  const allowanceWei = useMemo(() => {
    try {
      return parseEther(amountBera || '0')
    } catch {
      return 0n
    }
  }, [amountBera])

  const capWei = useMemo(() => {
    if (!capBera) return undefined
    try {
      return parseEther(capBera)
    } catch {
      return undefined
    }
  }, [capBera])

  const permission = useMemo(() => {
    const p = PERIOD_SECONDS[period]
    return {
      type: 'native-token-transfer',
      data: {
        allowance: allowanceWei.toString(),
        period: String(p),
        recipient: recipient || address || '',
        maxTotalSpend: capWei?.toString() ?? '',
      },
    }
  }, [allowanceWei, period, recipient, address, capWei])

  const onGrant = async () => {
    if (!address) return
    setLastMsg('')
    try {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30
      await grant(buildGrantRequest(address, chainId, expiry, [permission]))
      setGranted(true)
      addActivity({
        actionType: 'grant',
        permissionType: 'native-token-transfer',
        status: 'confirmed',
        message: 'Native periodic permission granted',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'native-token-transfer',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  const onSend = async () => {
    if (!recipient) return
    setLastMsg('')
    try {
      const value = parseEther(amountBera || '0')
      const hash = await sendTransactionAsync({
        to: recipient as `0x${string}`,
        value,
        chainId,
      })
      addActivity({
        actionType: 'tx',
        permissionType: 'native-token-transfer',
        status: 'pending',
        txHash: hash,
        message: 'BERA transfer',
      })
      setLastMsg(`Tx: ${hash}`)
    } catch (e) {
      setLastMsg(friendlyWalletMessage(e))
    }
  }

  const periodSec = PERIOD_SECONDS[period]

  return (
    <PermissionSection
      title="Native Token Periodic (BERA)"
      tag="native-token-transfer"
      borderClass="border-l-4 border-l-yellow-500"
      description="Session-scoped permission to send up to a fixed amount of BERA each period—similar to ERC20 periodic but for the native gas token."
      examplePayload={EXAMPLE}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Amount per period (BERA)
          <input
            value={amountBera}
            onChange={(e) => setAmountBera(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Period
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as NativePeriod)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white"
          >
            <option value="hour">1 hour</option>
            <option value="day">1 day</option>
            <option value="week">1 week</option>
          </select>
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Recipient
          <input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Max total spend cap (BERA, optional)
          <input
            value={capBera}
            onChange={(e) => setCapBera(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
      </div>
      <p className="mt-2 font-mono text-xs text-zinc-400">
        BERA balance: {bal ? formatEther(bal.value) : '—'} {bal?.symbol ?? ''}
      </p>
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
          <button
            type="button"
            onClick={() => void onSend()}
            className="rounded-xl border border-[#F5A623] px-4 py-2 text-sm font-semibold text-[#F5A623] hover:bg-[#F5A623]/10"
          >
            Send BERA
          </button>
        ) : null}
      </div>
      <p className="mt-2 font-mono text-xs text-zinc-500">
        Remaining periodic budget (configured): {amountBera} BERA / {periodSec}s
        {capBera ? ` · cap ${capBera} BERA` : ''}
      </p>
      <div className="mt-1 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
