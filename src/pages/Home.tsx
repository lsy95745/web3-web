import { useCallback, useEffect, useState } from 'react'
import type { Address } from 'viem'
import {
  connectWallet,
  createBrowserWalletClient,
  disconnectWallet,
  getBalance,
} from '../lib/wallet'
import './Home.css'

function shortenAddress(address: Address) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export default function Home() {
  const [address, setAddress] = useState<Address | null>(null)
  const [balance, setBalance] = useState<string | null>(null)
  const [chainId, setChainId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshAccount = useCallback(async (addr: Address) => {
    const [bal, id] = await Promise.all([
      getBalance(addr),
      createBrowserWalletClient().getChainId(),
    ])
    setBalance(bal)
    setChainId(id)
  }, [])

  const handleDisconnect = useCallback(async () => {
    await disconnectWallet()
    setAddress(null)
    setBalance(null)
    setChainId(null)
    setError(null)
  }, [])

  const handleConnect = async () => {
    setLoading(true)
    setError(null)
    try {
      const addr = await connectWallet()
      setAddress(addr)
      await refreshAccount(addr)
    } catch (err) {
      const message = err instanceof Error ? err.message : '连接失败'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!window.ethereum) return

    const onAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        void handleDisconnect()
        return
      }
      const addr = accounts[0] as Address
      setAddress(addr)
      void refreshAccount(addr)
    }

    const onChainChanged = () => {
      window.location.reload()
    }

    window.ethereum.on?.('accountsChanged', onAccountsChanged)
    window.ethereum.on?.('chainChanged', onChainChanged)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', onAccountsChanged)
      window.ethereum?.removeListener?.('chainChanged', onChainChanged)
    }
  }, [refreshAccount, handleDisconnect])

  const hasWallet = typeof window !== 'undefined' && !!window.ethereum

  return (
    <div className="home">
      <header className="home-header">
        <h1>Web3 钱包连接</h1>
        <p className="subtitle">基于 React + Vite + viem</p>
      </header>

      <main className="card">
        {!hasWallet && (
          <div className="alert alert-warning">
            未检测到浏览器钱包。请安装{' '}
            <a
              href="https://metamask.io/"
              target="_blank"
              rel="noreferrer"
            >
              MetaMask
            </a>{' '}
            后刷新页面。
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {!address ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleConnect()}
            disabled={!hasWallet || loading}
          >
            {loading ? '连接中...' : '连接钱包'}
          </button>
        ) : (
          <div className="account">
            <div className="row">
              <span className="label">地址</span>
              <code className="value">{shortenAddress(address)}</code>
            </div>
            <div className="row">
              <span className="label">完整地址</span>
              <code className="value address-full">{address}</code>
            </div>
            {balance !== null && (
              <div className="row">
                <span className="label">余额 (ETH)</span>
                <span className="value">{Number(balance).toFixed(6)}</span>
              </div>
            )}
            {chainId !== null && (
              <div className="row">
                <span className="label">链 ID</span>
                <span className="value">{chainId}</span>
              </div>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void refreshAccount(address)}
              >
                刷新
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => void handleDisconnect()}
              >
                断开
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
