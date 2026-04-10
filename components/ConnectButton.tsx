'use client'

import { useAccount, useBalance, useConnect, useDisconnect, useEnsName } from 'wagmi'
import { berachain, berachainTestnetbArtio } from 'wagmi/chains'
import { formatEther } from 'viem'

export function ConnectButton() {
  const { address, isConnected, chain, chainId: activeChainId } = useAccount()
  const { connect, connectors, isPending, error } = useConnect()
  const { disconnect } = useDisconnect()
  const balanceChainId =
    activeChainId === berachain.id || activeChainId === berachainTestnetbArtio.id
      ? activeChainId
      : berachain.id

  const { data: balance } = useBalance({
    address,
    chainId: balanceChainId,
    query: { enabled: !!address },
  })
  const { data: ens } = useEnsName({
    address,
    chainId: 1,
    query: { enabled: !!address },
  })

  const metaMask = connectors.find((c) => c.id === 'metaMask' || c.name === 'MetaMask')

  if (!isConnected || !address) {
    return (
      <div className="flex flex-col items-stretch gap-2 sm:items-end">
        <button
          type="button"
          disabled={isPending || !metaMask}
          onClick={() => metaMask && connect({ connector: metaMask, chainId: berachain.id })}
          className="rounded-xl bg-[#F5A623] px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-[#FFB84D] disabled:opacity-50"
        >
          {isPending ? 'Connecting…' : 'Connect MetaMask'}
        </button>
        {error ? <p className="max-w-xs text-right text-xs text-red-400">{error.message}</p> : null}
        {!metaMask ? (
          <p className="max-w-xs text-right text-xs text-amber-400">Install MetaMask to connect.</p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-stretch gap-2 text-right sm:items-end">
      <div className="font-mono text-xs text-zinc-300">
        <div>{ens ? `${ens} · ` : null}</div>
        <div className="break-all">{address}</div>
      </div>
      <div className="text-xs text-zinc-400">
        Network: <span className="text-[#F5A623]">{chain?.name ?? 'Unknown'}</span>
      </div>
      <div className="font-mono text-xs text-zinc-300">
        Balance:{' '}
        {balance
          ? `${formatEther(balance.value)} ${balance.symbol}`
          : '…'}
      </div>
      <button
        type="button"
        onClick={() => disconnect()}
        className="rounded-lg border border-[#2A2A2A] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-[#F5A623]/50 hover:text-white"
      >
        Disconnect
      </button>
    </div>
  )
}
