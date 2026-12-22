import { render, screen, within } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { CallOutcomeCard, CallVolumeCard, CallsPerAgentCard, CategoryBreakdownCard, FcrTrendCard } from '../components/organisms/performance'
import { buildTeamReport } from '../utilities/performance/agentPerformance'
import { person } from '../utilities/people'

let container: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'))
  view = undefined
})

afterEach(() => {
  view?.unmount()
  container.remove()
})

it('merender grafik Recharts dari angka laporan yang sama untuk seluruh kategori dan Agent', () => {
  const now = new Date(2026, 11, 19, 14).getTime()
  const report = buildTeamReport('today', now, [
    { agentId: '1', at: now - 60_000, category: 'GENERAL', durationSeconds: 45, needsTicket: false },
    { agentId: '1', at: now - 120_000, category: 'GENERAL', durationSeconds: 60, needsTicket: true },
    { agentId: '2', at: now - 180_000, category: 'BLOCK_CARD', durationSeconds: 30, needsTicket: false },
  ], [person(1, 'Agent Satu'), person(2, 'Agent Dua')])
  view = render(<>
    <CallVolumeCard title={report.volume.title} buckets={report.volume.buckets} />
    <CallOutcomeCard report={report} />
    <CallsPerAgentCard report={report} />
    <CategoryBreakdownCard report={report} variant="wide" />
    <FcrTrendCard description={report.fcrTrend.description} points={report.fcrTrend.points} />
  </>, { container })

  const volume = screen.getByRole('region', { name: report.volume.title })
  expect(within(volume).getByText(/3 panggilan, 2 Selesai langsung, 1 Butuh tiket/)).toBeInTheDocument()
  expect(volume.querySelector('.recharts-bar')).not.toBeNull()
  const outcome = screen.getByRole('region', { name: 'Hasil panggilan' })
  expect(within(outcome).getByText('2 panggilan · 67%')).toBeVisible()
  expect(within(outcome).getByText('1 panggilan · 33%')).toBeVisible()
  expect(outcome.querySelector('.recharts-pie-sector')).not.toBeNull()
  const team = screen.getByRole('region', { name: 'Panggilan per agent' })
  expect(within(team).getByText('2 · 50%')).toBeVisible()
  expect(within(team).getByText('1 · 100%')).toBeVisible()
  expect(team.querySelector('.recharts-bar')).not.toBeNull()
  expect(screen.getByRole('region', { name: 'Panggilan per kategori' }).querySelector('.recharts-bar')).not.toBeNull()
  expect(screen.getByRole('region', { name: 'Tren selesai langsung' }).querySelector('.recharts-area')).not.toBeNull()
})
