import { useId, useState, type ReactNode } from 'react'
import { Button, Card } from '../components/atoms'
import {
  CallHistoryDetail,
  CallHistoryFilters,
  CallHistoryTable,
  HistoryKpis,
  type CallGroup,
} from '../components/organisms/history'
import { PageTemplate } from '../components/templates'
import { DEFAULT_HISTORY_QUERY, matchesHistoryQuery, type HistoryQuery } from '../utilities/agentHistory'
import { compactDate, dayLabel } from '../utilities/date'
import type { CallHistoryAgent, CallRecord } from '../types'

// "Riwayat" page, restyled from the old "Agent - Riwayat" frame into the Agent Console design.

const monthFormatter = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })

export function HistoryPage({
  history,
  now,
  agents,
  agentId,
  notice,
  ready = true,
  partial = false,
  summaryPartial = partial,
  onFiltersChange,
  filters: controlledFilters,
  selectedId: controlledSelectedId,
  onOpenDetail,
  onCloseDetail,
  onMonthExplore,
  oldestMonth,
  onLoadMore,
  onAgentExplore,
  moreAgents,
}: {
  history: CallRecord[]
  now: number
  agents?: readonly CallHistoryAgent[]
  agentId?: number
  notice?: ReactNode
  ready?: boolean
  partial?: boolean
  summaryPartial?: boolean
  onFiltersChange?: (filters: HistoryQuery) => void
  filters?: HistoryQuery
  selectedId?: string | null
  onOpenDetail?: (id: string) => void
  onCloseDetail?: () => void
  onMonthExplore?: () => void
  oldestMonth?: number
  onLoadMore?: () => void
  onAgentExplore?: () => void
  moreAgents?: boolean
}) {
  const id = useId()
  const [localFilters, setLocalFilters] = useState(DEFAULT_HISTORY_QUERY)
  const filters = controlledFilters ?? localFilters
  const { query, outcome, category, month, agent: agentFilter, limit } = filters

  function updateFilters(patch: Partial<HistoryQuery>) {
    const next = { ...filters, ...patch }
    if (!controlledFilters) setLocalFilters(next)
    onFiltersChange?.(next)
  }

  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null)
  const selectedId = controlledSelectedId === undefined ? localSelectedId : controlledSelectedId
  const selected = history.find((call) => call.id === selectedId)

  const months = new Map<string, string>()
  for (const call of history) {
    const date = compactDate(call.at)
    const value = `${date.slice(0, 4)}-${date.slice(4, 6)}`
    if (!months.has(value)) months.set(value, monthFormatter.format(call.at))
  }
  if (oldestMonth !== undefined && Number.isFinite(oldestMonth)) {
    const first = new Date(oldestMonth)
    first.setDate(1)
    first.setHours(0, 0, 0, 0)
    const last = new Date(now)
    for (const date = first; date <= last; date.setMonth(date.getMonth() + 1)) {
      const key = compactDate(date.getTime())
      const value = `${key.slice(0, 4)}-${key.slice(4, 6)}`
      months.set(value, monthFormatter.format(date))
    }
  }
  if (month && !months.has(month)) {
    const [year, number] = month.split('-').map(Number)
    months.set(month, monthFormatter.format(new Date(year, number - 1, 1)))
  }
  const monthOptions = [...months.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([value, label]) => ({ value, label }))

  const agentOptions = agents?.map((agent) => ({ value: agent.id, label: agent.name }))
  if (agentOptions) {
    if (agentFilter && agentFilter !== 'unassigned' && !agentOptions.some((option) => option.value === agentFilter)) agentOptions.push({ value: agentFilter, label: `Agent #${agentFilter}` })
    agentOptions.push({ value: 'unassigned', label: 'Belum ditugaskan' })
  }
  const agentHistory = agentFilter
    ? history.filter((call) => agentFilter === 'unassigned' ? call.agent === null : call.agent?.id === agentFilter)
    : history

  const filtered = history
    .filter((call) => matchesHistoryQuery(call, filters))
    .sort((a, b) => b.at - a.at)

  const visible = limit === 'all' ? filtered : filtered.slice(0, Number(limit))
  const groups: CallGroup[] = []
  for (const c of visible) {
    const label = dayLabel(c.at, now)
    const group = groups.at(-1)
    if (group?.label === label) group.items.push(c)
    else groups.push({ label, items: [c] })
  }

  return (
    <PageTemplate title="Riwayat panggilan" description={agents ? 'Riwayat seluruh Agent CS, termasuk panggilan terlewat dan gagal tersambung.' : 'Riwayat panggilan yang tercatat untuk akun Anda.'}>
      {notice}
      {ready && (
        <>
          {summaryPartial && agents && <p role="status" className="text-xs text-ink-soft">Ringkasan sementara berdasarkan panggilan terbaru yang sudah dimuat.</p>}
          <HistoryKpis history={agentHistory} now={now} />
          <Card className="gap-5" labelledBy={`${id}-list`}>
            <h2 id={`${id}-list`} className="sr-only">
              Daftar panggilan
            </h2>
            <CallHistoryFilters
              query={query}
              onQueryChange={(value) => updateFilters({ query: value })}
              outcome={outcome}
              onOutcomeChange={(value) => updateFilters({ outcome: value })}
              category={category}
              onCategoryChange={(value) => updateFilters({ category: value })}
              agent={agentFilter}
              agentOptions={agentOptions}
              onAgentChange={(value) => updateFilters({ agent: value })}
              month={month}
              monthOptions={monthOptions}
              onMonthChange={(value) => updateFilters({ month: value })}
              onMonthFocus={onMonthExplore}
              limit={limit}
              onLimitChange={(value) => updateFilters({ limit: value })}
              partial={partial}
              count={filtered.length}
              visibleCount={visible.length}
            />
            {moreAgents && <div className="flex justify-start"><Button size="sm" onClick={onAgentExplore}>Muat Agent lainnya</Button></div>}
            <CallHistoryTable groups={groups} onOpen={onOpenDetail ?? setLocalSelectedId} showAgent={agents !== undefined} partial={partial} />
            {partial && onLoadMore && (
              <div className="flex justify-center">
                <Button onClick={onLoadMore}>Muat hasil berikutnya</Button>
              </div>
            )}
          </Card>
        </>
      )}
      {selectedId && <CallHistoryDetail key={selectedId} callId={selectedId} call={selected} agents={agents} agentId={agentId} onClose={onCloseDetail ?? (() => setLocalSelectedId(null))} />}
    </PageTemplate>
  )
}
