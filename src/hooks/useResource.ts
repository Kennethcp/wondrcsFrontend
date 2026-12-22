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
 * when the key changes. `pollMs` reloads on an interval. With `keepPrevious`, the data of
 * the previous key stays available (with `loading` true) until the new key has loaded, so a
 * paged list can keep its layout instead of being replaced by a loading state.
 */
export function useResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  { pollMs, keepPrevious = false }: { pollMs?: number; keepPrevious?: boolean } = {},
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
            // keepPrevious: a failed page keeps showing the last one that loaded.
            data: s.key === key || keepPrevious ? s.data : undefined,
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
  }, [key, version, keepPrevious])

  const poll = useEffectEvent(() => {
    if (inFlight.current || state.tag !== tag) return
    setVersion((previous) => ({ count: previous.count + 1, manual: false }))
  })

  useEffect(() => {
    if (key === null || !pollMs) return
    const timer = setInterval(() => poll(), pollMs)
    return () => clearInterval(timer)
  }, [key, pollMs])

  const data = state.key === key || (keepPrevious && key !== null) ? state.data : undefined
  return {
    data,
    // Kept until a load succeeds, so a polled resource doesn't flicker between retries.
    error: state.key === key ? state.error : null,
    loading: key !== null && state.tag !== tag && (state.key !== key || data === undefined || version.manual),
    reload: () => setVersion((previous) => ({ count: previous.count + 1, manual: true })),
  }
}
