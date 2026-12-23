import { render, screen, within } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { CallOutcomeCard, CallVolumeCard, CallsPerAgentCard, CategoryBreakdownCard, FcrTrendCard } from '../components/organisms/performance'
import { buildTeamReport } from '../utilities/performance/agentPerformance'
import { TEAM_REPORT } from './performanceFixture'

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
  const report = buildTeamReport(TEAM_REPORT)
  view = render(<>
    <CallVolumeCard title={report.volume.title} buckets={report.volume.buckets} />
    <CallOutcomeCard report={report} />
    <CallsPerAgentCard report={report} />
    <CategoryBreakdownCard report={report} variant="wide" />
    <FcrTrendCard description={report.fcrTrend.description} points={report.fcrTrend.points} />
  </>, { container })

  const volume = screen.getByRole('region', { name: report.volume.title })
  expect(within(volume).getByText(/2 panggilan, 1 Selesai langsung, 1 Butuh tiket/)).toBeInTheDocument()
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
