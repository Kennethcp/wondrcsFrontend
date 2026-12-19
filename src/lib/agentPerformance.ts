import type { PeriodKey, TeamAgent } from '../types'
import { toCsv } from '../utilities/download'
import { formatNumber, formatPercent } from '../utilities/format'
import { categoryLabel } from '../utilities/labels'
import { person } from '../utilities/people'
import { deltasFor, rangeLabel, totalsOf, type AgentStats, type CategoryStats, type PerformanceSummary } from './performance'
import { formatClock } from '../utilities/time'
import { dayMonth, monthShort, startOfWeek } from '../utilities/date'

// "Performa Saya", computed in the browser from the agent's own calls
// (GET /api/calls) and the follow-up tickets that point at them (GET /api/tickets).
// A call "needs a ticket" when a ticket was opened for it; otherwise it was
// resolved on the call (first contact resolution).

export type VolumeBucket = { label: string; calls: number; resolved: number; escalated: number }
export type FcrPoint = { label: string; pct: number }

/** One call the agent handled (status ENDED). */
export type HandledCall = { at: number; category: string; durationSeconds: number; needsTicket: boolean }

export type MyPerformanceReport = PerformanceSummary & {
  volume: { title: string; buckets: VolumeBucket[] }
  /** Only periods with calls; oldest first, the current period last. */
  fcrTrend: { description: string; points: FcrPoint[] }
}

type Unit = 'day' | 'week' | 'month'

export const MY_PERIODS: Record<PeriodKey, { label: string; unit: Unit; chartTitle: string; previousLabel: string; trend: string }> = {
  today: {
    label: 'Hari ini',
    unit: 'day',
    chartTitle: 'Panggilan per jam',
    previousLabel: 'kemarin di jam yang sama',
    trend: 'Persentase per hari · 4 hari terakhir',
  },
  week: {
    label: 'Minggu ini',
    unit: 'week',
    chartTitle: 'Panggilan per hari',
    previousLabel: 'periode sama minggu lalu',
    trend: 'Persentase per minggu · 4 minggu terakhir',
  },
  month: {
    label: 'Bulan ini',
    unit: 'month',
    chartTitle: 'Panggilan per minggu',
    previousLabel: 'periode sama bulan lalu',
    trend: 'Persentase per bulan · 4 bulan terakhir',
  },
}

/** Number of periods on the trend chart (the current one included). */
const TREND_PERIODS = 4
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
/** Working hours always shown on the "today" chart. */
const FIRST_HOUR = 8
const MIN_HOURS = 8

/** Start of the period `back` units before the one containing `now`. */
function periodStart(unit: Unit, now: number, back = 0) {
  const d = new Date(unit === 'week' ? startOfWeek(now) : now)
  d.setHours(0, 0, 0, 0)
  if (unit === 'day') d.setDate(d.getDate() - back)
  else if (unit === 'week') d.setDate(d.getDate() - back * 7)
  else d.setMonth(d.getMonth() - back, 1)
  return d.getTime()
}

/** Earliest call time required for the selected period, its comparison and four-period trend. */
export function reportSince(period: PeriodKey, now: number) {
  return periodStart(MY_PERIODS[period].unit, now, TREND_PERIODS - 1)
}

function summarize(calls: readonly HandledCall[]) {
  const escalated = calls.filter((c) => c.needsTicket).length
  const aht = calls.length ? Math.round(calls.reduce((s, c) => s + c.durationSeconds, 0) / calls.length) : 0
  return totalsOf(calls.length, escalated, aht)
}

function volumeBuckets(period: PeriodKey, start: number, now: number, calls: readonly HandledCall[]): VolumeBucket[] {
  let labels: string[]
  let indexOf: (at: number) => number
  if (period === 'today') {
    const hours = calls.map((c) => new Date(c.at).getHours())
    const first = Math.min(FIRST_HOUR, ...hours)
    const last = Math.min(23, Math.max(first + MIN_HOURS - 1, new Date(now).getHours(), ...hours))
    labels = Array.from({ length: last - first + 1 }, (_, i) => String(first + i).padStart(2, '0'))
    indexOf = (at) => new Date(at).getHours() - first
  } else if (period === 'week') {
    // Monday up to today.
    labels = WEEKDAYS.slice(0, ((new Date(now).getDay() + 6) % 7) + 1)
    indexOf = (at) => (new Date(at).getDay() + 6) % 7
  } else {
    // "Mgg 1" = the 1st–7th of the month, and so on up to this week.
    const weekOf = (at: number) => Math.floor((new Date(at).getDate() - 1) / 7)
    labels = Array.from({ length: weekOf(now) + 1 }, (_, i) => `Mgg ${i + 1}`)
    indexOf = weekOf
  }

  const buckets = labels.map((label) => ({ label, calls: 0, resolved: 0, escalated: 0 }))
  for (const call of calls) {
    if (call.at < start) continue
    const bucket = buckets[Math.min(buckets.length - 1, Math.max(0, indexOf(call.at)))]
    bucket.calls += 1
    bucket[call.needsTicket ? 'escalated' : 'resolved'] += 1
  }
  return buckets
}

