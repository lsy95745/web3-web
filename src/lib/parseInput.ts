import { parseEther } from 'viem'

export function parseTokenId(value: string): bigint | undefined {
  const trimmed = value.trim()
  if (!trimmed || !/^\d+$/.test(trimmed)) return undefined
  return BigInt(trimmed)
}

export function parseTokenAmount(value: string): bigint | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  try {
    return parseEther(trimmed)
  } catch {
    return undefined
  }
}
