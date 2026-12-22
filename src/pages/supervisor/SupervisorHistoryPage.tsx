import { useState } from 'react'
import { useHistoryRoute } from '../../hooks/useHistoryRoute'
import { supervisorRoutes } from '../../utilities/routing/workspaceRoutes'
import { getStaff, listCalls, listRecentCalls, listStaff } from '../../api/endpoints'
import { isHistoryCall, toCallRecord } from '../../api/mappers'
import type { ApiRosterEntry } from '../../api/types'
import { ResourceNotice } from '../../components/molecules'
import { useHistorySearch } from '../../hooks/useHistorySearch'
import { useResource } from '../../hooks/useResource'
import type { SupervisorLive } from '../../hooks/useSupervisorLive'
import { Card } from '../../components/atoms'
import type { CallHistoryAgent, CallRecord } from '../../types'
import { DEFAULT_HISTORY_QUERY, matchesHistoryQuery } from '../../utilities/agentHistory'
import { HistoryPage } from '../HistoryPage'

export function SupervisorHistoryPage({ now, roster, recovery }: { now: number; roster: readonly ApiRosterEntry[]; recovery: SupervisorLive['callbacks'] }) {
  const historyRoute = useHistoryRoute(supervisorRoutes.Riwayat, true)
  const [forceSearch, setForceSearch] = useState(false)
  const filters = historyRoute.hasFilters || forceSearch ? historyRoute.filters : null
  const [monthExplore, setMonthExplore] = useState(false)
  const [agentPage, setAgentPage] = useState(1)
  const [directory, setDirectory] = useState<CallHistoryAgent[]>([])
  const recent = useResource('supervisor-recent-history', (signal) => listRecentCalls(signal, isHistoryCall))
  const staff = useResource(`supervisor-history-agents:${agentPage}`, async (signal) => {
    const response = await listStaff(agentPage, signal, 'AGENT', 100)
    signal.throwIfAborted()
    setDirectory((previous) => [...new Map([
      ...previous.map((agent) => [agent.id, agent] as const),
      ...response.items.map((item) => [String(item.id), { id: String(item.id), name: item.fullName }] as const),
    ]).values()])
    return response
  })
  const oldest = useResource(monthExplore && recent.data && !recent.data.complete && recent.data.total > 0 ? 'supervisor-history-oldest' : null, async (signal) => {
    const result = await listCalls({ page: recent.data?.total ?? 1, pageSize: 1 }, signal)
    return result.items[0] ? Date.parse(result.items[0].queuedAt) : undefined
  })

  const agentNames = new Map<string, CallHistoryAgent>()
  for (const item of roster) agentNames.set(String(item.id), { id: String(item.id), name: item.fullName })
  for (const agent of directory) agentNames.set(agent.id, agent)

  const asRecord = (call: NonNullable<typeof recent.data>['calls'][number]): CallRecord => {
    const id = call.agentId === null ? null : String(call.agentId)
    return { ...toCallRecord(call), agent: id === null ? null : agentNames.get(id) ?? { id, name: `Agent #${id}` } }
  }
  const base: CallRecord[] = (recent.data?.calls ?? []).map(asRecord)
  const search = useHistorySearch({ filters, base, baseComplete: recent.data?.complete === true, names: agentNames })
  const history = search.records
    ? [...new Map([...base, ...search.records].map((record) => [record.id, record])).values()]
    : base
  for (const record of search.records ?? []) {
    if (record.agent && record.agent.name !== `Agent #${record.agent.id}`) agentNames.set(record.agent.id, record.agent)
  }

  // Resolve only missing names in displayed matches and cache them for later filters.
  const criteria = filters ?? DEFAULT_HISTORY_QUERY
  const visible = history.filter((record) => matchesHistoryQuery(record, criteria))
    .sort((a, b) => b.at - a.at)
    .slice(0, criteria.limit === 'all' ? 100 : Number(criteria.limit))
  const missingIds = [...new Set(visible.flatMap((record) =>
    record.agent && !agentNames.has(record.agent.id) ? [Number(record.agent.id)] : [],
  ))].sort((a, b) => a - b)
  const missing = useResource(staff.data && missingIds.length ? `history-agent-names:${missingIds.join(',')}` : null, async (signal) => {
    const result = await Promise.allSettled(missingIds.map((id) => getStaff(id, signal)))
    signal.throwIfAborted()
    const resolved = result.flatMap((item) => item.status === 'fulfilled' ? [{ id: String(item.value.id), name: item.value.fullName }] : [])
    setDirectory((previous) => [...new Map([
      ...previous.map((agent) => [agent.id, agent] as const),
      ...resolved.map((agent) => [agent.id, agent] as const),
    ]).values()])
    return resolved
  })
  for (const record of history) {
    if (record.agent && !agentNames.has(record.agent.id)) agentNames.set(record.agent.id, record.agent)
  }
  const displayHistory = history.map((record) => ({
    ...record,
    agent: record.agent ? agentNames.get(record.agent.id) ?? record.agent : record.agent,
  }))
  const agents = [...agentNames.values()].sort((a, b) => a.name.localeCompare(b.name, 'id') || a.id.localeCompare(b.id))
  const moreAgents = Boolean(staff.data && staff.data.page * staff.data.pageSize < staff.data.total)

  return (
    <HistoryPage
      history={displayHistory}
      now={now}
      agents={agents}
      ready={recent.data !== undefined}
      partial={!search.complete}
      summaryPartial={recent.data?.complete !== true}
      filters={historyRoute.filters}
      onFiltersChange={(next) => { setForceSearch(true); historyRoute.setFilters(next) }}
      selectedId={historyRoute.selectedId}
      onOpenDetail={historyRoute.openDetail}
      onCloseDetail={historyRoute.closeDetail}
      onMonthExplore={() => setMonthExplore(true)}
      oldestMonth={oldest.data}
      onLoadMore={search.canLoadMore ? search.loadMore : !filters && !recent.data?.complete && base.length < 15 ? () => setForceSearch(true) : undefined}
      onAgentExplore={() => { if (moreAgents && !staff.loading) setAgentPage((page) => page + 1) }}
      moreAgents={moreAgents && !staff.loading}
      notice={(
        <>
          <ResourceNotice resource={recovery} what="status tindak lanjut hari ini" />
          {recovery.data && (
            <Card className="gap-2">
              <h2 className="text-base font-bold">Tindak lanjut hari ini</h2>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <span className="text-[#b8541a]"><strong>{recovery.data.openTotal}</strong> belum memiliki tiket tindak lanjut</span>
                <span className="text-[#0e6b63]"><strong>{recovery.data.handledTotal}</strong> sudah memiliki tiket</span>
              </div>
            </Card>
          )}
          <ResourceNotice resource={recent} what="15 panggilan terbaru" />
          <ResourceNotice resource={search.resource} what="hasil filter riwayat" />
          <ResourceNotice resource={staff} what="daftar Agent" />
          <ResourceNotice resource={oldest} what="pilihan bulan" />
          <ResourceNotice resource={missing} what="nama Agent" />
        </>
      )}
    />
  )
}