function categoriesOf(calls: readonly HandledCall[]): CategoryStats[] {
  const byCategory = new Map<string, CategoryStats>()
  for (const call of calls) {
    const c = byCategory.get(call.category) ?? { category: call.category, calls: 0, escalated: 0, resolved: 0, ticketShare: 0 }
    c.calls += 1
    c[call.needsTicket ? 'escalated' : 'resolved'] += 1
    c.ticketShare = c.escalated / c.calls
    byCategory.set(call.category, c)
  }
  return [...byCategory.values()].sort((a, b) => b.ticketShare - a.ticketShare || b.calls - a.calls)
}

function trendLabel(unit: Unit, start: number, now: number, back: number) {
  return unit === 'month' ? monthShort(now, back) : dayMonth(start)
}

const NO_BASELINE = { label: '—', tone: 'muted' } as const

/** The agent's report for one period, from every call they handled since the selected period's `reportSince(period, now)`. */
export function buildMyReport(period: PeriodKey, now: number, all: readonly HandledCall[]): MyPerformanceReport {
  const config = MY_PERIODS[period]
  const { unit } = config
  const start = periodStart(unit, now)
  const current = all.filter((c) => c.at >= start && c.at <= now)
  const totals = summarize(current)

  // The same elapsed span of the period before, so a half-finished day or week compares fairly.
  const prevStart = periodStart(unit, now, 1)
  const prevEnd = Math.min(start, prevStart + (now - start))
  const before = summarize(all.filter((c) => c.at >= prevStart && c.at < prevEnd))
  const previous = {
    label: config.previousLabel,
    calls: before.calls,
    fcrPct: before.fcr * 100,
    ticketPct: before.ticketShare * 100,
    ahtSeconds: before.ahtSeconds,
  }
  const deltas = before.calls ? deltasFor(totals, previous) : { calls: NO_BASELINE, fcr: NO_BASELINE, tickets: NO_BASELINE, aht: NO_BASELINE }

  const points: FcrPoint[] = []
  for (let back = TREND_PERIODS - 1; back >= 0; back--) {
    const from = periodStart(unit, now, back)
    const inPeriod = (at: number) => at >= from && (back === 0 ? at <= now : at < periodStart(unit, now, back - 1))
    const t = summarize(all.filter((c) => inPeriod(c.at)))
    if (t.calls) points.push({ label: trendLabel(unit, from, now, back), pct: t.fcr * 100 })
  }

  return {
    period,
    periodLabel: config.label,
    rangeLabel: rangeLabel(period, now),
    totals,
    categories: categoriesOf(current),
    previous,
    deltas,
    volume: { title: config.chartTitle, buckets: volumeBuckets(period, start, now, current) },
    fcrTrend: { description: config.trend, points },
  }
}

// ── Team report (Supervisor › Performa) ────────────────────────────────────

/** A handled call and the agent (staff id) who handled it. */
export type TeamCall = HandledCall & { agentId: string }

export type TeamReport = MyPerformanceReport & { agents: AgentStats[] }

/** The team's report for one period: the agent report's figures over every agent, plus one row per agent. */
export function buildTeamReport(period: PeriodKey, now: number, all: readonly TeamCall[], roster: readonly TeamAgent[]): TeamReport {
  const report = buildMyReport(period, now, all)
  const unit = MY_PERIODS[period].unit
  const start = periodStart(unit, now)
  const known = new Map(roster.map((a) => [a.id, a]))

  const byAgent = new Map<string, TeamCall[]>()
  for (const call of all) byAgent.set(call.agentId, [...(byAgent.get(call.agentId) ?? []), call])

  const agents: AgentStats[] = []
  for (const [agentId, calls] of byAgent) {
    const current = calls.filter((c) => c.at >= start && c.at <= now)
    if (!current.length) continue
    const t = summarize(current)
    // % resolved across the same four periods used by the selected report.
    const fcrTrend: number[] = []
    for (let back = TREND_PERIODS - 1; back >= 0; back--) {
      const from = periodStart(unit, now, back)
      const to = back === 0 ? now + 1 : periodStart(unit, now, back - 1)
      const segment = summarize(calls.filter((c) => c.at >= from && c.at < to))
      if (segment.calls) fcrTrend.push(Math.round(segment.fcr * 1000) / 10)
    }
    agents.push({
      agent: known.get(agentId) ?? person(agentId, `Agent #${agentId}`),
      calls: t.calls,
      escalated: t.escalated,
      resolved: t.resolved,
      fcr: t.fcr,
      ahtSeconds: t.ahtSeconds,
      fcrTrend,
    })
  }
  return { ...report, agents }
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
