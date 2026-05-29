import { readContract, waitForTransactionReceipt } from '@wagmi/core'
import { useCallback, useState } from 'react'
import { maxUint256, parseSignature } from 'viem'
import { useReadContract, useSignTypedData, useWriteContract } from 'wagmi'
import { wagmiConfig } from '../lib/appkit'
import {
  MY_TOKEN2612_ADDRESS,
  MY_TOKEN2612_NAME,
  TOKEN_BANK_ADDRESS,
  myToken2612Abi,
  tokenBankAbi,
  tokenBankChainId,
} from '../lib/contracts'
import { buildPermit2TransferTypedData, generatePermit2Nonce } from '../lib/permit2'

/** EIP-2612 Permit 的 EIP-712 类型定义（MyToken2612 标准） */
const permitTypes = {
  Permit: [
    { name: 'owner', type: 'address' },
    { name: 'spender', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

/** 当前进行中的操作，供 UI 展示加载状态 */
export type TokenBankAction =
  | 'sign' // EIP-2612 离线签名
  | 'deposit' // 提交 permitDeposit 交易
  | 'approvePermit2' // 向 Permit2 授权代币（首次）
  | 'signPermit2' // Permit2 PermitTransferFrom 离线签名
  | 'depositPermit2' // 提交 depositWithPermit2 交易

/**
 * TokenBank 页面交互逻辑：余额查询 + 两种离线签名存款方式
 *
 * 1. permitDeposit — 代币自带 EIP-2612，签名后直接存款，无需事先 approve
 * 2. depositWithPermit2 — Uniswap Permit2 签名转账，需先 approve Permit2
 */
export function useTokenBankActions(address: `0x${string}` | undefined) {
  const { signTypedDataAsync } = useSignTypedData()
  const { writeContractAsync, isPending: isWritePending } = useWriteContract()
  const [pendingAction, setPendingAction] = useState<TokenBankAction | null>(null)
  const [lastTxHash, setLastTxHash] = useState<`0x${string}` | undefined>()

  // --- 链上只读数据 ---

  /** 用户在 TokenBank 内的存款余额 */
  const { data: bankBalanceRaw, refetch: refetchBankBalance } = useReadContract({
    address: TOKEN_BANK_ADDRESS,
    abi: tokenBankAbi,
    functionName: 'balances',
    args: address ? [address] : undefined,
    chainId: tokenBankChainId,
    query: { enabled: Boolean(address) },
  })

  /** 用户钱包中的 MTK2612 余额 */
  const { data: walletBalanceRaw, refetch: refetchWalletBalance } = useReadContract({
    address: MY_TOKEN2612_ADDRESS,
    abi: myToken2612Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: tokenBankChainId,
    query: { enabled: Boolean(address) },
  })

  /** TokenBank 部署时绑定的 Permit2 合约地址 */
  const { data: permit2AddressRaw, refetch: refetchPermit2Address } = useReadContract({
    address: TOKEN_BANK_ADDRESS,
    abi: tokenBankAbi,
    functionName: 'permit2',
    chainId: tokenBankChainId,
  })

  const permit2Address = permit2AddressRaw as `0x${string}` | undefined

  /** 用户对 Permit2 的代币授权额度（depositWithPermit2 前置条件） */
  const { data: permit2AllowanceRaw, refetch: refetchPermit2Allowance } = useReadContract({
    address: MY_TOKEN2612_ADDRESS,
    abi: myToken2612Abi,
    functionName: 'allowance',
    args: address && permit2Address ? [address, permit2Address] : undefined,
    chainId: tokenBankChainId,
    query: { enabled: Boolean(address && permit2Address) },
  })

  const bankBalance = (bankBalanceRaw ?? 0n) as bigint
  const walletBalance = (walletBalanceRaw ?? 0n) as bigint
  const permit2Allowance = (permit2AllowanceRaw ?? 0n) as bigint

  const refetchBalances = useCallback(() => {
    void refetchBankBalance()
    void refetchWalletBalance()
    void refetchPermit2Allowance()
    void refetchPermit2Address()
  }, [refetchBankBalance, refetchPermit2Allowance, refetchPermit2Address, refetchWalletBalance])

  /** 等待交易上链并记录最近一次 tx hash */
  const waitTx = useCallback(async (hash: `0x${string}`) => {
    await waitForTransactionReceipt(wagmiConfig, {
      hash,
      chainId: tokenBankChainId,
    })
    setLastTxHash(hash)
    return hash
  }, [])

  /**
   * 确保用户已对 Permit2 授权足够代币额度
   * Permit2 从用户钱包拉取代币，因此必须先 token.approve(permit2, max)
   */
  const ensurePermit2Approval = useCallback(async () => {
    if (!address || !permit2Address) throw new Error('Permit2 地址未就绪')
    // 额度已足够大则跳过，避免重复 approve
    if (permit2Allowance >= maxUint256 / 2n) return

    setPendingAction('approvePermit2')
    const hash = await writeContractAsync({
      address: MY_TOKEN2612_ADDRESS,
      abi: myToken2612Abi,
      functionName: 'approve',
      args: [permit2Address, maxUint256],
      chainId: tokenBankChainId,
    })
    await waitTx(hash)
    await refetchPermit2Allowance()
  }, [address, permit2Address, permit2Allowance, refetchPermit2Allowance, waitTx, writeContractAsync])

  /**
   * EIP-2612 离线签名存款
   *
   * 流程：读 nonce → 钱包签 Permit → 调用 TokenBank.permitDeposit
   * 合约内会先执行 token.permit() 再 transferFrom 入账
   */
  const permitDeposit = useCallback(
    async (amount: bigint) => {
      if (!address) throw new Error('请先连接钱包')

      try {
        const nonce = (await readContract(wagmiConfig, {
          address: MY_TOKEN2612_ADDRESS,
          abi: myToken2612Abi,
          functionName: 'nonces',
          args: [address],
          chainId: tokenBankChainId,
        })) as bigint

        const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600)

        setPendingAction('sign')
        const signature = await signTypedDataAsync({
          domain: {
            name: MY_TOKEN2612_NAME,
            version: '1',
            chainId: tokenBankChainId,
            verifyingContract: MY_TOKEN2612_ADDRESS,
          },
          types: permitTypes,
          primaryType: 'Permit',
          message: {
            owner: address,
            spender: TOKEN_BANK_ADDRESS,
            value: amount,
            nonce,
            deadline,
          },
        })

        const { v, r, s } = parseSignature(signature)

        setPendingAction('deposit')
        const hash = await writeContractAsync({
          address: TOKEN_BANK_ADDRESS,
          abi: tokenBankAbi,
          functionName: 'permitDeposit',
          args: [address, amount, deadline, Number(v), r, s],
          chainId: tokenBankChainId,
        })

        await waitTx(hash)
        refetchBalances()
        return hash
      } finally {
        setPendingAction(null)
      }
    },
    [address, refetchBalances, signTypedDataAsync, waitTx, writeContractAsync],
  )

  /**
   * Permit2 离线签名存款
   *
   * 流程：approve Permit2（如需）→ 签 PermitTransferFrom → 调用 depositWithPermit2
   *
   * 注意：签名中 spender 必须是 TokenBank 地址，因为链上 permit2.permitTransferFrom
   * 的 msg.sender 是 TokenBank，Permit2 会校验签名里的 spender 与之一致
   */
  const depositWithPermit2 = useCallback(
    async (amount: bigint) => {
      if (!address) throw new Error('请先连接钱包')
      if (!permit2Address) throw new Error('Permit2 地址未就绪')

      try {
        await ensurePermit2Approval()

        const nonce = generatePermit2Nonce()
        const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600)

        setPendingAction('signPermit2')
        const typedData = buildPermit2TransferTypedData({
          permit2Address,
          token: MY_TOKEN2612_ADDRESS,
          spender: TOKEN_BANK_ADDRESS,
          amount,
          nonce,
          deadline,
          chainId: tokenBankChainId,
        })
        const signature = await signTypedDataAsync(typedData)

        const permit = {
          permitted: {
            token: MY_TOKEN2612_ADDRESS,
            amount,
          },
          nonce,
          deadline,
        }
        const transferDetails = {
          to: TOKEN_BANK_ADDRESS,
          requestedAmount: amount,
        }

        setPendingAction('depositPermit2')
        const hash = await writeContractAsync({
          address: TOKEN_BANK_ADDRESS,
          abi: tokenBankAbi,
          functionName: 'depositWithPermit2',
          args: [permit, transferDetails, address, signature],
          chainId: tokenBankChainId,
        })

        await waitTx(hash)
        refetchBalances()
        return hash
      } finally {
        setPendingAction(null)
      }
    },
    [
      address,
      ensurePermit2Approval,
      permit2Address,
      refetchBalances,
      signTypedDataAsync,
      waitTx,
      writeContractAsync,
    ],
  )

  return {
    permitDeposit,
    depositWithPermit2,
    bankBalance,
    walletBalance,
    permit2Address,
    permit2Allowance,
    isPermit2Approved: permit2Allowance >= maxUint256 / 2n,
    pendingAction,
    isPending: isWritePending || pendingAction !== null,
    lastTxHash,
    refetchBalances,
  }
}
