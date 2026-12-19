import { useEffect, useEffectEvent, useRef, useState } from 'react'

export type Resource<T> = {
  /** Last value loaded for this key; kept while reloading. */
  data: T | undefined
  error: unknown
  /** True until the current key's first load (or a reload) settles. */
  loading: boolean
  reload: () => void
}

/**
 * Loads data for `key` (null = don't load), cancelling the previous request
 * when the key changes. `pollMs` reloads on an interval.
 */
export function useResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  { pollMs }: { pollMs?: number } = {},
): Resource<T> {
  const [version, setVersion] = useState({ count: 0, manual: false })
  const [state, setState] = useState<{
    key: string | null
    tag: string | null
    data: T | undefined
    error: unknown
  }>({
    key: null,
    tag: null,
    data: undefined,
    error: null,
  })
  const inFlight = useRef<AbortController | null>(null)
  const run = useEffectEvent((signal: AbortSignal) => load(signal))
  const tag = key === null ? null : `${key}#${version.count}`

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    inFlight.current = controller
    const current = `${key}#${version.count}`
    run(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ key, tag: current, data, error: null })
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setState((s) => ({
            key,
            tag: current,
            data: s.key === key ? s.data : undefined,
            error,
          }))
      },
    ).finally(() => {
      if (inFlight.current === controller) inFlight.current = null
    })
    return () => {
      controller.abort()
      if (inFlight.current === controller) inFlight.current = null
    }
  }, [key, version])

  const poll = useEffectEvent(() => {
    if (inFlight.current || state.tag !== tag) return
    setVersion((previous) => ({ count: previous.count + 1, manual: false }))
  })

  useEffect(() => {
    if (key === null || !pollMs) return
    const timer = setInterval(() => poll(), pollMs)
    return () => clearInterval(timer)
  }, [key, pollMs])

  const data = state.key === key ? state.data : undefined
  return {
    data,
    // Kept until a load succeeds, so a polled resource doesn't flicker between retries.
    error: state.key === key ? state.error : null,
    loading: key !== null && state.tag !== tag && (data === undefined || version.manual),
    reload: () => setVersion((previous) => ({ count: previous.count + 1, manual: true })),
  }
}
