'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId, useReadContract, useWriteContract } from 'wagmi'
import { berachain } from 'wagmi/chains'
import { formatUnits, parseUnits } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { useGrantPermission } from '@/hooks/useERC7715'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { TOKEN_HONEY, PERIOD_SECONDS, type PeriodKey } from '@/lib/constants'
import { erc20Abi } from '@/lib/erc20Abi'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "erc20-token-transfer",
  "data": {
    "token": "<TOKEN_ADDRESS>",
    "allowance": "<AMOUNT_IN_WEI>",
    "period": "<SECONDS>",
    "start": "<UNIX_TIMESTAMP>"
  },
  "required": true
}`

export function ERC20Periodic() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { addActivity, setUnsupported7715 } = useActivityLog()
  const { writeContractAsync } = useWriteContract()

  const [token, setToken] = useState<string>(TOKEN_HONEY)
  const [amount, setAmount] = useState('100')
  const [period, setPeriod] = useState<PeriodKey>('day')
  const [periods, setPeriods] = useState('12')
  const [recipient, setRecipient] = useState('')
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

  const { data: balance } = useReadContract({
    address: token as `0x${string}`,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: berachain.id,
    query: { enabled: isConnected && !!address && !!token },
  })

  const allowanceWei = useMemo(() => {
    try {
      return parseUnits(amount || '0', dec)
    } catch {
      return 0n
    }
  }, [amount, dec])

  const permission = useMemo(() => {
    const start = Math.floor(Date.now() / 1000)
    return {
      type: 'erc20-token-transfer',
      data: {
        token,
        allowance: allowanceWei.toString(),
        period: String(PERIOD_SECONDS[period]),
        start: String(start),
        periods: periods || '1',
        recipient: recipient || address || '',
      },
      required: true,
    }
  }, [token, allowanceWei, period, periods, recipient, address])

  const onGrant = async () => {
    if (!address) return
    setLastMsg('')
    try {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30
      await grant(
        buildGrantRequest(address, chainId, expiry, [permission]),
      )
      setGranted(true)
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-token-transfer',
        status: 'confirmed',
        message: 'wallet_grantPermissions accepted',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'erc20-token-transfer',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  const transferAmount = useMemo(() => {
    try {
      return parseUnits(amount || '0', dec)
    } catch {
      return 0n
    }
  }, [amount, dec])

  const onTransfer = async () => {
    if (!address || !recipient) return
    setLastMsg('')
    try {
      const hash = await writeContractAsync({
        address: token as `0x${string}`,
        abi: erc20Abi,
        functionName: 'transfer',
        args: [recipient as `0x${string}`, transferAmount],
        chainId: chainId,
      })
      addActivity({
        actionType: 'tx',
        permissionType: 'erc20-token-transfer',
        status: 'pending',
        txHash: hash,
        message: 'ERC20 transfer',
      })
      setLastMsg(`Tx submitted: ${hash}`)
    } catch (e) {
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'tx',
        permissionType: 'erc20-token-transfer',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  return (
    <PermissionSection
      title="ERC20 Periodic Allowance"
      tag="erc20-token-transfer"
      borderClass="border-l-4 border-l-amber-500"
      description="Grants permission to transfer up to a set amount of tokens each period (for example 100 HONEY per day). The allowance resets each period. Suited to subscriptions or recurring payments."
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
          Allowance per period (human amount)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Period
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodKey)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white"
          >
            <option value="hour">1 hour</option>
            <option value="day">1 day</option>
            <option value="week">1 week</option>
            <option value="month">1 month</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Total periods
          <input
            value={periods}
            onChange={(e) => setPeriods(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Recipient
          <input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="0x…"
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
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
          <button
            type="button"
            onClick={() => void onTransfer()}
            className="rounded-xl border border-[#F5A623] px-4 py-2 text-sm font-semibold text-[#F5A623] hover:bg-[#F5A623]/10"
          >
            Trigger Transfer
          </button>
        ) : null}
      </div>
      <div className="mt-3 space-y-1 font-mono text-xs text-zinc-400">
        {balance !== undefined ? (
          <p>Your token balance: {formatUnits(balance, dec)}</p>
        ) : null}
        <p>
          Configured per period: {amount} tokens · Period {PERIOD_SECONDS[period]}s · Total periods{' '}
          {periods}
        </p>
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
