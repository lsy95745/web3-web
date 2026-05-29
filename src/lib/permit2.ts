import type { TypedDataDomain } from 'viem'

export const PERMIT2_CANONICAL_ADDRESS =
  '0x000000000022D473030F116dDEE9F6B43aC78BA3' as const

const permit2Types = {
  PermitTransferFrom: [
    { name: 'permitted', type: 'TokenPermissions' },
    { name: 'spender', type: 'address' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
  TokenPermissions: [
    { name: 'token', type: 'address' },
    { name: 'amount', type: 'uint256' },
  ],
} as const

/** Permit2 使用无序 nonce：高 248 位为 word 索引，低 8 位为 bitmap 位 */
export function generatePermit2Nonce(): bigint {
  const word = BigInt(Math.floor(Math.random() * 2 ** 32))
  const bit = BigInt(Math.floor(Math.random() * 256))
  return (word << 8n) | bit
}

export function buildPermit2TransferTypedData(params: {
  permit2Address: `0x${string}`
  token: `0x${string}`
  spender: `0x${string}`
  amount: bigint
  nonce: bigint
  deadline: bigint
  chainId: number
}) {
  const domain: TypedDataDomain = {
    name: 'Permit2',
    chainId: params.chainId,
    verifyingContract: params.permit2Address,
  }

  return {
    domain,
    types: permit2Types,
    primaryType: 'PermitTransferFrom' as const,
    message: {
      permitted: {
        token: params.token,
        amount: params.amount,
      },
      spender: params.spender,
      nonce: params.nonce,
      deadline: params.deadline,
    },
  }
}
