'use client'

import { useActivityLog } from '@/contexts/ActivityLogContext'

export function UnsupportedBanner() {
  const { unsupported7715, setUnsupported7715 } = useActivityLog()

  if (!unsupported7715) return null

  return (
    <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      <p>
        This wallet answered with JSON-RPC <code className="font-mono text-amber-200">-32601</code>{' '}
        (method not found) or similar for{' '}
        <code className="font-mono text-amber-200">wallet_grantPermissions</code>—ERC-7715 is not
        enabled in this build. Try{' '}
        <span className="text-amber-100">MetaMask Flask</span> or a MetaMask release that ships
        advanced permissions.
      </p>
      <button
        type="button"
        onClick={() => setUnsupported7715(false)}
        className="shrink-0 text-amber-300 underline hover:text-amber-100"
      >
        Dismiss
      </button>
    </div>
  )
}
