import { AGENT_WEEK, CATEGORY_WEEK, PERIODS, teamAgent } from '../../data/supervisorSample'
import type { PeriodKey, TeamAgent } from '../../types'
import { toCsv } from '../download'
import { distribute, formatNumber, formatPercent } from '../format'
import { formatClock } from '../time'
import { shortDate, startOfWeek } from '../date'

export type AgentStats = {
  agent: TeamAgent
  calls: number
  escalated: number
  resolved: number
  /** Share resolved on the call (first-contact resolution), 0–1. */
  fcr: number
  ahtSeconds: number
  /** FCR % over the last four periods with calls, oldest first (the current one last). */
  fcrTrend: number[]
}

export type CategoryStats = { category: string; calls: number; escalated: number; resolved: number; ticketShare: number }
export type TrendPoint = { label: string; calls: number; fcr: number }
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

export type PerformanceReport = PerformanceSummary & { agents: AgentStats[] }

type SamplePerformanceReport = PerformanceReport & {
  trendTitle: string
  trend: TrendPoint[]
}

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

/** Totals from calls, follow-up tickets and the call-weighted AHT. */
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

/**
 * Splits a period's calls and tickets over categories in proportion to a
 * reference mix, so the parts add up to the totals; highest ticket share first.
 */
export function splitCategories(
  calls: number,
  escalated: number,
  mix: readonly { category: string; calls: number; escalated: number }[],
): CategoryStats[] {
  const categoryCalls = distribute(calls, mix.map((c) => c.calls))
  const categoryEscalated = distribute(escalated, mix.map((c) => c.escalated))
  return mix
    .map((c, i) => {
      const total = categoryCalls[i]
      const esc = Math.min(total, categoryEscalated[i])
      return { category: c.category, calls: total, escalated: esc, resolved: total - esc, ticketShare: total ? esc / total : 0 }
    })
    .sort((a, b) => b.ticketShare - a.ticketShare)
}

/** Builds the Performa agent report for a period from the weekly figures. */
export function buildReport(period: PeriodKey, now: number): SamplePerformanceReport {
  const config = PERIODS[period]
  const scale = (n: number) => Math.max(0, Math.round(n * config.factor))

  const agents: AgentStats[] = AGENT_WEEK.map((w) => {
    const calls = scale(w.calls)
    const escalated = Math.min(calls, scale(w.escalated))
    const fcr = calls ? (calls - escalated) / calls : 0
    return {
      agent: teamAgent(w.agentId),
      calls,
      escalated,
      resolved: calls - escalated,
      fcr,
      ahtSeconds: w.ahtSeconds,
      fcrTrend: [...w.fcrHistory, Math.round(((w.calls - w.escalated) / w.calls) * 1000) / 10],
    }
  })

  const calls = agents.reduce((s, a) => s + a.calls, 0)
  const escalated = agents.reduce((s, a) => s + a.escalated, 0)
  const ahtSeconds = calls ? Math.round(agents.reduce((s, a) => s + a.ahtSeconds * a.calls, 0) / calls) : 0
  const totals = totalsOf(calls, escalated, ahtSeconds)

  const trendCalls = distribute(calls, config.trend.weights)
  const trend = config.trend.buckets.map((label, i) => ({ label, calls: trendCalls[i], fcr: config.trend.fcr[i] }))

  return {
    period,
    periodLabel: config.label,
    rangeLabel: rangeLabel(period, now),
    trendTitle: config.trend.title,
    agents,
    categories: splitCategories(calls, escalated, CATEGORY_WEEK),
    trend,
    totals,
    previous: config.previous,
    deltas: deltasFor(totals, config.previous),
  }
}

/** Agents ordered by first-contact resolution, best first. */
export function ranking(report: PerformanceReport) {
  return [...report.agents].sort((a, b) => b.fcr - a.fcr || b.calls - a.calls)
}

/** The team report as CSV (semicolon-separated, for Excel in id-ID). */
export function reportCsv(report: PerformanceReport) {
  return toCsv([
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
