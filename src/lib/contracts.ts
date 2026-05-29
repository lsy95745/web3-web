import type { Abi } from 'viem'
import { sepolia } from '@reown/appkit/networks'
import nftMarketArtifact from '../abi/NFTMarket.json'
import tokenBankArtifact from '../abi/TokenBank.json'
import myToken2612Artifact from '../abi/MyToken2612.json'

/** Sepolia NFTMarket: https://sepolia.etherscan.io/address/0x2049114d411189a2c1710A8514dAdeaF66943939 */
export const NFT_MARKET_ADDRESS =
  '0x2049114d411189a2c1710A8514dAdeaF66943939' as const

export const nftMarketAbi = nftMarketArtifact as Abi

export const nftMarketChainId = sepolia.id

/** Sepolia MyToken2612 (EIP-2612) */
export const MY_TOKEN2612_ADDRESS =
  '0x557c5d193Ee8ECAa4322262885814634f698d485' as const

/** Sepolia TokenBank */
export const TOKEN_BANK_ADDRESS =
  '0x71cDff603110ea77f0663Ac8Ca1A5c7e9Aa197A8' as const

export const tokenBankAbi = (tokenBankArtifact as { abi: Abi }).abi

export const myToken2612Abi = (myToken2612Artifact as { abi: Abi }).abi

export const tokenBankChainId = sepolia.id

export const MY_TOKEN2612_NAME = 'MyToken2612' as const

export { PERMIT2_CANONICAL_ADDRESS } from './permit2'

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
