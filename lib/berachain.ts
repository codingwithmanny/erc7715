import { berachain, berachainTestnetbArtio } from 'wagmi/chains'
import { type Chain } from 'viem'
import { toHex } from 'viem'

export const berachainMainnet = berachain
export const berachainBartioFallback = berachainTestnetbArtio

export const supportedChains: readonly [Chain, ...Chain[]] = [
  berachainMainnet,
  berachainBartioFallback,
]

export function chainIdToHex(chainId: number): `0x${string}` {
  return toHex(chainId)
}
