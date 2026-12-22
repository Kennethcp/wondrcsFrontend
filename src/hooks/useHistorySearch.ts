import { useRef } from 'react'
import { listCalls, listStaff } from '../api/endpoints'
import { isHistoryCall, toCallRecord } from '../api/mappers'
import type { CallHistoryAgent, CallRecord } from '../types'
import { DEFAULT_HISTORY_QUERY, matchesHistoryQuery, type HistoryQuery } from '../utilities/agentHistory'
import { useResource } from './useResource'

const MAX_SCAN_PAGES = 8
const STATUS = { COMPLETED: 'ENDED', MISSED: 'MISSED', FAILED: 'FAILED', CANCELLED: 'CANCELLED' } as const

type SearchResult = { records: CallRecord[]; nextPage: number | null }

function pauseForSearch(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', cancel)
      resolve()
    }, 350)
    function cancel() {
      window.clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancel, { once: true })
  })
}

/** A bounded search over the backend's newest-first pages. */
async function fetchMatches(
  filters: HistoryQuery,
  signal: AbortSignal,
  agentId: number | undefined,
  names: ReadonlyMap<string, CallHistoryAgent>,
  previous?: SearchResult,
): Promise<SearchResult> {
  const limit = filters.limit === 'all' ? Infinity : Number(filters.limit)
  const pageSize = filters.limit === 'all' ? 100 : Number(filters.limit)
  const query = filters.query.trim()
  const exactUuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(query)
  // The calls API accepts one status only; the combined filter uses the same bounded scan.
  const status = filters.outcome === 'all' || filters.outcome === 'ISSUES' ? undefined : STATUS[filters.outcome]
  const agentNames = new Map(names)
  for (const record of previous?.records ?? []) if (record.agent) agentNames.set(record.agent.id, record.agent)

  // Staff search can use the backend's name search; never fetch the full directory just to match text.
  if (agentId === undefined && query && !exactUuid && !previous && ![...agentNames.values()].some((agent) => agent.name.toLowerCase().includes(query.toLowerCase()))) {
    try {
      const staff = await listStaff(1, signal, 'AGENT', pageSize, query.slice(0, 150))
      for (const item of staff.items) agentNames.set(String(item.id), { id: String(item.id), name: item.fullName })
    } catch {
      signal.throwIfAborted()
      // Call identifiers and caller fields remain searchable if the staff directory is unavailable.
    }
  }
  const requested = new Map<number, Awaited<ReturnType<typeof listCalls>>>()
  async function read(page: number) {
    signal.throwIfAborted()
    const cached = requested.get(page)
    if (cached) return cached
    const result = await listCalls({ page, pageSize, status, q: exactUuid ? query : undefined }, signal)
    requested.set(page, result)
    return result
  }

  let page = previous?.nextPage ?? 1
  const [year, month] = filters.month.split('-').map(Number)
  const monthStart = filters.month ? new Date(year, month - 1, 1).getTime() : undefined
  const monthEnd = filters.month ? new Date(year, month, 1).getTime() : undefined
  const first = await read(page)
  const pageCount = Math.max(1, Math.ceil(first.total / Math.max(1, first.pageSize)))
  // Skip pages entirely newer than the selected month with a binary search by queue time.
  if (!previous && monthEnd !== undefined && first.items.length && Date.parse(first.items.at(-1)!.queuedAt) >= monthEnd) {
    let low = 2
    let high = pageCount + 1
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      const result = await read(middle)
      const oldest = result.items.at(-1)
      if (oldest && Date.parse(oldest.queuedAt) >= monthEnd) low = middle + 1
      else high = middle
    }
    page = low
  }

  const records = new Map((previous?.records ?? []).map((record) => [record.id, record]))
  // The backend has no date or Agent filter. Search a bounded number of pages and offer a continuation.
  let scanned = 0
  for (; page <= pageCount && scanned < MAX_SCAN_PAGES; page++, scanned++) {
    const result = await read(page)
    if (!result.items.length) return { records: [...records.values()], nextPage: null }
    for (const call of result.items) {
      if (!isHistoryCall(call) || (agentId !== undefined && call.agentId !== agentId)) continue
      const record = toCallRecord(call)
      if (agentId === undefined) {
        const id = call.agentId === null ? null : String(call.agentId)
        record.agent = id === null ? null : agentNames.get(id) ?? { id, name: `Agent #${id}` }
      }
      if (matchesHistoryQuery(record, filters)) records.set(record.id, record)
    }
    const oldest = result.items.at(-1)!
    // Keep a day of queue-time overlap for calls answered after midnight.
    const pastMonth = monthStart !== undefined && Date.parse(oldest.queuedAt) < monthStart - 86_400_000
    if (pastMonth || page >= pageCount) return { records: [...records.values()], nextPage: null }
    if (records.size >= limit) return { records: [...records.values()], nextPage: page + 1 }
  }

  return { records: [...records.values()], nextPage: page <= pageCount ? page : null }
}

export function useHistorySearch({
  filters,
  base,
  baseComplete,
  agentId,
  names = new Map<string, CallHistoryAgent>(),
}: {
  filters: HistoryQuery | null
  base: readonly CallRecord[]
  baseComplete: boolean
  agentId?: number
  names?: ReadonlyMap<string, CallHistoryAgent>
}) {
  const criteria = filters ?? DEFAULT_HISTORY_QUERY
  const limit = criteria.limit === 'all' ? Infinity : Number(criteria.limit)
  const localMatches = base.filter((record) => matchesHistoryQuery(record, criteria)).length
  const needsSearch = filters !== null && !baseComplete && localMatches < limit
  const key = needsSearch ? `history-search:${agentId ?? 'team'}:${JSON.stringify(criteria)}` : null
  const cache = useRef(new Map<string, SearchResult>())
  const moreRequested = useRef<string | null>(null)

  const resource = useResource(key, async (signal) => {
    const currentKey = key!
    const previous = cache.current.get(currentKey)
    if (previous && moreRequested.current !== currentKey) return previous
    moreRequested.current = null
    if (!previous && criteria.query.trim()) await pauseForSearch(signal)
    const result = await fetchMatches(criteria, signal, agentId, names, previous)
    signal.throwIfAborted()
    cache.current.set(currentKey, result)
    return result
  })

  function loadMore() {
    if (key === null || resource.loading || resource.data?.nextPage === null) return
    moreRequested.current = key
    resource.reload()
  }

  return {
    resource: { ...resource, reload: loadMore },
    records: resource.data?.records,
    complete: resource.data ? resource.data.nextPage === null : baseComplete,
    canLoadMore: needsSearch && resource.data !== undefined && resource.data.nextPage !== null && (resource.data.records.length < limit || criteria.limit === 'all'),
    loadMore,
  }
}
