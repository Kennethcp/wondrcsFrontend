import { useEffect, useState } from 'react'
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
        const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
        const response = await fetch(base + '/api/dashboard/stream', {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        })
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
