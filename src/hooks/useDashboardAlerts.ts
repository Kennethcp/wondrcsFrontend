import { useEffect, useState } from 'react'
import { apiOrigin, currentAuthToken, refreshAuthToken } from '../api/http'
import type { WatchAlertType } from '../types'

type Alert = { kind: WatchAlertType; callUuid: string; agentId: number | null; at: string }

export function useDashboardAlerts(token: string) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let retry: number | undefined

    async function connect() {
      try {
        const response = await fetch(`${apiOrigin()}/api/dashboard/stream`, {
          // The newest access token: each reconnect after a refresh uses the renewed one.
          headers: { Authorization: `Bearer ${currentAuthToken() ?? token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        })
        // Expired token: renew it, then the retry below reconnects with the new one.
        if (response.status === 401) await refreshAuthToken().catch(() => null)
        if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) return
        setConnected(true)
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
          retry = window.setTimeout(connect, 5000)
        }
      }
    }

    void connect()
    return () => {
      controller.abort()
      window.clearTimeout(retry)
    }
  }, [token])

  return { alerts, connected }
}
