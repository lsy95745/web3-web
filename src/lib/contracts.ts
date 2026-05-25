import type { Abi } from 'viem'
import { sepolia } from '@reown/appkit/networks'
import nftMarketArtifact from '../abi/NFTMarket.json'

/** Sepolia NFTMarket: https://sepolia.etherscan.io/address/0x2049114d411189a2c1710A8514dAdeaF66943939 */
export const NFT_MARKET_ADDRESS =
  '0x2049114d411189a2c1710A8514dAdeaF66943939' as const

export const nftMarketAbi = nftMarketArtifact as Abi

export const nftMarketChainId = sepolia.id

export const erc20Abi = [
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
] as const satisfies Abi

export const erc721Abi = [
  {
    type: 'function',
    name: 'setApprovalForAll',
    inputs: [
      { name: 'operator', type: 'address' },
      { name: 'approved', type: 'bool' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'isApprovedForAll',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'operator', type: 'address' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
  },
] as const satisfies Abi
