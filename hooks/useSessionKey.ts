'use client'

import { useCallback, useEffect, useState } from 'react'
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from 'viem/accounts'
import type { Hex } from 'viem'

const STORAGE_KEY = 'erc7715_session_key_v1'

type Stored = {
  privateKey: Hex
}

export function useSessionKey() {
  const [account, setAccount] = useState<PrivateKeyAccount | null>(null)
  const [privateKey, setPrivateKey] = useState<Hex | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Stored
      if (parsed?.privateKey?.startsWith('0x')) {
        const acc = privateKeyToAccount(parsed.privateKey)
        setAccount(acc)
        setPrivateKey(parsed.privateKey)
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  const generateKey = useCallback(() => {
    const pk = generatePrivateKey()
    const acc = privateKeyToAccount(pk)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ privateKey: pk } satisfies Stored))
    setPrivateKey(pk)
    setAccount(acc)
    return acc
  }, [])

  const clear = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setAccount(null)
    setPrivateKey(null)
  }, [])

  return { account, privateKey, generateKey, clear }
}
