import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { mainnet, sepolia } from '@reown/appkit/networks'
import { createConfig, http, injected } from 'wagmi'

export const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? ''

export const hasAppKit = Boolean(projectId)

export const networks = [mainnet, sepolia] as const

/** 连接钱包后默认切换到此链 */
export const defaultChain = sepolia

export const metadata = {
  name: 'web3-web',
  description: 'Web3 钱包连接',
  url: 'http://localhost:5173',
  icons: ['https://avatars.githubusercontent.com/u/179229932'],
}

export const wagmiAdapter = hasAppKit
  ? new WagmiAdapter({
      networks: [...networks],
      projectId,
      ssr: false,
    })
  : null

if (wagmiAdapter) {
  createAppKit({
    adapters: [wagmiAdapter],
    networks: [...networks],
    defaultNetwork: defaultChain,
    projectId,
    metadata,
    themeMode: 'dark',
    features: {
      analytics: false,
    },
  })
}

export const wagmiConfig = wagmiAdapter
  ? wagmiAdapter.wagmiConfig
  : createConfig({
      chains: [mainnet, sepolia],
      connectors: [injected()],
      transports: {
        [mainnet.id]: http(),
        [sepolia.id]: http(),
      },
    })
