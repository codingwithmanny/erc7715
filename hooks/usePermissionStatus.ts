'use client'

import { useMemo } from 'react'
import type { PermissionStatus } from '@/types/permissions'
import { FEATURE_PERMISSION_TYPES } from '@/lib/permissionTypes'
import { useGetPermissions } from '@/hooks/useERC7715'

function pickExpiry(entry: Record<string, unknown>): number | undefined {
  if (typeof entry.expiry === 'number') return entry.expiry
  const data = entry.data
  if (data && typeof data === 'object' && 'expiry' in data && typeof (data as { expiry: unknown }).expiry === 'number')
    return (data as { expiry: number }).expiry
  return undefined
}

function pickId(entry: Record<string, unknown>): string | undefined {
  if (typeof entry.id === 'string') return entry.id
  if (typeof entry.permissionId === 'string') return entry.permissionId
  return undefined
}

function normalizeList(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((x): x is Record<string, unknown> => x !== null && typeof x === 'object')
}

export function usePermissionStatus(connected: boolean) {
  const { data, isLoading, error, refetch, isFetching } = useGetPermissions(connected)

  const map = useMemo(() => {
    const list = normalizeList(data)
    const now = Math.floor(Date.now() / 1000)
    const result: Record<string, PermissionStatus> = {}

    for (const f of FEATURE_PERMISSION_TYPES) {
      const match = list.find((p) => p.type === f.id || p.type === f.tag)
      if (!match) {
        result[f.id] = { state: 'inactive' }
        continue
      }
      const expiry = pickExpiry(match)
      const permissionId = pickId(match)
      if (expiry !== undefined && expiry <= now) {
        result[f.id] = { state: 'expired', expiry, permissionId, raw: match }
      } else {
        result[f.id] = {
          state: 'active',
          expiry,
          permissionId,
          raw: match,
        }
      }
    }
    return result
  }, [data])

  return {
    statusByType: map,
    isLoading,
    isFetching,
    error,
    refetch,
    rawPermissions: data,
  }
}
