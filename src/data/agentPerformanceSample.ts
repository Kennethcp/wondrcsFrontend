import type { PeriodKey } from '../types'

// The signed-in agent's own figures, from Dashboard - Copy.figcraft ›
// "Agent – Performa Saya" (Rina Prameswari, week of 7–12 Des 2026).
// Replace with the agent performance REST endpoint.

export type CallBucket = { label: string; resolved: number; escalated: number }
export type CategoryMix = readonly { category: string; calls: number; escalated: number }[]

/** Calls and follow-up tickets per category this week (adds up to the week's 128 calls / 24 tickets). */
export const MY_CATEGORIES_WEEK = [
  { category: 'TRANSACTION_DISPUTE', calls: 18, escalated: 9 },
  { category: 'CARD_REPLACEMENT', calls: 14, escalated: 6 },
  { category: 'FRAUD_REPORT', calls: 12, escalated: 3 },
  { category: 'LOGIN_ISSUE', calls: 28, escalated: 3 },
  { category: 'GENERAL', calls: 34, escalated: 2 },
  { category: 'BLOCK_CARD', calls: 22, escalated: 1 },
] as const

/** Today's 14 calls by category (includes the categories in today's call history). */
const MY_CATEGORIES_TODAY = [
  { category: 'TRANSACTION_DISPUTE', calls: 2, escalated: 1 },
  { category: 'CARD_REPLACEMENT', calls: 2, escalated: 1 },
  { category: 'FRAUD_REPORT', calls: 2, escalated: 1 },
  { category: 'LOGIN_ISSUE', calls: 3, escalated: 0 },
  { category: 'GENERAL', calls: 3, escalated: 0 },
  { category: 'BLOCK_CARD', calls: 2, escalated: 0 },
] as const

/**
 * Per period: the bars of the volume chart, the category mix (scaled to the
 * period's totals), the call-weighted AHT, the comparison period (calls and tickets) and the % resolved on the call in the
 * three periods before this one, oldest first. The last of those is the
 * comparison period itself, so the trend chart and the KPI badges agree.
 */
export const MY_PERIODS: Record<
  PeriodKey,
  {
    label: string
    chartTitle: string
    buckets: CallBucket[]
    categories: CategoryMix
    ahtSeconds: number
    previous: { label: string; calls: number; escalated: number; ahtSeconds: number }
    trend: { unit: 'day' | 'week' | 'month'; history: [number, number, number] }
  }
> = {
  // Also the console's "Panggilan hari ini" and AHT (14 calls, 3 needing a ticket, 04:21,
  // as on Beranda); calls finished in this session are added on top.
  today: {
    label: 'Hari ini',
    chartTitle: 'Panggilan per jam',
    buckets: [
      { label: '08', resolved: 4, escalated: 1 },
      { label: '09', resolved: 4, escalated: 1 },
      { label: '10', resolved: 3, escalated: 1 },
      { label: '11', resolved: 0, escalated: 0 },
      { label: '12', resolved: 0, escalated: 0 },
      { label: '13', resolved: 0, escalated: 0 },
      { label: '14', resolved: 0, escalated: 0 },
      { label: '15', resolved: 0, escalated: 0 },
    ],
    categories: MY_CATEGORIES_TODAY,
    ahtSeconds: 261,
    previous: { label: 'kemarin', calls: 22, escalated: 4, ahtSeconds: 266 },
    trend: { unit: 'day', history: [83.3, 80, 81.8] },
  },
  week: {
    label: 'Minggu ini',
    chartTitle: 'Panggilan per hari',
    buckets: [
      { label: 'Sen', resolved: 16, escalated: 4 },
      { label: 'Sel', resolved: 19, escalated: 5 },
      { label: 'Rab', resolved: 15, escalated: 3 },
      { label: 'Kam', resolved: 20, escalated: 5 },
      { label: 'Jum', resolved: 18, escalated: 4 },
      { label: 'Sab', resolved: 16, escalated: 3 },
    ],
    categories: MY_CATEGORIES_WEEK,
    ahtSeconds: 261,
    previous: { label: 'minggu lalu', calls: 114, escalated: 25, ahtSeconds: 258 },
    trend: { unit: 'week', history: [74, 77, 78.1] },
  },
  month: {
    label: 'Bulan ini',
    chartTitle: 'Panggilan per minggu',
    buckets: [
      { label: 'Mgg 1', resolved: 79, escalated: 22 },
      { label: 'Mgg 2', resolved: 104, escalated: 24 },
    ],
    categories: MY_CATEGORIES_WEEK,
    ahtSeconds: 266,
    previous: { label: 'periode sama bulan lalu', calls: 205, escalated: 49, ahtSeconds: 275 },
    trend: { unit: 'month', history: [72, 74, 76.1] },
  },
}
