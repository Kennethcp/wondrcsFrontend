import { useEffect, useState } from 'react'
import { apiOrigin, currentAuthToken, refreshAuthToken } from '../api/http'
import type { WatchAlertType } from '../types'

type Alert = { kind: WatchAlertType; callUuid: string; agentId: number | null; at: string }

export function useDashboardAlerts(token: string) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let retry: number | undefined
    let retryDelay = 5_000

    async function connect() {
      let connectedAt: number | undefined
      try {
        const response = await fetch(`${apiOrigin()}/api/dashboard/stream`, {
          // The newest access token: each reconnect after a refresh uses the renewed one.
          headers: { Authorization: `Bearer ${currentAuthToken() ?? token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        })
        // Expired token: renew it, then the retry below reconnects with the new one.
        if (response.status === 401) await refreshAuthToken().catch(() => null)
        if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) return
        connectedAt = Date.now()
        setConnected(true)
        setError(false)
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = ''
        while (!controller.signal.aborted) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += value
          const frames = buffer.split(/\r?\n\r?\n/)
          buffer = frames.pop() ?? ''
          for (const frame of frames) {
            const lines = frame.split(/\r?\n/)
            if (!lines.includes('event: alert')) continue
            const data = lines.find((line) => line.startsWith('data:'))?.slice(5)
            if (!data) continue
            const alert = JSON.parse(data) as Alert
            setAlerts((current) => [alert, ...current.filter((item) =>
              item.callUuid !== alert.callUuid || item.kind !== alert.kind || item.at !== alert.at,
            )].slice(0, 100))
          }
        }
      } catch {
        // Reconnect after transient transport failures.
      } finally {
        if (!controller.signal.aborted) {
          setConnected(false)
          setError(true)
          if (connectedAt !== undefined && Date.now() - connectedAt >= 30_000) retryDelay = 5_000
          retry = window.setTimeout(connect, retryDelay)
          retryDelay = Math.min(retryDelay * 2, 60_000)
        }
      }
    }

    void connect()
    return () => {
      controller.abort()
      window.clearTimeout(retry)
    }
  }, [token, version])

  return { alerts, connected, error, retry: () => { setError(false); setVersion((previous) => previous + 1) } }
}
