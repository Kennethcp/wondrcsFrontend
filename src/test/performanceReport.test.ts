import { expect, it } from 'vitest'
import type { ApiPerformanceReport } from '../api/types'
import { buildMyReport, buildTeamReport, myReportCsv } from '../utilities/performance/agentPerformance'
import { reportCsv } from '../utilities/performance/performance'
import { AGENT_REPORT, TEAM_REPORT } from './performanceFixture'

const at = (date: string) => new Date(`${date}+07:00`).toISOString()
const none = { calls: 0, resolved: 0, withTicket: 0 }

it('menghitung KPI dan selisih dari angka laporan backend', () => {
  const report = buildMyReport(AGENT_REPORT)
  expect(report.totals).toEqual({ calls: 3, resolved: 2, escalated: 1, fcr: 2 / 3, ticketShare: 1 / 3, ahtSeconds: 45 })
  expect(report.previous).toMatchObject({ calls: 2, fcrPct: 50, ticketPct: 50, ahtSeconds: 60, label: 'kemarin di jam yang sama' })
  expect(report.deltas.calls.label).toBe('▲ 50%')
  expect(report.deltas.fcr).toEqual({ label: '▲ 17 poin', tone: 'good' })
  expect(report.categories.map((c) => [c.category, c.calls, c.escalated, c.ticketShare])).toEqual([['GENERAL', 2, 1, 0.5], ['BLOCK_CARD', 1, 0, 0]])
})

it('tidak membandingkan dengan periode sebelumnya yang kosong', () => {
  const report = buildMyReport({ ...AGENT_REPORT, previous: { ...AGENT_REPORT.previous, ...none, averageHandleSec: null } })
  expect(Object.values(report.deltas).map((d) => d.label)).toEqual(['—', '—', '—', '—'])
})

it('memakai waktu WIB untuk rentang, jam laporan, dan label tren di zona waktu browser mana pun', () => {
  const report = buildMyReport(AGENT_REPORT)
  expect(report.rangeLabel).toBe('Hari ini, 19 Des 2026')
  expect(report.updatedLabel).toBe('14:05')
  expect(report.fileDate).toBe('20261219')
  // Hari tanpa panggilan (17 Des) tidak punya persentase, jadi dilewati.
  expect(report.fcrTrend.points).toEqual([{ label: '16 Des', pct: 75 }, { label: '18 Des', pct: 50 }, { label: '19 Des', pct: (2 / 3) * 100 }])
})

it('grafik hari ini mulai jam 08 sampai minimal jam 15, dan mundur bila ada panggilan lebih pagi', () => {
  const buckets = buildMyReport(AGENT_REPORT).volume.buckets
  expect(buckets.map((b) => b.label)).toEqual(['08', '09', '10', '11', '12', '13', '14', '15'])
  expect(buckets[1]).toEqual({ label: '09', calls: 1, resolved: 1, escalated: 0 })
  expect(buckets[5]).toEqual({ label: '13', calls: 2, resolved: 1, escalated: 1 })

  const early = { ...AGENT_REPORT, volume: AGENT_REPORT.volume.map((b, hour) => (hour === 6 ? { ...b, calls: 1, resolved: 1 } : b)) }
  expect(buildMyReport(early).volume.buckets[0]).toEqual({ label: '06', calls: 1, resolved: 1, escalated: 0 })
})

it('memberi label hari dan minggu pada grafik mingguan dan bulanan', () => {
  const week: ApiPerformanceReport = {
    ...AGENT_REPORT, period: 'week', from: at('2026-12-14T00:00:00'),
    volume: [14, 15, 16].map((day) => ({ from: at(`2026-12-${day}T00:00:00`), ...none })),
  }
  expect(buildMyReport(week).volume.buckets.map((b) => b.label)).toEqual(['Sen', 'Sel', 'Rab'])
  expect(buildMyReport(week).rangeLabel).toBe('Minggu ini, 14–19 Des 2026')

  const month: ApiPerformanceReport = {
    ...AGENT_REPORT, period: 'month', from: at('2026-12-01T00:00:00'),
    volume: ['01', '08', '15'].map((day) => ({ from: at(`2026-12-${day}T00:00:00`), ...none })),
    trend: ['09', '10', '11', '12'].map((m) => ({ from: at(`2026-${m}-01T00:00:00`), calls: 1, resolved: 1, withTicket: 0 })),
  }
  const report = buildMyReport(month)
  expect(report.volume.buckets.map((b) => b.label)).toEqual(['Mgg 1', 'Mgg 2', 'Mgg 3'])
  expect(report.fcrTrend.points.map((p) => p.label)).toEqual(['Sep', 'Okt', 'Nov', 'Des'])
})

it('laporan tim memakai nama dan kode pegawai dari backend, juga di CSV', () => {
  const report = buildTeamReport(TEAM_REPORT)
  expect(report.agents[1]).toMatchObject({
    agent: { id: '1', name: 'Agent Satu', code: 'AGT-000001' }, calls: 2, resolved: 1, escalated: 1, fcr: 0.5, ahtSeconds: 53, fcrTrend: [75, 75, 50],
  })
  const lines = reportCsv(report).split(/\r?\n/)
  expect(lines[1]).toContain('AGT-000002')
  expect(lines[2]).toContain('AGT-000001')
})

it('CSV agent memuat total laporan', () => {
  expect(myReportCsv(buildMyReport(AGENT_REPORT), { name: 'Agent Satu', id: 'AGT-000001' })).toContain('Agent Satu (AGT-000001)')
})
