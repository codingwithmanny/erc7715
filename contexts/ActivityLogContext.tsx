'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { ActivityEntry } from '@/types/permissions'
import type { Hex } from 'viem'

type AddActivityInput = Omit<ActivityEntry, 'id' | 'timestamp'> & {
  id?: string
  timestamp?: number
}

type ActivityLogContextValue = {
  entries: ActivityEntry[]
  addActivity: (e: AddActivityInput) => void
  updateActivity: (id: string, patch: Partial<Pick<ActivityEntry, 'status' | 'txHash' | 'message'>>) => void
  clear: () => void
  unsupported7715: boolean
  setUnsupported7715: (v: boolean) => void
}

const ActivityLogContext = createContext<ActivityLogContextValue | null>(null)

function randomId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function ActivityLogProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<ActivityEntry[]>([])
  const [unsupported7715, setUnsupported7715] = useState(false)

  const addActivity = useCallback((e: AddActivityInput) => {
    const entry: ActivityEntry = {
      id: e.id ?? randomId(),
      timestamp: e.timestamp ?? Date.now(),
      actionType: e.actionType,
      permissionType: e.permissionType,
      txHash: e.txHash,
      status: e.status,
      message: e.message,
    }
    setEntries((prev) => [entry, ...prev].slice(0, 200))
  }, [])

  const updateActivity = useCallback(
    (id: string, patch: Partial<Pick<ActivityEntry, 'status' | 'txHash' | 'message'>>) => {
      setEntries((prev) =>
        prev.map((x) => (x.id === id ? { ...x, ...patch } : x)),
      )
    },
    [],
  )

  const clear = useCallback(() => setEntries([]), [])

  const value = useMemo(
    () => ({
      entries,
      addActivity,
      updateActivity,
      clear,
      unsupported7715,
      setUnsupported7715,
    }),
    [entries, addActivity, updateActivity, clear, unsupported7715],
  )

  return <ActivityLogContext.Provider value={value}>{children}</ActivityLogContext.Provider>
}

export function useActivityLog() {
  const ctx = useContext(ActivityLogContext)
  if (!ctx) throw new Error('useActivityLog must be used within ActivityLogProvider')
  return ctx
}

export function useOptionalActivityLog() {
  return useContext(ActivityLogContext)
}

/** Helper for sections */
export function logTx(
  add: ActivityLogContextValue['addActivity'],
  update: ActivityLogContextValue['updateActivity'],
  base: Omit<AddActivityInput, 'status' | 'txHash'>,
  promise: Promise<Hex | undefined>,
) {
  const id = randomId()
  add({ ...base, id, status: 'pending' })
  promise
    .then((hash) => {
      if (hash) update(id, { status: 'confirmed', txHash: hash })
      else update(id, { status: 'confirmed' })
    })
    .catch((err: unknown) => {
      update(id, {
        status: 'failed',
        message: err instanceof Error ? err.message : String(err),
      })
    })
}
