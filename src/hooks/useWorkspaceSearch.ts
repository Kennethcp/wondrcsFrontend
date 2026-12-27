import { useSearchParams } from 'react-router'

/** Validated, shareable query parameters for non-sensitive page filters and pagination. */
export function useWorkspaceSearch() {
  const [params, setParams] = useSearchParams()
  function option<T extends string>(key: string, values: readonly T[], fallback: T): T {
    const value = params.get(key)
    return values.find((item) => item === value) ?? fallback
  }
  function page(key = 'page') {
    const value = Number(params.get(key))
    return Number.isSafeInteger(value) && value > 0 ? value : 1
  }
  function update(patch: Record<string, string | number | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key)
      else next.set(key, String(value))
    }
    if (next.toString() !== params.toString()) setParams(next, { replace: true })
  }
  return { text: (key: string) => params.get(key), option, page, update }
}
