import { useState } from 'react'
import { Pill } from '../../components/atoms'
import { AlertDetailCard, AlertListCard, FraudKpis, type AlertFilter } from '../../components/organisms/fraud'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { WATCH_ALERTS } from '../../data/supervisorSample'

// Built from Dashboard - Copy.figcraft › "Supervisor – Security & Fraud Watchlist".
// Still sample data: the alerts arrive on the SSE stream (a later step), and the
// backend has no endpoint to mark an alert reviewed/closed, so those actions are hidden.

export function FraudWatchlistPage() {
  const alertsAll = WATCH_ALERTS
  const [filter, setFilter] = useState<AlertFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(alertsAll[0]?.id ?? null)

  const alerts = alertsAll.filter((a) => filter === 'all' || a.type === filter).sort((a, b) => b.at - a.at)
  const selected = alertsAll.find((a) => a.id === selectedId) ?? null

  return (
    <PageTemplate
      title="Security & fraud watchlist"
      description="Alert real-time untuk VERIFICATION_FAILED (3x gagal) dan FRAUD_REPORTED"
      actions={<Pill tone="soft">Data contoh · belum tersambung</Pill>}
    >
      <FraudKpis alerts={alertsAll} />
      <SplitTemplate
        stickyAside
        main={<AlertListCard alerts={alerts} filter={filter} onFilterChange={setFilter} selectedId={selectedId} onSelect={setSelectedId} />}
        aside={<AlertDetailCard alert={selected} />}
      />
    </PageTemplate>
  )
}
