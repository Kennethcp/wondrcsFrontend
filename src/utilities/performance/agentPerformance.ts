import type { ApiCallCounts, ApiCallTotals, ApiCallCountsFrom, ApiPerformanceReport, ApiTeamPerformanceReport } from '../../api/types'
import type { PeriodKey } from '../../types'
import { toCsv } from '../download'
import { formatNumber, formatPercent } from '../format'
import { categoryLabel } from '../labels'
import { person } from '../people'
import { deltasFor, rangeLabel, totalsOf, type AgentStats, type PerformanceSummary } from './performance'
import { formatClock, hourMinute } from '../time'
import { compactDate, dayMonth, monthShort, wibClock } from '../date'

// The Performa pages, from the backend's reports (GET /api/staff/me/performance and
// GET /api/dashboard/performance). The backend counts the calls; percentages, comparisons and
// labels are made here. A call "needs a ticket" when it has a ticket that was not cancelled;
// otherwise it was resolved on the call (first contact resolution).

export type VolumeBucket = { label: string; calls: number; resolved: number; escalated: number }
export type FcrPoint = { label: string; pct: number }

export type MyPerformanceReport = PerformanceSummary & {
  /** When the backend made the report: "14:05" (WIB), and "20261219" for file names. */
  updatedLabel: string
  fileDate: string
  volume: { title: string; buckets: VolumeBucket[] }
  /** Only periods with calls; oldest first, the current period last. */
  fcrTrend: { description: string; points: FcrPoint[] }
}

export const MY_PERIODS: Record<PeriodKey, { label: string; chartTitle: string; previousLabel: string; trend: string }> = {
  today: {
    label: 'Hari ini',
    chartTitle: 'Panggilan per jam',
    previousLabel: 'kemarin di jam yang sama',
    trend: 'Persentase per hari · 4 hari terakhir',
  },
  week: {
    label: 'Minggu ini',
    chartTitle: 'Panggilan per hari',
    previousLabel: 'periode sama minggu lalu',
    trend: 'Persentase per minggu · 4 minggu terakhir',
  },
  month: {
    label: 'Bulan ini',
    chartTitle: 'Panggilan per minggu',
    previousLabel: 'periode sama bulan lalu',
    trend: 'Persentase per bulan · 4 bulan terakhir',
  },
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
/** Working hours always shown on the "today" chart. */
const FIRST_HOUR = 8
const MIN_HOURS = 8

const totalsFrom = (t: ApiCallTotals) => totalsOf(t.calls, t.withTicket, Math.round(t.averageHandleSec ?? 0))
const fcrPct = (c: ApiCallCounts) => (c.resolved / c.calls) * 100

const bucket = (label: string, c?: ApiCallCounts): VolumeBucket => ({
  label,
  calls: c?.calls ?? 0,
  resolved: c?.resolved ?? 0,
  escalated: c?.withTicket ?? 0,
})

function volumeBuckets(period: PeriodKey, volume: readonly ApiCallCountsFrom[]): VolumeBucket[] {
  // The backend starts at the beginning of the period: bucket 0 is 00:00, Monday or the 1st.
  if (period === 'week') return volume.map((b, i) => bucket(WEEKDAYS[i], b))
  if (period === 'month') return volume.map((b, i) => bucket(`Mgg ${i + 1}`, b))
  const firstWithCalls = volume.findIndex((b) => b.calls > 0)
  const first = firstWithCalls === -1 ? FIRST_HOUR : Math.min(FIRST_HOUR, firstWithCalls)
  const last = Math.min(23, Math.max(first + MIN_HOURS - 1, volume.length - 1))
  return Array.from({ length: last - first + 1 }, (_, i) => bucket(String(first + i).padStart(2, '0'), volume[first + i]))
}

const NO_BASELINE = { label: '—', tone: 'muted' } as const

/** The Performa page's figures and labels for one report. */
export function buildMyReport(data: ApiPerformanceReport): MyPerformanceReport {
  const { period } = data
  const config = MY_PERIODS[period]
  const madeAt = wibClock(data.to)
  const totals = totalsFrom(data.totals)
  const before = totalsFrom(data.previous)
  const previous = {
    label: config.previousLabel,
    calls: before.calls,
    fcrPct: before.fcr * 100,
    ticketPct: before.ticketShare * 100,
    ahtSeconds: before.ahtSeconds,
  }

  return {
    period,
    periodLabel: config.label,
    rangeLabel: rangeLabel(period, madeAt),
    updatedLabel: hourMinute(madeAt),
    fileDate: compactDate(madeAt),
    totals,
    categories: data.categories.map((c) => ({
      category: c.callReason,
      calls: c.calls,
      resolved: c.resolved,
      escalated: c.withTicket,
      ticketShare: c.withTicket / c.calls,
    })),
    previous,
    deltas: before.calls ? deltasFor(totals, previous) : { calls: NO_BASELINE, fcr: NO_BASELINE, tickets: NO_BASELINE, aht: NO_BASELINE },
    volume: { title: config.chartTitle, buckets: volumeBuckets(period, data.volume) },
    fcrTrend: {
      description: config.trend,
      points: data.trend
        .filter((t) => t.calls > 0)
        .map((t) => ({ label: period === 'month' ? monthShort(wibClock(t.from)) : dayMonth(wibClock(t.from)), pct: fcrPct(t) })),
    },
  }
}

// ── Team report (Supervisor › Performa) ────────────────────────────────────

export type TeamReport = MyPerformanceReport & { agents: AgentStats[] }

/** The team's report: the same figures over every agent, plus one row per agent. */
export function buildTeamReport(data: ApiTeamPerformanceReport): TeamReport {
  return {
    ...buildMyReport(data),
    agents: data.agents.map((a) => {
      const { calls, escalated, resolved, fcr, ahtSeconds } = totalsFrom(a)
      return {
        agent: person(a.id, a.fullName, a.employeeCode),
        calls,
        escalated,
        resolved,
        fcr,
        ahtSeconds,
        // Periods without calls have no percentage.
        fcrTrend: a.trend.filter((t) => t.calls > 0).map((t) => Math.round(fcrPct(t) * 10) / 10),
      }
    }),
  }
}

/** The agent's report as CSV: the volume buckets, then the categories. */
export function myReportCsv(report: MyPerformanceReport, agent: { name: string; id: string }) {
  const { totals } = report
  return toCsv([
    ['Agent', `${agent.name} (${agent.id})`],
    ['Periode', report.rangeLabel],
    ['AHT', formatClock(totals.ahtSeconds)],
    [],
    ['Waktu', 'Panggilan', 'Selesai langsung', 'Butuh tiket', '% selesai langsung'],
    ...report.volume.buckets.map((b) => [
      b.label,
      formatNumber(b.calls),
      formatNumber(b.resolved),
      formatNumber(b.escalated),
      formatPercent(b.calls ? b.resolved / b.calls : 0),
    ]),
    ['Total', formatNumber(totals.calls), formatNumber(totals.resolved), formatNumber(totals.escalated), formatPercent(totals.fcr)],
    [],
    ['Kategori', 'Panggilan', 'Selesai langsung', 'Butuh tiket', '% butuh tiket'],
    ...report.categories.map((c) => [categoryLabel(c.category), formatNumber(c.calls), formatNumber(c.resolved), formatNumber(c.escalated), formatPercent(c.ticketShare)]),
  ])
}
