import type { ApiCallCounts, ApiPerformanceReport, ApiTeamPerformanceReport } from '../api/types'

const at = (date: string) => new Date(`${date}+07:00`).toISOString()
const counts = (calls: number, withTicket: number): ApiCallCounts => ({ calls, resolved: calls - withTicket, withTicket })

/** GET /api/staff/me/performance?period=today, made on Saturday 19 December 2026 at 14:05 WIB. */
export const AGENT_REPORT: ApiPerformanceReport = {
  period: 'today',
  from: at('2026-12-19T00:00:00'),
  to: at('2026-12-19T14:05:00'),
  totals: { ...counts(3, 1), averageHandleSec: 45.4 },
  previous: { from: at('2026-12-18T00:00:00'), to: at('2026-12-18T14:05:00'), ...counts(2, 1), averageHandleSec: 60 },
  volume: Array.from({ length: 15 }, (_, hour) => ({
    from: at(`2026-12-19T${String(hour).padStart(2, '0')}:00:00`),
    ...(hour === 9 ? counts(1, 0) : hour === 13 ? counts(2, 1) : counts(0, 0)),
  })),
  trend: [
    { from: at('2026-12-16T00:00:00'), ...counts(4, 1) },
    { from: at('2026-12-17T00:00:00'), ...counts(0, 0) },
    { from: at('2026-12-18T00:00:00'), ...counts(2, 1) },
    { from: at('2026-12-19T00:00:00'), ...counts(3, 1) },
  ],
  categories: [
    { callReason: 'GENERAL', ...counts(2, 1) },
    { callReason: 'BLOCK_CARD', ...counts(1, 0) },
  ],
}

/** GET /api/dashboard/performance?period=today, same moment. */
export const TEAM_REPORT: ApiTeamPerformanceReport = {
  ...AGENT_REPORT,
  agents: [
    {
      id: 2, fullName: 'Agent Dua', employeeCode: 'AGT-000002', ...counts(1, 0), averageHandleSec: 30,
      trend: AGENT_REPORT.trend.map((t, i) => ({ from: t.from, ...(i === 3 ? counts(1, 0) : counts(0, 0)) })),
    },
    {
      id: 1, fullName: 'Agent Satu', employeeCode: 'AGT-000001', ...counts(2, 1), averageHandleSec: 52.5,
      trend: AGENT_REPORT.trend.map((t, i) => ({ from: t.from, ...(i === 3 ? counts(2, 1) : i === 1 ? counts(0, 0) : counts(4, 1)) })),
    },
  ],
}
