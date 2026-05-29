import { AppKitButton, useAppKitAccount } from '@reown/appkit/react'
import { useState } from 'react'
import { formatEther } from 'viem'
import { useTokenBankActions } from '../hooks/useTokenBankActions'
import {
  MY_TOKEN2612_ADDRESS,
  TOKEN_BANK_ADDRESS,
  tokenBankChainId,
} from '../lib/contracts'
import { parseTokenAmount } from '../lib/parseInput'
import './Home.css'
import './TokenBank.css'

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const actionLabels: Record<string, string> = {
  sign: 'EIP-2612 签名中…',
  deposit: 'permitDeposit 提交中…',
  approvePermit2: '授权 Permit2 中…',
  signPermit2: 'Permit2 签名中…',
  depositPermit2: 'depositWithPermit2 提交中…',
}

const explorerBase = 'https://sepolia.etherscan.io'

export default function TokenBankPage() {
  const { address, isConnected } = useAppKitAccount()
  const [permitAmountInput, setPermitAmountInput] = useState('')
  const [permit2AmountInput, setPermit2AmountInput] = useState('')
  const [txError, setTxError] = useState<string | null>(null)
  const [txSuccess, setTxSuccess] = useState<string | null>(null)

  const {
    permitDeposit,
    depositWithPermit2,
    bankBalance,
    walletBalance,
    permit2Address,
    isPermit2Approved,
    pendingAction,
    isPending,
    lastTxHash,
    refetchBalances,
  } = useTokenBankActions(address as `0x${string}` | undefined)

  const runDeposit = async (
    amountInput: string,
    action: (amount: bigint) => Promise<`0x${string}`>,
    clearInput: () => void,
  ) => {
    setTxError(null)
    setTxSuccess(null)

    const amount = parseTokenAmount(amountInput)
    if (amount === undefined) {
      setTxError('请输入有效的存款数量')
      return
    }
    if (amount > walletBalance) {
      setTxError('钱包 MTK2612 余额不足')
      return
    }

    try {
      const hash = await action(amount)
      setTxSuccess(hash)
      clearInput()
    } catch (err) {
      setTxError(err instanceof Error ? err.message : '存款失败')
    }
  }

  return (
    <div className="home token-bank-page">
      <header className="home-header">
        <h1>TokenBank</h1>
        <p className="subtitle">离线签名授权存款（EIP-2612 / Permit2）</p>
      </header>

      <main className="card">
        <div className="appkit-connect">
          <AppKitButton />
        </div>

        <p className="section-desc">
          MyToken2612{' '}
          <a
            href={`${explorerBase}/address/${MY_TOKEN2612_ADDRESS}#code`}
            target="_blank"
            rel="noreferrer"
          >
            {shortenAddress(MY_TOKEN2612_ADDRESS)}
          </a>
          ，TokenBank{' '}
          <a
            href={`${explorerBase}/address/${TOKEN_BANK_ADDRESS}#code`}
            target="_blank"
            rel="noreferrer"
          >
            {shortenAddress(TOKEN_BANK_ADDRESS)}
          </a>
          ，Sepolia Chain ID {tokenBankChainId}
        </p>

        {!isConnected || !address ? (
          <p className="listing-hint">连接钱包后可进行离线签名存款</p>
        ) : (
          <>
            <div className="balance-grid">
              <div className="balance-card">
                <span className="label">钱包 MTK2612</span>
                <span className="value">{formatEther(walletBalance)}</span>
              </div>
              <div className="balance-card">
                <span className="label">银行内余额</span>
                <span className="value">{formatEther(bankBalance)}</span>
              </div>
            </div>

            {permit2Address && (
              <p className="listing-hint">
                Permit2{' '}
                <a
                  href={`${explorerBase}/address/${permit2Address}#code`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {shortenAddress(permit2Address)}
                </a>
                ，代币授权状态：{isPermit2Approved ? '已授权' : '未授权（首次使用会自动 approve）'}
              </p>
            )}

            <div className="action-block">
              <h3 className="action-title">permitDeposit 存款</h3>
              <p className="action-desc">
                签署 EIP-2612 Permit 授权 TokenBank 划转，无需事先 approve
              </p>
              <div className="listing-input-row">
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="存款数量 (MTK2612)"
                  value={permitAmountInput}
                  onChange={(e) => setPermitAmountInput(e.target.value)}
                  disabled={isPending}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isPending}
                onClick={() =>
                  void runDeposit(permitAmountInput, permitDeposit, () =>
                    setPermitAmountInput(''),
                  )
                }
              >
                {pendingAction === 'sign' || pendingAction === 'deposit'
                  ? actionLabels[pendingAction]
                  : 'EIP-2612 签名并存款'}
              </button>
            </div>

            <div className="action-block">
              <h3 className="action-title">depositWithPermit2 存款</h3>
              <p className="action-desc">
                1. 首次需对 Permit2 合约 approve 代币（自动处理）
                <br />
                2. 签署 Permit2 PermitTransferFrom（spender 为 TokenBank）
                <br />
                3. 提交 depositWithPermit2 完成存款
              </p>
              <div className="listing-input-row">
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="存款数量 (MTK2612)"
                  value={permit2AmountInput}
                  onChange={(e) => setPermit2AmountInput(e.target.value)}
                  disabled={isPending}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isPending}
                onClick={() =>
                  void runDeposit(permit2AmountInput, depositWithPermit2, () =>
                    setPermit2AmountInput(''),
                  )
                }
              >
                {pendingAction === 'approvePermit2' ||
                pendingAction === 'signPermit2' ||
                pendingAction === 'depositPermit2'
                  ? actionLabels[pendingAction]
                  : 'Permit2 签名并存款'}
              </button>
            </div>

            <button
              type="button"
              className="btn btn-outline refresh-balances"
              onClick={() => refetchBalances()}
            >
              刷新余额
            </button>
          </>
        )}

        {txError && <div className="alert alert-error">{txError}</div>}

        {(txSuccess || lastTxHash) && (
          <div className="alert alert-success">
            存款成功{' '}
            <a
              href={`${explorerBase}/tx/${txSuccess ?? lastTxHash}`}
              target="_blank"
              rel="noreferrer"
            >
              查看 Etherscan
            </a>
          </div>
        )}
      </main>
    </div>
  )
}
