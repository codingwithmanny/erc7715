import { createConfig, http } from 'wagmi'
import { berachain, berachainTestnetbArtio, mainnet } from 'wagmi/chains'
import { metaMask } from 'wagmi/connectors'

export const config = createConfig({
  chains: [berachain, berachainTestnetbArtio, mainnet],
  connectors: [metaMask()],
  transports: {
    [berachain.id]: http('https://rpc.berachain.com'),
    [berachainTestnetbArtio.id]: http('https://bartio.rpc.berachain.com'),
    [mainnet.id]: http(),
  },
  ssr: true,
})

declare module 'wagmi' {
  interface Register {
    config: typeof config
  }
}
