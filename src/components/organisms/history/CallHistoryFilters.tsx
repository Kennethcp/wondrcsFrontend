import { CALL_CATEGORY_LABEL } from '../../../utilities/labels'
import { CALL_OUTCOME } from '../../../utilities/tones'
import type { CallCategory } from '../../../types'
import type { HistoryQuery } from '../../../utilities/agentHistory'
import { Select, TextInput } from '../../atoms'
import { SegmentedControl } from '../../molecules'

export type OutcomeFilter = HistoryQuery['outcome']
export type CategoryFilter = CallCategory | 'all'
export type HistoryLimit = '15' | '30' | '50' | '100' | 'all'

const DISPLAY_LIMITS: HistoryLimit[] = ['15', '30', '50', '100', 'all']

const OUTCOME_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'COMPLETED', label: CALL_OUTCOME.COMPLETED.label },
  { value: 'MISSED', label: CALL_OUTCOME.MISSED.label },
  { value: 'FAILED', label: CALL_OUTCOME.FAILED.label },
  { value: 'CANCELLED', label: CALL_OUTCOME.CANCELLED.label },
] as const

const CATEGORIES: CallCategory[] = ['BLOCK_CARD', 'FRAUD_REPORT', 'LOGIN_ISSUE', 'FAILED_TRANSACTION', 'CARD_REPLACEMENT', 'GENERAL']

export function CallHistoryFilters({
  query,
  onQueryChange,
  outcome,
  onOutcomeChange,
  category,
  onCategoryChange,
  agent,
  agentOptions,
  onAgentChange,
  onAgentFocus,
  month,
  monthOptions,
  onMonthChange,
  onMonthFocus,
  limit,
  onLimitChange,
  count,
  visibleCount,
  partial = false,
}: {
  query: string
  onQueryChange: (query: string) => void
  outcome: OutcomeFilter
  onOutcomeChange: (outcome: OutcomeFilter) => void
  category: CategoryFilter
  onCategoryChange: (category: CategoryFilter) => void
  agent: string
  agentOptions?: { value: string; label: string }[]
  onAgentChange: (value: string) => void
  onAgentFocus?: () => void
  month: string
  monthOptions: { value: string; label: string }[]
  onMonthChange: (value: string) => void
  onMonthFocus?: () => void
  limit: HistoryLimit
  onLimitChange: (limit: HistoryLimit) => void
  count: number
  visibleCount: number
  partial?: boolean
}) {
  const supervisorOptions = agentOptions ? [
    ...OUTCOME_OPTIONS.map((option) => option.value === 'FAILED' ? { ...option, label: 'Gagal tersambung' } : option),
    { value: 'ISSUES' as const, label: 'Terlewat / gagal' },
  ] : OUTCOME_OPTIONS
  return (
    <div className="flex flex-wrap items-end gap-3">
      <TextInput
        type="search"
        aria-label="Cari riwayat"
        placeholder={agentOptions ? "Cari Call UUID, penelepon, atau Agent" : "Cari Call UUID, nama, nomor, atau kategori"}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        className="h-11 min-w-0 max-w-90 flex-1 basis-full sm:basis-64"
      />
      <div className="min-w-0 max-w-full overflow-x-auto">
        <SegmentedControl options={supervisorOptions} value={outcome} onChange={onOutcomeChange} label="Filter hasil" size="lg" />
      </div>
      <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
        <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs font-medium text-ink-soft sm:flex-initial sm:basis-auto">
          Filter kategori
          <Select value={category} onChange={(e) => onCategoryChange(e.target.value as CategoryFilter)}>
            <option value="all">Semua kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CALL_CATEGORY_LABEL[c]}</option>
            ))}
          </Select>
        </label>
        {agentOptions && (
          <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs font-medium text-ink-soft sm:flex-initial sm:basis-auto">
            Filter Agent
            <Select value={agent} onFocus={onAgentFocus} onChange={(e) => onAgentChange(e.target.value)}>
              <option value="">Semua Agent</option>
              {agentOptions.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </label>
        )}
        <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs font-medium text-ink-soft sm:flex-initial sm:basis-auto">
          Filter bulan
          <Select value={month} onFocus={onMonthFocus} onChange={(e) => onMonthChange(e.target.value)}>
            <option value="">Semua bulan</option>
            {monthOptions.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </label>
        <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs font-medium text-ink-soft sm:flex-initial sm:basis-auto">
          Jumlah tampilan
          <Select value={limit} onChange={(e) => onLimitChange(e.target.value as HistoryLimit)}>
            {DISPLAY_LIMITS.map((value) => (
              <option key={value} value={value}>{value === 'all' ? 'Semua panggilan' : `${value} panggilan`}</option>
            ))}
          </Select>
        </label>
      </div>
      <span className="ml-auto text-xs text-ink-soft" aria-live="polite">
        {partial ? `Menampilkan ${visibleCount} panggilan yang sudah dimuat` : `Menampilkan ${visibleCount} dari ${count} panggilan`}
      </span>
    </div>
  )
}
