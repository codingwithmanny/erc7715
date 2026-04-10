'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { formatEther, parseEther } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { useStreamTicker } from '@/hooks/useStreamTicker'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "native-token-stream",
  "data": {
    "flowRate": "<WEI_PER_SECOND>",
    "duration": "<SECONDS>",
    "recipient": "<ADDRESS>"
  }
}`

export function NativeStreaming() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [ratePerHour, setRatePerHour] = useState('0.01')
  const [durationHours, setDurationHours] = useState('24')
  const [recipient, setRecipient] = useState('')
  const [lastMsg, setLastMsg] = useState('')
  const [paused, setPaused] = useState(false)
  const [streamOn, setStreamOn] = useState(false)
  const [startSec, setStartSec] = useState(0)
  const [flowWeiSec, setFlowWeiSec] = useState(0n)
  const [durationSec, setDurationSec] = useState(0)

  const weiPerHour = useMemo(() => {
    try {
      return parseEther(ratePerHour || '0')
    } catch {
      return 0n
    }
  }, [ratePerHour])

  const weiPerSec = useMemo(() => weiPerHour / 3600n, [weiPerHour])

  const { streamedAmount } = useStreamTicker({
    flowRateWeiPerSec: flowWeiSec,
    startTimestampSec: startSec,
    durationSec,
    paused,
    enabled: streamOn && flowWeiSec > 0n && durationSec > 0,
  })

  const permission = useMemo(() => {
    const dur = Math.max(1, Math.floor(Number(durationHours || '1') * 3600))
    return {
      type: 'native-token-stream',
      data: {
        flowRate: weiPerSec.toString(),
        duration: String(dur),
        recipient: recipient || address || '',
      },
    }
  }, [weiPerSec, durationHours, recipient, address])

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
      setStreamOn(true)
      setPaused(false)
      addActivity({
        actionType: 'grant',
        permissionType: 'native-token-stream',
        status: 'confirmed',
        message: 'Native stream permission granted',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'native-token-stream',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  return (
    <PermissionSection
      title="Native Token Streaming (BERA)"
      tag="native-token-stream"
      borderClass="border-l-4 border-l-lime-500"
      description="Stream BERA continuously at a per-second rate so automation can drip funds to a recipient without a confirmation for every transfer."
      examplePayload={EXAMPLE}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Flow rate (BERA / hour)
          <input
            value={ratePerHour}
            onChange={(e) => setRatePerHour(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Duration (hours)
          <input
            value={durationHours}
            onChange={(e) => setDurationHours(e.target.value)}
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
        ≈ {formatEther(weiPerSec)} BERA/sec (derived)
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
        {streamOn ? (
          <>
            <button
              type="button"
              onClick={() => {
                setPaused(true)
                addActivity({
                  actionType: 'stream_pause',
                  permissionType: 'native-token-stream',
                  status: 'confirmed',
                  message: 'Ticker paused (local)',
                })
              }}
              className="rounded-xl border border-zinc-500 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={() => {
                setPaused(false)
                addActivity({
                  actionType: 'stream_resume',
                  permissionType: 'native-token-stream',
                  status: 'confirmed',
                  message: 'Ticker resumed (local)',
                })
              }}
              className="rounded-xl border border-[#22C55E]/50 px-4 py-2 text-sm text-[#22C55E] hover:bg-[#22C55E]/10"
            >
              Resume
            </button>
          </>
        ) : null}
      </div>
      {streamOn ? (
        <div className="mt-3 rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 font-mono text-sm text-[#22C55E]">
          Streamed so far: {formatEther(streamedAmount)} BERA (demo accrual)
        </div>
      ) : null}
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
