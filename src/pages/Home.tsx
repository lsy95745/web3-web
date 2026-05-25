import { AppKitButton, AppKitNetworkButton, useAppKitAccount } from '@reown/appkit/react'
import { formatEther } from 'viem'
import {
  useBalance,
  useChainId,
  useChains,
  useConnection,
  useDisconnect,
  useSwitchChain,
} from 'wagmi'
import { NFTMarketPanel } from '../components/NFTMarketPanel'
import { defaultChain, hasAppKit } from '../lib/appkit'
import './Home.css'

function shortenAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export default function Home() {
  const { address, isConnected } = useAppKitAccount()
  const { connector } = useConnection()
  const chainId = useChainId()
  const chains = useChains()
  const { disconnect } = useDisconnect()
  const { switchChain, isPending: isSwitchingChain } = useSwitchChain()

  const { data: balance, refetch: refetchBalance } = useBalance({
    address: address as `0x${string}` | undefined,
  })

  const currentChain = chains.find((c) => c.id === chainId)

  return (
    <div className="home">
      <header className="home-header">
        <h1>Web3 钱包连接</h1>
        <p className="subtitle">React + Vite + AppKit + wagmi</p>
      </header>

      <main className="card">
        {!hasAppKit && (
          <div className="alert alert-warning">
            未配置 AppKit。请在项目根目录创建 <code>.env</code> 并设置{' '}
            <code>VITE_WALLETCONNECT_PROJECT_ID</code>（在{' '}
            <a
              href="https://dashboard.reown.com/"
              target="_blank"
              rel="noreferrer"
            >
              Reown Dashboard
            </a>{' '}
            申请 Project ID）。
          </div>
        )}

        <div className="appkit-connect">
          <AppKitButton />
        </div>

        {isConnected && address ? (
          <div className="account">
            <div className="chain-section">
              <span className="label">当前网络</span>
              <span className="value">
                {currentChain?.name ?? `Chain ${chainId}`}
                {chainId === defaultChain.id && (
                  <span className="chain-badge">默认</span>
                )}
              </span>
              <div className="chain-switch">
                {chains.map((chain) => (
                  <button
                    key={chain.id}
                    type="button"
                    className={
                      chainId === chain.id
                        ? 'btn btn-chain active'
                        : 'btn btn-chain'
                    }
                    disabled={chainId === chain.id || isSwitchingChain}
                    onClick={() => switchChain({ chainId: chain.id })}
                  >
                    {chain.name}
                  </button>
                ))}
                {hasAppKit && <AppKitNetworkButton />}
              </div>
              <p className="chain-hint">
                连接钱包后将自动切换到 {defaultChain.name}；也可手动切换网络。
              </p>
            </div>

            <div className="row">
              <span className="label">连接方式</span>
              <span className="value">{connector?.name ?? '—'}</span>
            </div>
            <div className="row">
              <span className="label">地址</span>
              <code className="value">{shortenAddress(address)}</code>
            </div>
            <div className="row">
              <span className="label">完整地址</span>
              <code className="value address-full">{address}</code>
            </div>
            {balance !== undefined && (
              <div className="row">
                <span className="label">余额 ({balance.symbol})</span>
                <span className="value">
                  {Number(formatEther(balance.value)).toFixed(6)}
                </span>
              </div>
            )}
            <div className="row">
              <span className="label">链 ID</span>
              <span className="value">{chainId}</span>
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void refetchBalance()}
              >
                刷新
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => disconnect()}
              >
                断开
              </button>
            </div>
          </div>
        ) : (
          <p className="connect-hint">
            点击上方按钮连接钱包，连接后将自动切换到 {defaultChain.name}。
          </p>
        )}

        <NFTMarketPanel
          isConnected={Boolean(isConnected && address)}
          address={address as `0x${string}` | undefined}
        />
      </main>
    </div>
  )
}
