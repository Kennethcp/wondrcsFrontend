import type { PeriodKey, TeamAgent } from '../types'
import { toCsv } from './download'
import { formatNumber, formatPercent } from './format'
import { formatClock, shortDate, startOfWeek } from './time'

// Shared figures of the Performa pages. The reports themselves are computed
// from real calls and tickets in lib/myPerformance.ts (agent and team).

export type AgentStats = {
  agent: TeamAgent
  calls: number
  escalated: number
  resolved: number
  /** Share resolved on the call (first-contact resolution), 0–1. */
  fcr: number
  ahtSeconds: number
  /** FCR % of the last four weeks that had calls, oldest first. */
  fcrTrend: number[]
}

export type CategoryStats = { category: string; calls: number; escalated: number; resolved: number; ticketShare: number }
export type Delta = { label: string; tone: 'good' | 'red' | 'muted' }

export type PerformanceTotals = { calls: number; resolved: number; escalated: number; fcr: number; ticketShare: number; ahtSeconds: number }

/** The comparison period behind the KPI badges. */
export type PeriodBaseline = { label: string; calls: number; fcrPct: number; ticketPct: number; ahtSeconds: number }

/** What the KPI row, the outcome donut and the category bars need; shared by the team and agent reports. */
export type PerformanceSummary = {
  period: PeriodKey
  periodLabel: string
  rangeLabel: string
  totals: PerformanceTotals
  categories: CategoryStats[]
  previous: PeriodBaseline
  deltas: { calls: Delta; fcr: Delta; tickets: Delta; aht: Delta }
}

/** The team report: the summary plus one row per agent. */
export type PerformanceReport = PerformanceSummary & { agents: AgentStats[] }

/** "Minggu ini, 7–12 Des 2026" */
export function rangeLabel(period: PeriodKey, now: number) {
  const today = shortDate(now)
  if (period === 'today') return `Hari ini, ${today}`
  if (period === 'month') return `Bulan ini, 1–${today}`
  const monday = new Date(startOfWeek(now))
  const sameMonth = monday.getMonth() === new Date(now).getMonth()
  return `Minggu ini, ${sameMonth ? monday.getDate() : shortDate(monday.getTime())}–${today}`
}

/** Points change as "▲ 2 poin"; `higherIsBetter` picks the colour. */
function pointsDelta(now: number, before: number, higherIsBetter: boolean): Delta {
  const diff = Math.round(now - before)
  if (diff === 0) return { label: 'Stabil', tone: 'muted' }
  const good = diff > 0 === higherIsBetter
  return { label: `${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)} poin`, tone: good ? 'good' : 'red' }
}

/** Totals from calls, follow-up tickets and the average handle time. */
export function totalsOf(calls: number, escalated: number, ahtSeconds: number): PerformanceTotals {
  return {
    calls,
    resolved: calls - escalated,
    escalated,
    fcr: calls ? (calls - escalated) / calls : 0,
    ticketShare: calls ? escalated / calls : 0,
    ahtSeconds,
  }
}

/** KPI badges: this period against its baseline. */
export function deltasFor(totals: PerformanceTotals, prev: PeriodBaseline): PerformanceSummary['deltas'] {
  const callChange = prev.calls ? Math.round(((totals.calls - prev.calls) / prev.calls) * 100) : 0
  const ahtDiff = totals.ahtSeconds - prev.ahtSeconds
  return {
    calls:
      callChange === 0
        ? { label: 'Stabil', tone: 'muted' }
        : { label: `${callChange > 0 ? '▲' : '▼'} ${Math.abs(callChange)}%`, tone: callChange > 0 ? 'good' : 'muted' },
    fcr: pointsDelta(totals.fcr * 100, prev.fcrPct, true),
    tickets: pointsDelta(totals.ticketShare * 100, prev.ticketPct, false),
    aht:
      Math.abs(ahtDiff) < 5
        ? { label: 'Stabil', tone: 'muted' }
        : { label: `${ahtDiff > 0 ? '▲' : '▼'} ${formatClock(Math.abs(ahtDiff))}`, tone: ahtDiff < 0 ? 'good' : 'red' },
  }
}

/** Agents ordered by first-contact resolution, best first. */
export function ranking(report: PerformanceReport) {
  return [...report.agents].sort((a, b) => b.fcr - a.fcr || b.calls - a.calls)
}

/** The team report as CSV (semicolon-separated, for Excel in id-ID). */
export function reportCsv(report: PerformanceReport) {
  return toCsv([
    ['Periode', report.rangeLabel],
    [],
    ['Peringkat', 'Kode pegawai', 'Agent', 'Panggilan', 'Selesai langsung', '% selesai langsung', 'Butuh tiket', 'AHT'],
    ...ranking(report).map((a, i) => [
      String(i + 1),
      a.agent.code ?? a.agent.id,
      a.agent.name,
      formatNumber(a.calls),
      formatNumber(a.resolved),
      formatPercent(a.fcr, 1),
      formatNumber(a.escalated),
      formatClock(a.ahtSeconds),
    ]),
  ])
}
