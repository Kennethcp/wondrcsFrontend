import type { CallRecord } from '../types'
import { formatClock } from './time'
import { compactDate, isSameDay } from './date'
import { categoryLabel } from './labels'
import { CALL_OUTCOME } from './tones'

/** The same daily call counts and average duration for the agent dashboard and history. */
export function summarizeTodayCalls(history: readonly CallRecord[], now: number) {
  const calls = history.filter((call) => isSameDay(call.at, now))
  const completed = calls.filter((call) => call.outcome === 'COMPLETED')
  const average = completed.length
    ? Math.round(completed.reduce((sum, call) => sum + call.durationSeconds, 0) / completed.length)
    : null

  return {
    calls,
    total: calls.length,
    completed: completed.length,
    missed: calls.filter((call) => call.outcome === 'MISSED').length,
    failed: calls.filter((call) => call.outcome === 'FAILED').length,
    cancelled: calls.filter((call) => call.outcome === 'CANCELLED').length,
    aht: average === null ? '—' : formatClock(average),
  }
}

export function callDurationLabel(call: CallRecord) {
  return call.outcome === 'COMPLETED' || call.durationSeconds > 0 ? formatClock(call.durationSeconds) : '—'
}

export type HistoryQuery = {
  query: string
  outcome: 'all' | 'ISSUES' | CallRecord['outcome']
  category: 'all' | CallRecord['category']
  month: string
  agent: string
  limit: '15' | '30' | '50' | '100' | 'all'
}

export const DEFAULT_HISTORY_QUERY: HistoryQuery = {
  query: '', outcome: 'all', category: 'all', month: '', agent: '', limit: '15',
}


/** Match the same fields for local results and paged API results. */
export function matchesHistoryQuery(call: CallRecord, filters: HistoryQuery) {
  if (filters.agent && (filters.agent === 'unassigned' ? call.agent !== null : call.agent?.id !== filters.agent)) return false
  if (filters.outcome === 'ISSUES') {
    if (call.outcome !== 'MISSED' && call.outcome !== 'FAILED') return false
  } else if (filters.outcome !== 'all' && call.outcome !== filters.outcome) return false
  if (filters.category !== 'all' && call.category !== filters.category) return false
  if (filters.month && !compactDate(call.at).startsWith(filters.month.replaceAll('-', ''))) return false
  const q = filters.query.trim().toLowerCase()
  return !q || `${call.id} ${call.name} ${call.detail} ${categoryLabel(call.category)} ${CALL_OUTCOME[call.outcome].label} ${call.blockRef ?? ''} ${call.agent?.name ?? ''}`.toLowerCase().includes(q)
}
