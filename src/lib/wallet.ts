import {
  createPublicClient,
  createWalletClient,
  custom,
  formatEther,
  type Address,
  type EIP1193Provider,
} from 'viem'
import { mainnet } from 'viem/chains'

export const chain = mainnet

let _publicClient: ReturnType<typeof createPublicClient> | null = null

export function getPublicClient() {
  if (!_publicClient) {
    _publicClient = createPublicClient({
      chain,
      transport: custom(getEthereumProvider()),
    })
  }
  return _publicClient
}

function getEthereumProvider(): EIP1193Provider {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('未检测到钱包，请安装 MetaMask 等浏览器钱包')
  }
  return window.ethereum
}

export function createBrowserWalletClient() {
  return createWalletClient({
    chain,
    transport: custom(getEthereumProvider()),
  })
}

export async function connectWallet(): Promise<Address> {
  const walletClient = createBrowserWalletClient()
  const [address] = await walletClient.requestAddresses()
  return address
}

export async function getBalance(address: Address): Promise<string> {
  const balance = await getPublicClient().getBalance({ address })
  return formatEther(balance)
}

export async function disconnectWallet(): Promise<void> {
  // 多数 EIP-1193 钱包不支持程序化断开，清除本地状态即可
}

declare global {
  interface Window {
    ethereum?: EIP1193Provider
  }
}
