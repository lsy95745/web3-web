import { useConnectionEffect, useSwitchChain } from 'wagmi'
import { defaultChain } from '../lib/appkit'

/** 连接钱包后若不在 Sepolia，自动切换 */
export function useAutoSwitchToSepolia() {
  const { switchChainAsync } = useSwitchChain()

  useConnectionEffect({
    onConnect({ chainId }) {
      if (chainId === defaultChain.id) return
      void switchChainAsync({ chainId: defaultChain.id }).catch(() => {
        // 用户拒绝切链或钱包不支持时忽略
      })
    },
  })
}
