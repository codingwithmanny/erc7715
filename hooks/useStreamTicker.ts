'use client'

import { useEffect, useMemo, useState } from 'react'

export type UseStreamTickerArgs = {
  flowRateWeiPerSec: bigint
  startTimestampSec: number
  durationSec: number
  paused: boolean
  enabled?: boolean
}

function computeElapsed(
  nowSec: number,
  startTimestampSec: number,
  durationSec: number,
  pauseAccumSec: number,
  pauseStartedAt: number | null,
) {
  if (pauseStartedAt !== null) {
    return Math.max(0, Math.min(pauseStartedAt - startTimestampSec - pauseAccumSec, durationSec))
  }
  return Math.max(0, Math.min(nowSec - startTimestampSec - pauseAccumSec, durationSec))
}

export function useStreamTicker({
  flowRateWeiPerSec,
  startTimestampSec,
  durationSec,
  paused,
  enabled = true,
}: UseStreamTickerArgs) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000))
  const [pauseAccumSec, setPauseAccumSec] = useState(0)
  const [pauseStartedAt, setPauseStartedAt] = useState<number | null>(null)

  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [enabled])

  useEffect(() => {
    if (!enabled || !paused) return
    const n = Math.floor(Date.now() / 1000)
    setPauseStartedAt((cur) => (cur === null ? n : cur))
  }, [paused, enabled])

  useEffect(() => {
    if (!enabled || paused) return
    setPauseStartedAt((cur) => {
      if (cur === null) return null
      const n = Math.floor(Date.now() / 1000)
      setPauseAccumSec((a) => a + (n - cur))
      return null
    })
  }, [paused, enabled])

  const streamedAmount = useMemo(() => {
    if (!enabled) return 0n
    const elapsed = computeElapsed(
      nowSec,
      startTimestampSec,
      durationSec,
      pauseAccumSec,
      pauseStartedAt,
    )
    return flowRateWeiPerSec * BigInt(elapsed)
  }, [
    enabled,
    flowRateWeiPerSec,
    nowSec,
    startTimestampSec,
    durationSec,
    pauseAccumSec,
    pauseStartedAt,
  ])

  return { streamedAmount, nowSec }
}
