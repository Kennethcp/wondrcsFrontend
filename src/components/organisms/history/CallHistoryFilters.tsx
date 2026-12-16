import { CALL_CATEGORY_LABEL } from '../../../lib/labels'
import type { CallCategory } from '../../../types'
import { Select, TextInput } from '../../atoms'
import { SegmentedControl } from '../../molecules'

export type OutcomeFilter = 'all' | 'COMPLETED' | 'MISSED'
export type CategoryFilter = CallCategory | 'all'

const OUTCOME_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'MISSED', label: 'Terlewat' },
] as const

const CATEGORIES: CallCategory[] = ['BLOCK_CARD', 'FRAUD_REPORT', 'LOGIN_ISSUE', 'CARD_REPLACEMENT', 'GENERAL']

export function CallHistoryFilters({
  query,
  onQueryChange,
  outcome,
  onOutcomeChange,
  category,
  onCategoryChange,
  count,
}: {
  query: string
  onQueryChange: (query: string) => void
  outcome: OutcomeFilter
  onOutcomeChange: (outcome: OutcomeFilter) => void
  category: CategoryFilter
  onCategoryChange: (category: CategoryFilter) => void
  count: number
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TextInput
        type="search"
        aria-label="Cari riwayat"
        placeholder="Cari nama, nomor, kategori, atau ref. blokir"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        className="h-11 max-w-90 flex-1 basis-64"
      />
      <SegmentedControl options={OUTCOME_OPTIONS} value={outcome} onChange={onOutcomeChange} label="Filter hasil" size="lg" />
      <Select aria-label="Filter kategori" value={category} onChange={(e) => onCategoryChange(e.target.value as CategoryFilter)}>
        <option value="all">Semua kategori</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CALL_CATEGORY_LABEL[c]}
          </option>
        ))}
      </Select>
      <span className="ml-auto text-xs text-ink-soft" aria-live="polite">
        {count} panggilan
      </span>
    </div>
  )
}
