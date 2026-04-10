'use client'

import { useAccount } from 'wagmi'
import { ConnectButton } from '@/components/ConnectButton'
import { StatusDashboard } from '@/components/StatusDashboard'
import { ActivityLog } from '@/components/ActivityLog'
import { UnsupportedBanner } from '@/components/UnsupportedBanner'
import { usePermissionStatus } from '@/hooks/usePermissionStatus'
import { ERC20Periodic } from '@/sections/ERC20Periodic'
import { ERC20Streaming } from '@/sections/ERC20Streaming'
import { ERC20Revocation } from '@/sections/ERC20Revocation'
import { NativePeriodic } from '@/sections/NativePeriodic'
import { NativeStreaming } from '@/sections/NativeStreaming'
import { ContractCall } from '@/sections/ContractCall'
import { SessionKey } from '@/sections/SessionKey'
import { BatchPermissions } from '@/sections/BatchPermissions'

export default function Home() {
  const { isConnected } = useAccount()
  const { statusByType } = usePermissionStatus(isConnected)

  return (
    <div className="flex min-h-full flex-col pb-40">
      <header className="border-b border-[#2A2A2A] bg-[#0A0A0A]/90">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              🐻 ERC-7715 Advanced Permissions
            </h1>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              MetaMask session-scoped permissions on Berachain
            </p>
          </div>
          <ConnectButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-10">
        <UnsupportedBanner />

        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#F5A623]">
            Permission status
          </h2>
          <StatusDashboard connected={isConnected} statusByType={statusByType} />
        </section>

        <div className="space-y-10">
          <ERC20Periodic />
          <ERC20Streaming />
          <ERC20Revocation />
          <NativePeriodic />
          <NativeStreaming />
          <ContractCall />
          <SessionKey />
          <BatchPermissions />
        </div>
      </main>

      <ActivityLog />
    </div>
  )
}
