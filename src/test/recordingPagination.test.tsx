import { MemoryRouter, useLocation } from 'react-router'
import { fireEvent, render, screen, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import type { ApiRecording } from '../api/types'
import { QaRecordingPage } from '../pages/supervisor/QaRecordingPage'

function LocationProbe() {
  return <output data-testid="recording-search">{useLocation().search}</output>
}

const time = '2026-12-19T08:00:00.000Z'
const recordings: ApiRecording[] = Array.from({ length: 23 }, (_, index) => ({
  callUuid: `CALL-${index + 1}`,
  agentId: index + 1,
  agentName: `Agent ${index + 1}`,
  callReason: 'GENERAL',
  verificationStatus: index === 2 ? 'UNVERIFIED' : 'VERIFIED',
  consentTextVersion: '1',
  mimeType: 'audio/ogg',
  sizeBytes: 1000,
  durationSec: 60,
  startedAt: time,
  stoppedAt: time,
  retainUntil: time,
  purgedAt: null,
}))

let playMock: MockInstance<HTMLMediaElement['play']>
let fetchMock: MockInstance<typeof fetch>
let releasePageTwo: () => void
let releaseAudio: () => void
let pageTwoReady: Promise<void>
let audioReady: Promise<void>

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount' | 'container'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  vi.stubGlobal('ResizeObserver', class {
    observe = vi.fn()
    disconnect = vi.fn()
  })
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = vi.fn(() => 'blob:recording')
    static revokeObjectURL = vi.fn()
  })
  playMock = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    fireEvent.play(this)
    return Promise.resolve()
  })
  fetchMock = vi.spyOn(globalThis, 'fetch')
  pageTwoReady = new Promise<void>((resolve) => { releasePageTwo = resolve })
  audioReady = new Promise<void>((resolve) => { releaseAudio = resolve })
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  releasePageTwo()
  releaseAudio()
  fetchMock.mockRestore()
  playMock.mockRestore()
  vi.unstubAllGlobals()
})

