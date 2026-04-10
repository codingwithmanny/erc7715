'use client'

import { useState } from 'react'
import { useActivityLog } from '@/contexts/ActivityLogContext'
import { BERASCAN_TX } from '@/lib/constants'

export function ActivityLog() {
  const { entries } = useActivityLog()
  const [open, setOpen] = useState(true)

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 border-t border-[#2A2A2A] bg-[#0A0A0A]/95 shadow-[0_-8px_32px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all ${
        open ? 'max-h-[40vh]' : 'max-h-12'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-[#F5A623] hover:text-[#FFB84D]"
      >
        <span>Activity log ({entries.length})</span>
        <span>{open ? '▼' : '▲'}</span>
      </button>
      {open ? (
        <div className="max-h-[min(32vh,320px)] overflow-y-auto border-t border-[#2A2A2A] px-4 pb-4">
          {entries.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">No events yet.</p>
          ) : (
            <ul className="space-y-2 pt-2">
              {entries.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-start gap-2 rounded-lg border border-[#2A2A2A] bg-[#1A1A1A] p-3 text-xs"
                >
                  <span className="text-zinc-500">
                    {new Date(e.timestamp).toLocaleTimeString()}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium uppercase ${
                      e.status === 'confirmed'
                        ? 'bg-emerald-500/15 text-[#22C55E]'
                        : e.status === 'failed'
                          ? 'bg-red-500/15 text-[#EF4444]'
                          : 'bg-amber-500/15 text-[#F59E0B]'
                    }`}
                  >
                    {e.status}
                  </span>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-medium text-zinc-300">
                    {e.actionType}
                  </span>
                  {e.permissionType ? (
                    <span className="font-mono text-[#F5A623]">{e.permissionType}</span>
                  ) : null}
                  {e.txHash ? (
                    <a
                      href={BERASCAN_TX(e.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-sky-400 underline hover:text-sky-300"
                    >
                      {e.txHash.slice(0, 10)}…
                    </a>
                  ) : null}
                  <span className="text-zinc-400">{e.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
