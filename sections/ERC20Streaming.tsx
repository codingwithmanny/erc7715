'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { formatUnits, parseUnits } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { useStreamTicker } from '@/hooks/useStreamTicker'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { TOKEN_HONEY } from '@/lib/constants'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "erc20-token-stream",
  "data": {
    "token": "<TOKEN_ADDRESS>",
    "flowRate": "<WEI_PER_SECOND>",
    "duration": "<SECONDS>",
    "recipient": "<ADDRESS>"
  }
}`

export function ERC20Streaming() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [token, setToken] = useState<string>(TOKEN_HONEY)
  const [ratePerHour, setRatePerHour] = useState('1')
  const [durationHours, setDurationHours] = useState('24')
  const [recipient, setRecipient] = useState('')
  const [cliffMin, setCliffMin] = useState('')
  const [lastMsg, setLastMsg] = useState('')
  const [streamActive, setStreamActive] = useState(false)
  const [startSec, setStartSec] = useState(0)
  const [flowWeiSec, setFlowWeiSec] = useState(0n)
  const [durationSec, setDurationSec] = useState(0)

  const weiPerHour = useMemo(() => {
    try {
      return parseUnits(ratePerHour || '0', 18)
    } catch {
      return 0n
    }
  }, [ratePerHour])

  const weiPerSec = useMemo(() => weiPerHour / 3600n, [weiPerHour])

  const { streamedAmount } = useStreamTicker({
    flowRateWeiPerSec: flowWeiSec,
    startTimestampSec: startSec,
    durationSec,
    paused: false,
    enabled: streamActive && flowWeiSec > 0n && durationSec > 0,
  })

  const permission = useMemo(() => {
    const dur = Math.max(1, Math.floor(Number(durationHours || '1') * 3600))
    return {
      type: 'erc20-token-stream',
      data: {
        token,
        flowRate: weiPerSec.toString(),
        duration: String(dur),
        recipient: recipient || address || '',
        cliffMinutes: cliffMin || '0',
      },
    }
  }, [token, weiPerSec, durationHours, recipient, address, cliffMin])

  const onGrant = async () => {
    if (!address) return
    setLastMsg('')
    try {
      const dur = Math.max(1, Math.floor(Number(durationHours || '1') * 3600))
      const expiry = Math.floor(Date.now() / 1000) + dur + 3600
      await grant(buildGrantRequest(address, chainId, expiry, [permission]))
      setFlowWeiSec(weiPerSec)
      setDurationSec(dur)
      setStartSec(Math.floor(Date.now() / 1000))
      setStreamActive(true)
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-token-stream',
        status: 'confirmed',
        message: 'Stream permission granted (demo ticker started)',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-token-stream',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  const onStop = () => {
    setStreamActive(false)
    addActivity({
      actionType: 'stream_stop',
      permissionType: 'erc20-token-stream',
      status: 'confirmed',
      message: 'Stream ticker stopped locally',
    })
  }

  return (
    <PermissionSection
      title="ERC20 Streaming Allowance"
      tag="erc20-token-stream"
      borderClass="border-l-4 border-l-orange-500"
      description="Tokens stream continuously to a recipient at a per-second rate. Accrual is linear over time—useful for salaries or streaming payouts."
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
          Flow rate (tokens / hour, 18 decimals)
          <input
            value={ratePerHour}
            onChange={(e) => setRatePerHour(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Stream duration (hours)
          <input
            value={durationHours}
            onChange={(e) => setDurationHours(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Cliff (minutes, optional)
          <input
            value={cliffMin}
            onChange={(e) => setCliffMin(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Recipient
          <input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        ≈ {formatUnits(weiPerSec, 18)} tokens/sec (derived from hourly rate)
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
        {streamActive ? (
          <button
            type="button"
            onClick={onStop}
            className="rounded-xl border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10"
          >
            Stop Stream
          </button>
        ) : null}
      </div>
      {streamActive ? (
        <div className="mt-3 rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 font-mono text-sm text-[#22C55E]">
          Streamed so far: {formatUnits(streamedAmount, 18)} (demo accrual)
        </div>
      ) : null}
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