it('loads recordings, shows and seeks only recorded events, highlights playback, and resets when the selection changes', async () => {
  const requests: URL[] = []
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString()
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/recordings') {
      requests.push(url)
      const page = Number(url.searchParams.get('page'))
      const pageSize = Number(url.searchParams.get('pageSize'))
      if (page === 2) await pageTwoReady
      const filtered = url.searchParams.get('from') === today ? [] : recordings
      const items = filtered.slice((page - 1) * pageSize, page * pageSize)
      return Response.json({ success: true, data: { page, pageSize, total: filtered.length, items } })
    }
    const recording = recordings.find((item) => url.pathname === `/api/calls/${item.callUuid}/recording`)
    if (recording) {
      return Response.json({ success: true, data: { recording, consent: { textVersion: '1', textHash: 'test', decidedAt: time }, timeline: [] } })
    }
    if (url.pathname === '/api/calls/CALL-1/events') {
      return Response.json({ success: true, data: [
        { type: 'ENDED', actorType: 'CALLER', detail: 'Panggilan selesai', occurredAt: '2026-12-19T08:01:01.000Z' },
        { type: 'RECORDING_STOPPED', actorType: 'SYSTEM', detail: null, occurredAt: '2026-12-19T08:01:00.200Z' },
        { type: 'RECORDING_CONSENT_GIVEN', actorType: 'CALLER', detail: 'textVersion=v1.0', occurredAt: time },
        { type: 'RECORDING_STARTED', actorType: 'SYSTEM', detail: null, occurredAt: time },
        { type: 'VERIFIED', actorType: 'AGENT', detail: 'Identitas terverifikasi', occurredAt: '2026-12-19T07:59:55.000Z' },
        { type: 'MEDIA_DISCONNECTED', actorType: 'AGENT', detail: null, occurredAt: '2026-12-19T08:00:25.000Z' },
        { type: 'TICKET_CREATED', actorType: 'AGENT', detail: null, occurredAt: '2026-12-19T08:01:30.000Z' },
        { type: 'ANSWERED', actorType: 'AGENT', detail: null, occurredAt: '2026-12-19T07:59:13.000Z' },
        { type: 'RINGING', actorType: 'SYSTEM', detail: 'agentId=1', occurredAt: '2026-12-19T07:59:12.000Z' },
        { type: 'RING_TIMEOUT', actorType: 'SYSTEM', detail: null, occurredAt: '2026-12-19T07:59:10.000Z' },
      ] })
    }
    if (url.pathname === '/api/calls/CALL-1/recording-url') {
      return Response.json({ success: true, data: { url: '/test-audio', expiresAt: time } })
    }
    if (url.pathname === '/test-audio') {
      await audioReady
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/ogg' } })
    }
    if (url.pathname === '/api/calls/CALL-2/events') {
      return Response.json({ success: true, data: [
        { type: 'VERIFIED', actorType: 'AGENT', detail: 'Data cocok', occurredAt: time },
        { type: 'RING_TIMEOUT', actorType: 'SYSTEM', detail: null, occurredAt: '2026-12-19T07:59:50.000Z' },
        { type: 'TICKET_CREATED', actorType: 'AGENT', detail: null, occurredAt: '2026-12-19T08:01:30.000Z' },
      ] })
    }
    if (url.pathname === '/api/calls/CALL-3/events') {
      return Response.json({ success: true, data: [
        { type: 'RECORDING_STARTED', actorType: 'SYSTEM', detail: null, occurredAt: time },
      ] })
    }
    if (url.pathname === '/api/calls/CALL-11/events') {
      return Response.json({ success: true, data: [] })
    }
    return Response.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  })

  const user = userEvent.setup()
  view = render(<MemoryRouter><QaRecordingPage notify={vi.fn()} /><LocationProbe /></MemoryRouter>, { container: testContainer })
  const { container } = view
  await screen.findByText('Menampilkan 1–10 dari 23 rekaman')
  const list = screen.getByRole('region', { name: 'Daftar rekaman' })
  expect(within(list).getAllByRole('listitem')).toHaveLength(10)
  expect(within(list).getByText('CALL-1', { exact: true })).toBeVisible()
  expect(within(list).getByText('CALL-10', { exact: true })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled()
  const timeline = screen.getByRole('region', { name: 'Event timeline' })
  await within(timeline).findByText('Rekaman dimulai')
  expect(timeline).toHaveClass('bg-white')
  const eventRows = within(timeline).getAllByRole('listitem')
  expect(eventRows).toHaveLength(4)
  expect(eventRows[0]).toHaveTextContent('Verifikasi berhasil')
  expect(eventRows[0]).toHaveTextContent('Sebelum rekaman')
  expect(eventRows[0]).toHaveTextContent('-00:05')
  expect(eventRows[1]).toHaveTextContent('Rekaman dimulai')
  expect(eventRows[1]).toHaveTextContent('00:00')
  expect(eventRows[2]).toHaveTextContent('Audio terputus')
  expect(eventRows[2]).toHaveTextContent('00:25')
  expect(eventRows[3]).toHaveTextContent('Rekaman dihentikan')
  expect(eventRows[3]).toHaveTextContent('01:00')
  expect(within(timeline).queryByText('Waktu menjawab habis')).not.toBeInTheDocument()
  expect(within(timeline).queryByText('Panggilan berdering')).not.toBeInTheDocument()
  expect(within(timeline).queryByText('Nasabah setuju direkam')).not.toBeInTheDocument()
  expect(within(timeline).queryByText('Tiket dibuat')).not.toBeInTheDocument()
  expect(within(timeline).getByText('Rekaman dimulai')).toHaveClass('bg-[#fde8e8]', 'text-[#b42318]')
  expect(within(timeline).getByText('Audio terputus')).toHaveClass('bg-[#ffe9da]', 'text-[#b8541a]')

  const startRow = within(timeline).getByText('Rekaman dimulai').closest('li')!
  const verificationRow = within(timeline).getByText('Verifikasi berhasil').closest('li')!
  expect(startRow).toHaveTextContent('Awal rekaman')
  expect(startRow).not.toHaveAttribute('aria-current')
  const disconnectedRow = within(timeline).getByText('Audio terputus', { exact: true }).closest('li')!
  const stopRow = within(timeline).getByText('Rekaman dihentikan').closest('li')!
  const audio = container.querySelector('audio')!

  await user.click(within(disconnectedRow).getByRole('button'))
  expect(screen.getByText('00:25 / 01:00')).toBeVisible()
  expect(disconnectedRow).toHaveAttribute('aria-current', 'step')
  expect(playMock).not.toHaveBeenCalled()
  await user.click(within(verificationRow).getByRole('button'))
  expect(screen.getByText('00:00 / 01:00')).toBeVisible()
  expect(startRow).toHaveAttribute('aria-current', 'step')
  expect(verificationRow).not.toHaveAttribute('aria-current')

  await user.click(screen.getByRole('button', { name: 'Putar' }))
  expect(screen.getByText('Memuat audio rekaman…')).toBeVisible()
  await user.click(within(disconnectedRow).getByRole('button'))
  releaseAudio()
  await screen.findByRole('button', { name: 'Jeda' })
  expect(audio.currentTime).toBe(25)
  expect(disconnectedRow).toHaveAttribute('aria-current', 'step')

  await user.click(within(startRow).getByRole('button'))
  expect(audio.currentTime).toBe(0)
  expect(startRow).toHaveAttribute('aria-current', 'step')
  expect(within(startRow).getByText('00:00')).toHaveClass('font-bold')
  expect(within(timeline).getByText('Posisi audio 00:00')).toBeVisible()
  await user.click(within(disconnectedRow).getByRole('button'))
  expect(audio.currentTime).toBe(25)
  expect(screen.getByText('00:25 / 01:00')).toBeVisible()
  await user.click(within(stopRow).getByRole('button'))
  expect(audio.currentTime).toBe(60)
  expect(screen.getByText('01:00 / 01:00')).toBeVisible()
  fireEvent.timeUpdate(audio, { target: { currentTime: 30 } })
  expect(disconnectedRow).toHaveAttribute('aria-current', 'step')
  expect(startRow).not.toHaveAttribute('aria-current')
  fireEvent.timeUpdate(audio, { target: { currentTime: 0 } })
  expect(startRow).toHaveAttribute('aria-current', 'step')

  await user.click(within(list).getByText('Agent 2', { exact: true }))
  await within(timeline).findByText('Verifikasi berhasil')
  expect(within(timeline).getAllByRole('listitem')).toHaveLength(1)
  expect(within(timeline).getByText('Agent CS')).toBeVisible()
  expect(within(timeline).getByText('Data cocok')).toBeVisible()
  expect(within(timeline).queryByText('Panggilan dijawab')).not.toBeInTheDocument()
  expect(timeline.querySelector('[aria-current]')).toBeNull()

  await user.click(within(list).getByText('Agent 3', { exact: true }))
  await within(timeline).findByText('Rekaman dimulai')
  expect(within(timeline).queryByText('Verifikasi berhasil')).not.toBeInTheDocument()
  expect(within(timeline).queryByText('Terverifikasi', { exact: true })).not.toBeInTheDocument()
  const pinnedAudio = container.querySelector('audio')
  const detailRequests = fetchMock.mock.calls.filter(([input]) => String(input).includes('/api/calls/CALL-3')).length

  await user.click(screen.getByRole('button', { name: 'Berikutnya' }))
  expect(screen.getByText('Memuat daftar rekaman…')).toBeVisible()
  expect(screen.getByTestId('recording-search')).toHaveTextContent('?page=2')
  // Paging does not blank the screen: the same list, player and timeline stay mounted while
  // the next page loads, and only the list shows that it is loading.
  expect(screen.getByRole('region', { name: 'Daftar rekaman' })).toBe(list)
  expect(screen.getByRole('region', { name: 'Event timeline' })).toBe(timeline)
  expect(within(list).getByText('Agent 3', { exact: true }).closest('button')).toHaveAttribute('aria-pressed', 'true')
  expect(within(list).getByRole('list')).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  releasePageTwo()
  releaseAudio()
  await screen.findByText('Menampilkan 11–20 dari 23 rekaman')
  // Only the list changed: the player and timeline still show the recording picked on page 1.
  expect(screen.getByRole('region', { name: 'Event timeline' })).toBe(timeline)
  expect(within(timeline).getByText('Rekaman dimulai')).toBeVisible()
  expect(container.querySelector('audio')).toBe(pinnedAudio)
  expect(fetchMock.mock.calls.filter(([input]) => String(input).includes('/api/calls/CALL-3'))).toHaveLength(detailRequests)
  expect(within(list).queryByRole('button', { pressed: true })).toBeNull()
  expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeEnabled()
  await user.click(screen.getByRole('button', { name: /Agent 11/ }))
  expect(screen.getByRole('button', { name: /Agent 11/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await screen.findByText('Belum ada event untuk rekaman ini.')).toBeVisible()
  expect(within(screen.getByRole('region', { name: 'Event timeline' })).getByText('Terverifikasi', { exact: true })).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Berikutnya' }))
  await screen.findByText('Menampilkan 21–23 dari 23 rekaman')
  expect(within(screen.getByRole('region', { name: 'Daftar rekaman' })).getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  // Agent 11 stays in the player until a recording on this page is picked.
  expect(await screen.findByText('Belum ada event untuk rekaman ini.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: /Agent 21/ }))
  expect(await screen.findByText(/Gagal memuat event timeline/)).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Sebelumnya' }))
  await screen.findByText('Menampilkan 11–20 dari 23 rekaman')
  await user.click(screen.getByRole('radio', { name: 'Hari ini' }))
  await screen.findByText('0 rekaman')
  expect(screen.getByTestId('recording-search')).toHaveTextContent('?range=1')
  expect(await screen.findByText(/Gagal memuat event timeline/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  expect(requests.map((url) => url.searchParams.get('page'))).toEqual(['1', '2', '3', '2', '1'])
  expect(requests.every((url) => url.searchParams.get('pageSize') === '10')).toBe(true)
  expect(requests[0].searchParams.get('from')).not.toBe(today)
  expect(requests.at(-1)?.searchParams.get('from')).toBe(today)
})


it('does not fall back to another recording when a direct history link has expired', async () => {
  const expired = { ...recordings[1], retainUntil: '2000-01-01T00:00:00.000Z' }
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/recordings') return Response.json({ success: true, data: { items: [recordings[0]], total: 1, page: 1, pageSize: 10 } })
    if (url.pathname === '/api/calls/CALL-2/recording') return Response.json({ success: true, data: { recording: expired, consent: { textVersion: '1', textHash: 'test', decidedAt: time }, timeline: [] } })
    return Response.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  })
  view = render(<MemoryRouter initialEntries={['/supervisor/qa-rekaman?callUuid=CALL-2']}><QaRecordingPage notify={vi.fn()} /></MemoryRouter>, { container: testContainer })
  expect(await screen.findByText('Rekaman panggilan ini sudah tidak tersedia.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Putar' })).not.toBeInTheDocument()
  expect(fetchMock.mock.calls.every(([input]) => !String(input).includes('/CALL-1/recording'))).toBe(true)
  expect(screen.getByRole('button', { name: 'Kembali ke daftar rekaman' })).toBeEnabled()
})
