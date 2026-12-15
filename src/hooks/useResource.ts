import { useEffect, useEffectEvent, useState } from 'react'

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
  const [version, setVersion] = useState(0)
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
  const run = useEffectEvent((signal: AbortSignal) => load(signal))
  const tag = key === null ? null : `${key}#${version}`

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    const current = `${key}#${version}`
    run(controller.signal).then(
      (data) => setState({ key, tag: current, data, error: null }),
      (error: unknown) => {
        if (!controller.signal.aborted)
          setState((s) => ({
            key,
            tag: current,
            data: s.key === key ? s.data : undefined,
            error,
          }))
      },
    )
    return () => controller.abort()
  }, [key, version])

  useEffect(() => {
    if (key === null || !pollMs) return
    const timer = setInterval(() => setVersion((v) => v + 1), pollMs)
    return () => clearInterval(timer)
  }, [key, pollMs])

  const data = state.key === key ? state.data : undefined
  return {
    data,
    // Kept until a load succeeds, so a polled resource doesn't flicker between retries.
    error: state.key === key ? state.error : null,
    loading: key !== null && state.tag !== tag && data === undefined,
    reload: () => setVersion((v) => v + 1),
  }
}
