import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Session } from '../lib/staffApi'

const key = 'callcs.workspace-session'
const minutes = (n: number) => new Date(Date.now() + n * 60_000).toISOString()

function session(token: string, refreshToken: string, expiresInMinutes = 15, staffId = 7): Session {
  return {
    token,
    expiresAt: minutes(expiresInMinutes),
    refreshToken,
    refreshExpiresAt: minutes(7 * 24 * 60),
    staff: { id: staffId, fullName: 'Agent Uji', role: 'AGENT', agent: null },
  }
}

/** What persist writes: the session wrapped in { state, version }. */
const persisted = (value: Session) => JSON.stringify({ state: { session: value }, version: 1 })
const stored = () => JSON.parse(localStorage.getItem(key) ?? 'null') as { state: { session: Session }; version: number } | null

const ok = (data: unknown) => Response.json({ success: true, data })
const unauthorized = () => Response.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, { status: 401 })

let activeStore: typeof import('../stores/authStore') | undefined
let stopSession: (() => void) | undefined

// Each test gets a fresh store, hydrated from what the test put in localStorage.
async function load() {
  activeStore = await import('../stores/authStore')
  return {
    http: await import('../api/http'),
    auth: activeStore,
    staffApi: await import('../lib/staffApi'),
  }
}

beforeEach(() => {
  vi.resetModules()
  activeStore = undefined
  stopSession = undefined
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  stopSession?.()
  activeStore?.setSession(null)
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

it('memulihkan sesi format lama dari localStorage lalu langsung memperbarui token yang kedaluwarsa', async () => {
  // Before Zustand the session itself was stored, without the persist wrapper.
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-1', -1)))
  vi.stubGlobal('fetch', vi.fn(async () => ok(session('baru', 'rt-2'))))
  const { auth, http } = await load()

  expect(auth.useAuthStore.getState().staff?.fullName).toBe('Agent Uji')
  stopSession = auth.startAuthSession()
  await vi.waitFor(() => expect(http.currentAuthToken()).toBe('baru'))
  expect(stored()).toMatchObject({ version: 1, state: { session: { refreshToken: 'rt-2' } } })
})

it('membuang sesi tersimpan yang refresh token-nya sudah habis', async () => {
  localStorage.setItem(key, persisted({ ...session('lama', 'rt-1', -10), refreshExpiresAt: minutes(-1) }))
  const { auth, http } = await load()

  expect(auth.useAuthStore.getState().session).toBeNull()
  expect(http.currentAuthToken()).toBeNull()
})

it('memperbarui token lalu mengulang permintaan yang mendapat 401', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-1')))
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    if (String(url).endsWith('/api/auth/staff/refresh')) {
      expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: 'rt-1' })
      return ok(session('baru', 'rt-2'))
    }
    const auth = new Headers(init?.headers).get('authorization')
    return auth === 'Bearer baru' ? ok({ items: [] }) : unauthorized()
  })
  vi.stubGlobal('fetch', fetchMock)
  const { auth, staffApi } = await load()
  const restored = auth.useAuthStore.getState().session!

  await expect(staffApi.request('/api/calls', restored.token)).resolves.toEqual({ items: [] })
  expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/refresh'))).toHaveLength(1)
})

it('tidak mengganti objek staff ketika hanya token yang diperbarui', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-1')))
  vi.stubGlobal('fetch', vi.fn(async () => ok(session('baru', 'rt-2'))))
  const { auth } = await load()
  const staffBefore = auth.useAuthStore.getState().staff

  await expect(auth.refreshSession()).resolves.toBe('baru')
  // Components select `staff`: a refresh must not re-render them (or restart an active call).
  expect(auth.useAuthStore.getState().staff).toBe(staffBefore)
  expect(auth.useAuthStore.getState().session?.token).toBe('baru')
})

it('mengakhiri sesi ketika refresh token ditolak backend', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-dicabut')))
  vi.stubGlobal('fetch', vi.fn(async () => unauthorized()))
  const { auth, http } = await load()

  await expect(auth.refreshSession()).resolves.toBeNull()
  expect(auth.useAuthStore.getState().staff).toBeNull()
  expect(http.currentAuthToken()).toBeNull()
  expect(localStorage.getItem(key)).toBeNull()
})

it('memakai token yang sudah diperbarui tab lain tanpa memanggil backend', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-1')))
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const { auth, http } = await load()

  // Another tab rotated the refresh token in the meantime.
  localStorage.setItem(key, persisted(session('dari-tab-lain', 'rt-2')))
  await expect(auth.refreshSession()).resolves.toBe('dari-tab-lain')
  expect(fetchMock).not.toHaveBeenCalled()
  expect(http.currentAuthToken()).toBe('dari-tab-lain')
})

it('ikut keluar ketika tab lain keluar', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-1')))
  const { auth, http } = await load()
  stopSession = auth.startAuthSession()

  localStorage.removeItem(key)
  window.dispatchEvent(new StorageEvent('storage', { key }))
  await vi.waitFor(() => expect(auth.useAuthStore.getState().staff).toBeNull())
  expect(http.currentAuthToken()).toBeNull()
})

it('mencabut refresh token saat keluar', async () => {
  localStorage.setItem(key, persisted(session('lama', 'rt-1')))
  const fetchMock = vi.fn(async () => ok({ revoked: true }))
  vi.stubGlobal('fetch', fetchMock)
  const { auth, http } = await load()

  auth.useAuthStore.getState().signOut()
  expect(localStorage.getItem(key)).toBeNull()
  expect(http.currentAuthToken()).toBeNull()
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toMatch(/\/api\/auth\/staff\/logout$/)
  expect(JSON.parse(String(init.body))).toEqual({ refreshToken: 'rt-1' })
})

it('login menyimpan sesi dan menolak akun agent tanpa profil', async () => {
  const withoutProfile = session('t', 'rt')
  vi.stubGlobal('fetch', vi.fn(async () => ok(withoutProfile)))
  const { auth } = await load()

  await expect(auth.useAuthStore.getState().login({ identifier: 'a@dev.local', password: 'x' })).rejects.toThrow('belum punya profil agent')
  expect(auth.useAuthStore.getState().staff).toBeNull()

  const agent = { ...session('t', 'rt'), staff: { ...withoutProfile.staff, agent: { employeeCode: 'AGT-07', availability: 'AVAILABLE' as const, statusChangedAt: minutes(0) } } }
  vi.stubGlobal('fetch', vi.fn(async () => ok(agent)))
  await auth.useAuthStore.getState().login({ identifier: 'a@dev.local', password: 'x' })
  expect(auth.useAuthStore.getState().staff?.agent?.employeeCode).toBe('AGT-07')
  expect(stored()?.state.session.token).toBe('t')
})
