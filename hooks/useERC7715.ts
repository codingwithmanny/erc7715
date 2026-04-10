'use client'

import { useCallback, useState } from 'react'
import { useAccount } from 'wagmi'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { GrantPermissionRequest } from '@/types/permissions'

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

async function getProvider(connector: ReturnType<typeof useAccount>['connector']) {
  if (!connector) return undefined
  const p = (await connector.getProvider?.()) as EthereumProvider | undefined
  return p?.request ? p : undefined
}

export function useGrantPermission() {
  const { connector } = useAccount()
  const queryClient = useQueryClient()
  const [grantedPermission, setGrantedPermission] = useState<unknown>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const grant = useCallback(
    async (request: GrantPermissionRequest) => {
      setIsLoading(true)
      setError(null)
      setGrantedPermission(null)
      try {
        const provider = await getProvider(connector)
        if (!provider) throw new Error('No wallet provider. Connect MetaMask.')
        const result = await provider.request({
          method: 'wallet_grantPermissions',
          params: [request],
        })
        setGrantedPermission(result)
        await queryClient.invalidateQueries({ queryKey: ['walletPermissions'] })
        return result
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e))
        setError(err)
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [connector, queryClient],
  )

  return { grant, isLoading, error, grantedPermission, clearError: () => setError(null) }
}

export function useGetPermissions(enabled: boolean) {
  const { connector } = useAccount()

  return useQuery({
    queryKey: ['walletPermissions', connector?.uid],
    queryFn: async () => {
      const provider = await getProvider(connector)
      if (!provider) return [] as unknown[]
      try {
        const result = await provider.request({
          method: 'wallet_getPermissions',
          params: [],
        })
        if (Array.isArray(result)) return result
        if (result && typeof result === 'object' && 'permissions' in result) {
          const inner = (result as { permissions?: unknown }).permissions
          return Array.isArray(inner) ? inner : []
        }
        return []
      } catch {
        return [] as unknown[]
      }
    },
    enabled: enabled && !!connector,
    refetchInterval: 30_000,
    staleTime: 15_000,
  })
}

export function useRevokePermission() {
  const { connector } = useAccount()
  const queryClient = useQueryClient()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const revoke = useCallback(
    async (permissionId: string) => {
      setIsLoading(true)
      setError(null)
      try {
        const provider = await getProvider(connector)
        if (!provider) throw new Error('No wallet provider.')
        await provider.request({
          method: 'wallet_revokePermissions',
          params: [{ id: permissionId }],
        })
        await queryClient.invalidateQueries({ queryKey: ['walletPermissions'] })
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e))
        setError(err)
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [connector, queryClient],
  )

  return { revoke, isLoading, error }
}
