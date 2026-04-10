import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(process.cwd(), '../..'),
  webpack: (config) => {
    const shim = path.join(process.cwd(), 'lib/asyncStorageShim.js')
    config.resolve.alias = {
      ...config.resolve.alias,
      '@react-native-async-storage/async-storage': shim,
    }
    return config
  },
}

export default nextConfig
