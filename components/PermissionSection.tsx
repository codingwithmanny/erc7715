'use client'

import { useState, type ReactNode } from 'react'
import { JsonCode } from '@/components/JsonCode'

type Props = {
  title: string
  tag: string
  description: string
  borderClass: string
  examplePayload: string
  children: ReactNode
}

export function PermissionSection({
  title,
  tag,
  description,
  borderClass,
  examplePayload,
  children,
}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <section
      className={`rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] pl-4 ${borderClass}`}
    >
      <div className="p-5 pl-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <span className="rounded-md bg-[#2A2A2A] px-2 py-0.5 font-mono text-xs text-[#F5A623]">
            {tag}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">{description}</p>

        <div className="mb-4">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="text-sm font-medium text-[#F5A623] transition-colors hover:text-[#FFB84D]"
          >
            {open ? '▼ Hide' : '▶ Show'} wallet_grantPermissions payload example
          </button>
          {open ? (
            <div className="mt-2">
              <JsonCode code={examplePayload} />
            </div>
          ) : null}
        </div>

        {children}
      </div>
    </section>
  )
}
