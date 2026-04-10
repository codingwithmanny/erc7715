'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { parseEther, parseAbiItem, toFunctionSelector, type AbiFunction } from 'viem'
import { PermissionSection } from '@/components/PermissionSection'
import { JsonCode } from '@/components/JsonCode'
import { useGrantPermission } from '@/hooks/useERC7715'
import { buildGrantRequest } from '@/lib/buildGrantRequest'
import { TOKEN_HONEY } from '@/lib/constants'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { isUnsupported7715Error, friendlyWalletMessage } from '@/lib/grantErrors'

const EXAMPLE = `{
  "type": "contract-call",
  "data": {
    "address": "<CONTRACT_ADDRESS>",
    "abi": [...],
    "functions": ["transfer(address,uint256)"],
    "valueLimit": "<WEI>"
  }
}`

export function ContractCall() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { grant, isLoading, error } = useGrantPermission()
  const { addActivity, setUnsupported7715 } = useActivityLog()

  const [contract, setContract] = useState<string>(TOKEN_HONEY)
  const [selectorInput, setSelectorInput] = useState('0xa9059cbb')
  const [fnSig, setFnSig] = useState('transfer(address,uint256)')
  const [maxValueBera, setMaxValueBera] = useState('0')
  const [maxCalls, setMaxCalls] = useState('0')
  const [expiryLocal, setExpiryLocal] = useState(() => {
    const d = new Date()
    d.setHours(d.getHours() + 24)
    return d.toISOString().slice(0, 16)
  })
  const [lastMsg, setLastMsg] = useState('')

  const computedSelector = useMemo(() => {
    try {
      const item = parseAbiItem(`function ${fnSig}`) as AbiFunction
      return toFunctionSelector(item)
    } catch {
      return null
    }
  }, [fnSig])

  const abiTuple = useMemo(() => {
    try {
      return [parseAbiItem(`function ${fnSig}`) as AbiFunction]
    } catch {
      return [] as AbiFunction[]
    }
  }, [fnSig])

  const permission = useMemo(() => {
    let valueLimit = '0'
    try {
      valueLimit = parseEther(maxValueBera || '0').toString()
    } catch {
      valueLimit = '0'
    }
    const expiryUnix = Math.floor(new Date(expiryLocal).getTime() / 1000)
    return {
      type: 'contract-call',
      data: {
        address: contract,
        abi: abiTuple,
        functions: [fnSig],
        functionSelector: selectorInput || computedSelector || '',
        valueLimit,
        maxCalls: maxCalls || '0',
        expiry: String(expiryUnix),
      },
    }
  }, [contract, abiTuple, fnSig, selectorInput, computedSelector, maxValueBera, maxCalls, expiryLocal])

  const applySelectorFromSig = () => {
    if (computedSelector) setSelectorInput(computedSelector)
  }

  const onGrant = async () => {
    if (!address) return
    setLastMsg('')
    try {
      const expiryUnix = Math.floor(new Date(expiryLocal).getTime() / 1000)
      const outerExpiry = Math.max(expiryUnix, Math.floor(Date.now() / 1000) + 3600)
      await grant(buildGrantRequest(address, chainId, outerExpiry, [permission]))
      addActivity({
        actionType: 'grant',
        permissionType: 'contract-call',
        status: 'confirmed',
        message: 'Contract call permission granted',
      })
    } catch (e) {
      if (isUnsupported7715Error(e)) setUnsupported7715(true)
      setLastMsg(friendlyWalletMessage(e))
      addActivity({
        actionType: 'grant',
        permissionType: 'contract-call',
        status: 'failed',
        message: friendlyWalletMessage(e),
      })
    }
  }

  return (
    <PermissionSection
      title="Contract Call Permission"
      tag="contract-call"
      borderClass="border-l-4 border-l-cyan-500"
      description="Restrict calls to specific contract functions with optional per-call value limits and call counts—the most flexible ERC-7715 permission shape."
      examplePayload={EXAMPLE}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Contract address
          <input
            value={contract}
            onChange={(e) => setContract(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Function selector (0x…)
          <input
            value={selectorInput}
            onChange={(e) => setSelectorInput(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          ABI function signature (computes selector)
          <div className="flex flex-wrap gap-2">
            <input
              value={fnSig}
              onChange={(e) => setFnSig(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
            />
            <button
              type="button"
              onClick={applySelectorFromSig}
              className="rounded-lg border border-[#2A2A2A] px-3 py-2 text-xs text-[#F5A623] hover:border-[#F5A623]/50"
            >
              Apply selector
            </button>
          </div>
          {computedSelector ? (
            <span className="font-mono text-xs text-zinc-500">Computed: {computedSelector}</span>
          ) : null}
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Max value per call (BERA)
          <input
            value={maxValueBera}
            onChange={(e) => setMaxValueBera(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          Max calls (0 = unlimited)
          <input
            value={maxCalls}
            onChange={(e) => setMaxCalls(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
        <label className="col-span-full flex flex-col gap-1 text-xs text-zinc-400">
          Permission expiry (local time)
          <input
            type="datetime-local"
            value={expiryLocal}
            onChange={(e) => setExpiryLocal(e.target.value)}
            className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-white"
          />
        </label>
      </div>
      <p className="mt-3 text-xs text-zinc-500">Live permission object (sent to wallet):</p>
      <JsonCode code={JSON.stringify(permission, null, 2)} />
      <div className="mt-4">
        <button
          type="button"
          disabled={!isConnected || isLoading}
          onClick={() => void onGrant()}
          className="rounded-xl bg-[#F5A623] px-4 py-2 text-sm font-semibold text-black hover:bg-[#FFB84D] disabled:opacity-50"
        >
          {isLoading ? 'Requesting…' : 'Request Permission'}
        </button>
      </div>
      <div className="mt-2 text-xs text-zinc-400">
        {error ? <p className="text-red-400">{error.message}</p> : null}
        {lastMsg ? <p className="text-amber-200/90">{lastMsg}</p> : null}
      </div>
    </PermissionSection>
  )
}
