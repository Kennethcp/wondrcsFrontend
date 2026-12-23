import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react/pure'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { CallerLocationCard } from '../components/organisms/call'
import { CallHistoryDetail } from '../components/organisms/history'
import { useAgentConsole } from '../hooks/useAgentConsole'
import { useCallLocationsStore } from '../stores/callLocationsStore'
import type { Session } from '../utilities/api/staffApi'
import { VoiceEngine } from '../utilities/audio/backend'
import { saveWorkspaceSession } from '../utilities/auth/workspaceSession'
import { areaName, findArea, toCallLocation } from '../utilities/location'

const handlers = vi.hoisted(() => new Map<string, (payload?: unknown) => void>())
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (name: string, handler: (payload?: unknown) => void) => handlers.set(name, handler),
    once: (name: string, handler: () => void) => { if (name === 'connect') handler() },
    removeAllListeners: vi.fn(),
    disconnect: vi.fn(),
  }),
}))

const date = '2026-12-23T04:00:00.000Z'
const session: Session = {
  token: 'agent-test', expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}
const dto = {
  uuid: 'CALL-1', agentId: 1, status: 'ONGOING', durationSec: 60, callerType: 'GUEST', customerId: null, deviceId: 'test',
  guestName: 'Nasabah Uji', guestPhone: '081234567890', callReason: 'GENERAL', verificationStatus: 'UNVERIFIED',
  failedVerifications: 0, verifiedBy: null, verifiedAt: null, queuedAt: date, answeredAt: date, endedAt: null,
  endedBy: null, agentNotes: null, candidateType: null,
}
const payload = { latitude: -6.20231, longitude: 106.81862, accuracy: 12.5, capturedAt: date, sharedAt: date }
const jakarta = { village: 'Karet Tengsin', suburb: 'Tanah Abang', city: 'Jakarta Pusat', 'ISO3166-2-lvl4': 'ID-JK' }

let fetchMock: MockInstance<typeof fetch>
let events: unknown[]

beforeEach(() => {
  localStorage.clear()
  useCallLocationsStore.getState().clearLocations()
  handlers.clear()
  events = []
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    if (url.hostname === 'nominatim.openstreetmap.org') return Response.json({ address: jakarta })
    const data = url.pathname.endsWith('/answer') ? { ...dto, session: {} }
      : url.pathname.endsWith('/events') ? events
        : url.pathname === '/api/calls/CALL-1' ? { ...dto, status: 'ENDED', endedAt: date }
          : { items: [], total: 0 }
    return Response.json({ success: true, data })
  })
})

afterEach(() => {
  cleanup()
  saveWorkspaceSession(null)
  localStorage.clear()
})

const save = () => useCallLocationsStore.getState().saveLocation(1, 'CALL-1', toCallLocation(payload)!)
const detail = (agentId?: number) => render(
  <MemoryRouter><CallHistoryDetail callId="CALL-1" agentId={agentId} onClose={vi.fn()} /></MemoryRouter>,
)

it('menampilkan lokasi dari event caller_location pada panggilan aktif', async () => {
  vi.spyOn(VoiceEngine.prototype, 'startMedia').mockResolvedValue()
  const { result } = renderHook(() => useAgentConsole(session, false))
  render(<CallerLocationCard callUuid="CALL-1" />)
  expect(screen.getByText('Nasabah belum membagikan lokasi.')).toBeVisible()

  act(() => handlers.get('incoming_call')!({ call: { ...dto, status: 'RINGING', answeredAt: null }, customer: null, context: null, priority: false, ringExpiresAt: date }))
  await act(async () => { await result.current.actions.answer() })
  act(() => handlers.get('caller_location')!(payload))

  expect(await screen.findByText('Karet Tengsin, Tanah Abang, Jakarta Pusat, DKI Jakarta')).toBeVisible()
  expect(screen.getByText('-6.20231, 106.81862')).toBeVisible()
  expect(screen.getByText('± 13 m')).toBeVisible()
  await waitFor(() => expect(screen.getByRole('region', { name: 'Peta lokasi nasabah' })).toHaveClass('leaflet-container'))
  expect(document.querySelectorAll('path.leaflet-interactive')).toHaveLength(1)
})

it('menampilkan lokasi tersimpan pada detail riwayat Agent', async () => {
  save()
  detail(1)
  expect(await screen.findByRole('region', { name: 'Peta lokasi nasabah' })).toBeVisible()
  expect(screen.getByText('-6.20231, 106.81862')).toBeVisible()
})

it('menjelaskan lokasi yang dibagikan tetapi titiknya tidak tersedia', async () => {
  events = [{ type: 'LOCATION_SHARED', actorType: 'CALLER', detail: null, occurredAt: date }]
  detail(1)
  expect(await screen.findByText(/sudah tidak tersimpan di browser ini/)).toBeVisible()
  cleanup()
  save()
  detail()
  expect(await screen.findByText(/hanya dapat dilihat oleh Agent/)).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Peta lokasi nasabah' })).toBeNull()
})

it('mempertahankan lokasi saat token diperbarui dan menghapusnya saat logout atau ganti akun', () => {
  saveWorkspaceSession(session)
  save()
  saveWorkspaceSession({ ...session, token: 'token-baru' })
  expect(useCallLocationsStore.getState().locations).toHaveProperty('CALL-1')
  expect(localStorage.getItem('callcs.call-locations')).toContain('CALL-1')

  saveWorkspaceSession({ ...session, staff: { ...session.staff, id: 2 } })
  expect(localStorage.getItem('callcs.call-locations')).not.toContain('CALL-1')

  save()
  saveWorkspaceSession(null)
  expect(localStorage.getItem('callcs.call-locations')).not.toContain('CALL-1')
})

it('menolak koordinat yang tidak valid dan menerima akurasi kosong', () => {
  expect(toCallLocation(null)).toBeNull()
  expect(toCallLocation({ ...payload, latitude: 91 })).toBeNull()
  expect(toCallLocation({ ...payload, longitude: '106' })).toBeNull()
  expect(toCallLocation({ ...payload, accuracy: null })).toEqual({ latitude: -6.20231, longitude: 106.81862, accuracy: null, sharedAt: Date.parse(date) })
})

it('menyusun nama daerah dari format alamat yang berbeda', () => {
  expect(areaName({ suburb: 'Merdeka', district: 'Sumur Bandung', city: 'Kota Bandung', state: 'Jawa Barat' })).toBe('Merdeka, Sumur Bandung, Kota Bandung, Jawa Barat')
  expect(areaName({ village: 'Tridadi', town: 'Sleman', county: 'Sleman', state: 'Daerah Istimewa Yogyakarta' })).toBe('Tridadi, Sleman, Daerah Istimewa Yogyakarta')
  expect(areaName({})).toBeNull()
})

it('mengirim koordinat yang dibulatkan dan tidak mengulang pencarian yang sama', async () => {
  const point = { latitude: -7.25749, longitude: 112.75212 }
  await findArea(point)
  await findArea(point)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const url = new URL(String(fetchMock.mock.calls[0][0]))
  expect([url.searchParams.get('lat'), url.searchParams.get('lon')]).toEqual(['-7.257', '112.752'])
})
