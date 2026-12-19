import { MY_PERIODS } from '../data/agentPerformanceSample'
import type { CallRecord, PeriodKey, Ticket } from '../types'
import { toCsv } from '../utilities/download'
import { formatNumber, formatPercent } from '../utilities/format'
import { categoryLabel } from '../utilities/labels'
import { deltasFor, rangeLabel, splitCategories, totalsOf, type PerformanceSummary } from './performance'
import { formatClock } from '../utilities/time'
import { dayMonth, monthShort, startOfWeek } from '../utilities/date'

export type VolumeBucket = { label: string; calls: number; resolved: number; escalated: number }
export type FcrPoint = { label: string; pct: number }

/** "Performa Saya": the signed-in agent's own calls for one period. */
export type MyPerformanceReport = PerformanceSummary & {
  volume: { title: string; buckets: VolumeBucket[] }
  fcrTrend: { description: string; points: FcrPoint[] }
}

const TREND_UNIT = {
  day: 'Persentase per hari · 4 hari terakhir',
  week: 'Persentase per minggu · 4 minggu terakhir',
  month: 'Persentase per bulan · 4 bulan terakhir',
} as const

/** Label of the bucket `back` units before the current one. */
function trendLabel(unit: keyof typeof TREND_UNIT, now: number, back: number) {
  if (unit === 'month') return monthShort(now, back)
  const anchor = new Date(unit === 'week' ? startOfWeek(now) : now)
  anchor.setDate(anchor.getDate() - back * (unit === 'week' ? 7 : 1))
  return dayMonth(anchor.getTime())
}

/** A call the agent finished in this console session (not yet in the reporting snapshot). */
export type SessionCall = { at: number; category: string; durationSeconds: number; needsTicket: boolean }

/** Completed calls with whether a follow-up ticket was opened for them. */
export function sessionCalls(records: readonly CallRecord[], tickets: readonly Ticket[]): SessionCall[] {
  return records
    .filter((r) => r.outcome === 'COMPLETED')
    .map((r) => ({ at: r.at, category: r.category, durationSeconds: r.durationSeconds, needsTicket: tickets.some((t) => t.callUuid === r.id) }))
}

/** Which volume bar a call made at `at` belongs to: its hour, its weekday, or the current week. */
function bucketIndex(period: PeriodKey, labels: string[], at: number) {
  const d = new Date(at)
  const index =
    period === 'today'
      ? labels.indexOf(String(d.getHours()).padStart(2, '0'))
      : period === 'week'
        ? (d.getDay() + 6) % 7
        : labels.length - 1
  if (index >= 0 && index < labels.length) return index
  return period === 'today' && d.getHours() < Number(labels[0]) ? 0 : labels.length - 1
}

export function buildMyReport(period: PeriodKey, now: number, session: readonly SessionCall[] = []): MyPerformanceReport {
  const config = MY_PERIODS[period]
  const buckets = config.buckets.map((b) => ({ ...b, calls: b.resolved + b.escalated }))
  const baseCalls = buckets.reduce((s, b) => s + b.calls, 0)
  const base = splitCategories(baseCalls, buckets.reduce((s, b) => s + b.escalated, 0), config.categories)

  const labels = buckets.map((b) => b.label)
  const byCategory = new Map(base.map((c) => [c.category, { ...c }]))
  for (const call of session) {
    const bucket = buckets[bucketIndex(period, labels, call.at)]
    bucket.calls += 1
    bucket[call.needsTicket ? 'escalated' : 'resolved'] += 1
    const category = byCategory.get(call.category) ?? { category: call.category, calls: 0, escalated: 0, resolved: 0, ticketShare: 0 }
    category.calls += 1
    category[call.needsTicket ? 'escalated' : 'resolved'] += 1
    category.ticketShare = category.escalated / category.calls
    byCategory.set(call.category, category)
  }

  const calls = baseCalls + session.length
  const escalated = buckets.reduce((s, b) => s + b.escalated, 0)
  const sessionSeconds = session.reduce((s, c) => s + c.durationSeconds, 0)
  const ahtSeconds = calls ? Math.round((config.ahtSeconds * baseCalls + sessionSeconds) / calls) : 0
  const totals = totalsOf(calls, escalated, ahtSeconds)
  const categories = [...byCategory.values()].sort((a, b) => b.ticketShare - a.ticketShare)

  const prev = config.previous
  const previous = {
    label: prev.label,
    calls: prev.calls,
    fcrPct: prev.calls ? ((prev.calls - prev.escalated) / prev.calls) * 100 : 0,
    ticketPct: prev.calls ? (prev.escalated / prev.calls) * 100 : 0,
    ahtSeconds: prev.ahtSeconds,
  }

  const { unit, history } = config.trend
  const pcts = [...history, totals.fcr * 100]

  return {
    period,
    periodLabel: config.label,
    rangeLabel: rangeLabel(period, now),
    totals,
    categories,
    previous,
    deltas: deltasFor(totals, previous),
    volume: { title: config.chartTitle, buckets },
    fcrTrend: {
      description: TREND_UNIT[unit],
      points: pcts.map((pct, i) => ({ label: trendLabel(unit, now, pcts.length - 1 - i), pct })),
    },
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
