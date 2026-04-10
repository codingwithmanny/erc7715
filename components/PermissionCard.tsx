'use client'

import type { PermissionStatus } from '@/types/permissions'

type Props = {
  title: string
  permissionType: string
  status: PermissionStatus
  contractAddress?: string
  onRevoke?: () => void
  revokeLoading?: boolean
}

function badgeClass(state: PermissionStatus['state']) {
  switch (state) {
    case 'active':
      return 'bg-emerald-500/15 text-[#22C55E] ring-1 ring-[#22C55E]/40'
    case 'expired':
      return 'bg-red-500/15 text-[#EF4444] ring-1 ring-[#EF4444]/40'
    default:
      return 'bg-zinc-500/15 text-zinc-400 ring-1 ring-zinc-600/40'
  }
}

function formatCountdown(expiry?: number) {
  if (expiry === undefined) return null
  const now = Math.floor(Date.now() / 1000)
  const left = expiry - now
  if (left <= 0) return 'Expired'
  const h = Math.floor(left / 3600)
  const m = Math.floor((left % 3600) / 60)
  const s = left % 60
  if (h > 48) return `${Math.floor(h / 24)}d ${h % 24}h left`
  if (h > 0) return `${h}h ${m}m left`
  if (m > 0) return `${m}m ${s}s left`
  return `${s}s left`
}

export function PermissionCard({
  title,
  permissionType,
  status,
  contractAddress,
  onRevoke,
  revokeLoading,
}: Props) {
  const label =
    status.state === 'active' ? 'ACTIVE' : status.state === 'expired' ? 'EXPIRED' : 'INACTIVE'
  const countdown = status.state === 'active' ? formatCountdown(status.expiry) : null

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#2A2A2A] bg-[#141414] p-4 transition-all duration-300">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-white">{title}</p>
          <p className="font-mono text-xs text-zinc-500">{permissionType}</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide transition-colors duration-300 ${badgeClass(status.state)}`}
        >
          {label}
        </span>
      </div>
      {countdown ? <p className="text-xs text-zinc-400">Expires in: {countdown}</p> : null}
      {contractAddress ? (
        <p className="break-all font-mono text-xs text-zinc-400">
          Contract: {contractAddress}
        </p>
      ) : null}
      {status.state === 'active' && onRevoke && status.permissionId ? (
        <button
          type="button"
          disabled={revokeLoading}
          onClick={onRevoke}
          className="mt-1 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-50"
        >
          {revokeLoading ? 'Revoking…' : 'Revoke'}
        </button>
      ) : null}
      {status.state === 'active' && onRevoke && !status.permissionId ? (
        <p className="text-xs text-amber-500/90">
          Revoke via wallet if no permission id is exposed.
        </p>
      ) : null}
    </div>
  )
}
