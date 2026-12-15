import { apiOrigin, getAuthToken, reportUnauthorized } from './http'

// Server-Sent Events over fetch(): EventSource cannot send the Authorization
// header the backend requires (GET /api/dashboard/stream).

export type SseHandlers = {
  onEvent: (event: string, data: string) => void
  onOpen?: () => void
  /** The stream ended or failed; it is reopened after a delay unless aborted. */
  onDrop?: (error: unknown) => void
}

const RETRY_MS = [2_000, 5_000, 10_000]

/** Keeps an SSE stream open (reconnecting with backoff) until `signal` aborts. */
export async function streamEvents(path: string, handlers: SseHandlers, signal: AbortSignal) {
  let attempt = 0
  while (!signal.aborted) {
    try {
      const token = getAuthToken()
      const response = await fetch(`${apiOrigin()}${path}`, {
        headers: { Accept: 'text/event-stream', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        signal,
      })
      if (response.status === 401) {
        reportUnauthorized()
        return
      }
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
      attempt = 0
      handlers.onOpen?.()
      await readFrames(response.body, handlers.onEvent)
      throw new Error('Stream closed')
    } catch (error) {
      if (signal.aborted) return
      handlers.onDrop?.(error)
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)]))
  }
}

async function readFrames(body: ReadableStream<Uint8Array>, onEvent: SseHandlers['onEvent']) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n?/g, '\n')
    let end: number
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      let event = 'message'
      const data: string[] = []
      for (const line of frame.split('\n')) {
        if (line.startsWith(':')) continue // heartbeat comment
        const colon = line.indexOf(':')
        const field = colon < 0 ? line : line.slice(0, colon)
        const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '')
        if (field === 'event') event = value
        else if (field === 'data') data.push(value)
      }
      if (data.length) onEvent(event, data.join('\n'))
    }
  }
}
