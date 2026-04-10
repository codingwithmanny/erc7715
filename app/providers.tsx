'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { useState, type ReactNode } from 'react'
import { config } from '@/lib/wagmi'
import { ActivityLogProvider } from '@/contexts/ActivityLogContext'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { refetchOnWindowFocus: false },
        },
      }),
  )

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <ActivityLogProvider>{children}</ActivityLogProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
