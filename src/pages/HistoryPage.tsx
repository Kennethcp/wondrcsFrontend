import { useId, useState, type ReactNode } from 'react'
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
import { dayLabel } from '../lib/time'
import type { CallRecord } from '../types'

// "Riwayat" page, restyled from the old "Agent - Riwayat" frame into the Agent Console design.

/** `notice` is the loading / error line for the history from the backend. */
export function HistoryPage({ history, now, notice }: { history: CallRecord[]; now: number; notice?: ReactNode }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [outcome, setOutcome] = useState<OutcomeFilter>('all')
  const [category, setCategory] = useState<CategoryFilter>('all')

  const q = query.trim().toLowerCase()
  const filtered = history
    .filter((c) => outcome === 'all' || c.outcome === outcome)
    .filter((c) => category === 'all' || c.category === category)
    .filter((c) => !q || `${c.name} ${c.detail} ${c.category} ${c.blockRef ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => b.at - a.at)

  const groups: CallGroup[] = []
  for (const c of filtered) {
    const label = dayLabel(c.at, now)
    const group = groups.at(-1)
    if (group?.label === label) group.items.push(c)
    else groups.push({ label, items: [c] })
  }

  return (
    <PageTemplate title="Riwayat panggilan" description="Panggilan yang dirutekan ke Anda dalam 7 hari terakhir, tercatat di CALL_EVENT.">
      {notice}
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
