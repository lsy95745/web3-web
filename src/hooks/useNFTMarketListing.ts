import { useReadContract } from 'wagmi'
import {
  NFT_MARKET_ADDRESS,
  nftMarketAbi,
  nftMarketChainId,
} from '../lib/contracts'

export type NFTMarketListing = {
  seller: `0x${string}`
  price: bigint
}

export function useNFTMarketListing(tokenId: bigint | undefined) {
  const result = useReadContract({
    address: NFT_MARKET_ADDRESS,
    abi: nftMarketAbi,
    functionName: 'listings',
    args: tokenId !== undefined ? [tokenId] : undefined,
    chainId: nftMarketChainId,
    query: {
      enabled: tokenId !== undefined,
    },
  })

  const raw = result.data as readonly [`0x${string}`, bigint] | undefined

  const data: NFTMarketListing | undefined = raw
    ? { seller: raw[0], price: raw[1] }
    : undefined

  return { ...result, data }
}
