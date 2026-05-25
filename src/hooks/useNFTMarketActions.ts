import { waitForTransactionReceipt } from '@wagmi/core'
import { useCallback, useState } from 'react'
import { useReadContract, useWriteContract } from 'wagmi'
import { wagmiConfig } from '../lib/appkit'
import {
  NFT_MARKET_ADDRESS,
  erc20Abi,
  erc721Abi,
  nftMarketAbi,
  nftMarketChainId,
} from '../lib/contracts'

export type MarketAction = 'list' | 'delist' | 'buyNFT' | 'approveNft' | 'approveToken'

export function useNFTMarketActions(address: `0x${string}` | undefined) {
  const { writeContractAsync, isPending: isWritePending } = useWriteContract()
  const [pendingAction, setPendingAction] = useState<MarketAction | null>(null)
  const [lastTxHash, setLastTxHash] = useState<`0x${string}` | undefined>()

  const { data: nftAddress, refetch: refetchNftAddress } = useReadContract({
    address: NFT_MARKET_ADDRESS,
    abi: nftMarketAbi,
    functionName: 'nft',
    chainId: nftMarketChainId,
  })

  const { data: paymentTokenAddress, refetch: refetchPaymentToken } =
    useReadContract({
      address: NFT_MARKET_ADDRESS,
      abi: nftMarketAbi,
      functionName: 'paymentToken',
      chainId: nftMarketChainId,
    })

  const nftAddr = nftAddress as `0x${string}` | undefined
  const tokenAddr = paymentTokenAddress as `0x${string}` | undefined

  const { data: isNftApproved, refetch: refetchNftApproval } = useReadContract({
    address: nftAddr,
    abi: erc721Abi,
    functionName: 'isApprovedForAll',
    args: address && nftAddr ? [address, NFT_MARKET_ADDRESS] : undefined,
    chainId: nftMarketChainId,
    query: {
      enabled: Boolean(address && nftAddr),
    },
  })

  const { data: tokenAllowance, refetch: refetchTokenAllowance } =
    useReadContract({
      address: tokenAddr,
      abi: erc20Abi,
      functionName: 'allowance',
      args: address && tokenAddr ? [address, NFT_MARKET_ADDRESS] : undefined,
      chainId: nftMarketChainId,
      query: {
        enabled: Boolean(address && tokenAddr),
      },
    })

  const waitTx = useCallback(async (hash: `0x${string}`) => {
    await waitForTransactionReceipt(wagmiConfig, {
      hash,
      chainId: nftMarketChainId,
    })
    setLastTxHash(hash)
    return hash
  }, [])

  const ensureNftApproval = useCallback(async () => {
    if (!address || !nftAddr) throw new Error('合约地址未就绪')
    if (isNftApproved) return

    setPendingAction('approveNft')
    const hash = await writeContractAsync({
      address: nftAddr,
      abi: erc721Abi,
      functionName: 'setApprovalForAll',
      args: [NFT_MARKET_ADDRESS, true],
      chainId: nftMarketChainId,
    })
    await waitTx(hash)
    await refetchNftApproval()
  }, [
    address,
    isNftApproved,
    nftAddr,
    refetchNftApproval,
    waitTx,
    writeContractAsync,
  ])

  const ensureTokenApproval = useCallback(
    async (amount: bigint) => {
      if (!address || !tokenAddr) throw new Error('合约地址未就绪')
      if ((tokenAllowance ?? 0n) >= amount) return

      setPendingAction('approveToken')
      const hash = await writeContractAsync({
        address: tokenAddr,
        abi: erc20Abi,
        functionName: 'approve',
        args: [NFT_MARKET_ADDRESS, amount],
        chainId: nftMarketChainId,
      })
      await waitTx(hash)
      await refetchTokenAllowance()
    },
    [
      address,
      refetchTokenAllowance,
      tokenAddr,
      tokenAllowance,
      waitTx,
      writeContractAsync,
    ],
  )

  const list = useCallback(
    async (tokenId: bigint, price: bigint) => {
      if (!address) throw new Error('请先连接钱包')

      try {
        setPendingAction('list')
        await ensureNftApproval()
        setPendingAction('list')
        const hash = await writeContractAsync({
          address: NFT_MARKET_ADDRESS,
          abi: nftMarketAbi,
          functionName: 'list',
          args: [tokenId, price],
          chainId: nftMarketChainId,
        })
        return waitTx(hash)
      } finally {
        setPendingAction(null)
      }
    },
    [address, ensureNftApproval, waitTx, writeContractAsync],
  )

  const delist = useCallback(
    async (tokenId: bigint) => {
      if (!address) throw new Error('请先连接钱包')

      try {
        setPendingAction('delist')
        const hash = await writeContractAsync({
          address: NFT_MARKET_ADDRESS,
          abi: nftMarketAbi,
          functionName: 'delist',
          args: [tokenId],
          chainId: nftMarketChainId,
        })
        return waitTx(hash)
      } finally {
        setPendingAction(null)
      }
    },
    [address, waitTx, writeContractAsync],
  )

  const buyNFT = useCallback(
    async (tokenId: bigint, amount: bigint) => {
      if (!address) throw new Error('请先连接钱包')

      try {
        setPendingAction('buyNFT')
        await ensureTokenApproval(amount)
        setPendingAction('buyNFT')
        const hash = await writeContractAsync({
          address: NFT_MARKET_ADDRESS,
          abi: nftMarketAbi,
          functionName: 'buyNFT',
          args: [tokenId, amount],
          chainId: nftMarketChainId,
        })
        return waitTx(hash)
      } finally {
        setPendingAction(null)
      }
    },
    [address, ensureTokenApproval, waitTx, writeContractAsync],
  )

  return {
    list,
    delist,
    buyNFT,
    pendingAction,
    isPending: isWritePending || pendingAction !== null,
    lastTxHash,
    isNftApproved: Boolean(isNftApproved),
    tokenAllowance: tokenAllowance ?? 0n,
    nftAddress: nftAddr,
    paymentTokenAddress: tokenAddr,
    refetchApprovals: () => {
      void refetchNftApproval()
      void refetchTokenAllowance()
      void refetchNftAddress()
      void refetchPaymentToken()
    },
  }
}
