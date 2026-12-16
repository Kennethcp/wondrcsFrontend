import { useId, useState } from 'react'
import { Card } from '../components/atoms'
import {
  CallHistoryFilters,
  CallHistoryTable,
  HistoryKpis,
  type CallGroup,
  type CategoryFilter,
  type OutcomeFilter,
} from '../components/organisms/history'
import { PageTemplate } from '../components/templates'
import { categoryLabel } from '../lib/labels'
import { dayLabel } from '../lib/time'
import type { CallRecord } from '../types'

// "Riwayat" page, restyled from the old "Agent - Riwayat" frame into the Agent Console design.

export function HistoryPage({ history, now }: { history: CallRecord[]; now: number }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [outcome, setOutcome] = useState<OutcomeFilter>('all')
  const [category, setCategory] = useState<CategoryFilter>('all')

  const q = query.trim().toLowerCase()
  const filtered = history
    .filter((c) => outcome === 'all' || c.outcome === outcome)
    .filter((c) => category === 'all' || c.category === category)
    .filter((c) => !q || `${c.name} ${c.detail} ${categoryLabel(c.category)} ${c.blockRef ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => b.at - a.at)

  const groups: CallGroup[] = []
  for (const c of filtered) {
    const label = dayLabel(c.at, now)
    const group = groups.at(-1)
    if (group?.label === label) group.items.push(c)
    else groups.push({ label, items: [c] })
  }

  return (
    <PageTemplate title="Riwayat panggilan" description="Semua panggilan yang dirutekan ke Anda.">
      <HistoryKpis history={history} now={now} />
      <Card className="gap-5" labelledBy={`${id}-list`}>
        <h2 id={`${id}-list`} className="sr-only">
          Daftar panggilan
        </h2>
        <CallHistoryFilters
          query={query}
          onQueryChange={setQuery}
          outcome={outcome}
          onOutcomeChange={setOutcome}
          category={category}
          onCategoryChange={setCategory}
          count={filtered.length}
        />
        <CallHistoryTable groups={groups} />
      </Card>
    </PageTemplate>
  )
}
