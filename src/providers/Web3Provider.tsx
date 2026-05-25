import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { WagmiProvider } from 'wagmi'
import { AutoSwitchChain } from '../components/AutoSwitchChain'
import { wagmiConfig } from '../lib/appkit'

const queryClient = new QueryClient()

export function Web3Provider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AutoSwitchChain />
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}
