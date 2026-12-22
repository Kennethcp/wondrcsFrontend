import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Session } from '../utilities/api/staffApi'

const key = 'callcs.workspace-session'
const minutes = (n: number) => new Date(Date.now() + n * 60_000).toISOString()

function session(token: string, refreshToken: string, expiresInMinutes = 15): Session {
  return {
    token,
    expiresAt: minutes(expiresInMinutes),
    refreshToken,
    refreshExpiresAt: minutes(7 * 24 * 60),
    staff: { id: 7, fullName: 'Agent Uji', role: 'AGENT', agent: null },
  }
}

const ok = (data: unknown) => Response.json({ success: true, data })
const unauthorized = () => Response.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, { status: 401 })

let activeStore: typeof import('../utilities/auth/workspaceSession') | undefined
const spyStorageListeners = () => vi.spyOn(window, 'addEventListener')
let storageSpy: ReturnType<typeof spyStorageListeners>

async function load() {
  activeStore = await import('../utilities/auth/workspaceSession')
  return {
    http: await import('../api/http'),
    store: activeStore,
    staffApi: await import('../utilities/api/staffApi'),
  }
}

beforeEach(() => {
  vi.resetModules()
  activeStore = undefined
  storageSpy = spyStorageListeners()
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  activeStore?.saveWorkspaceSession(null)
  for (const [type, listener] of storageSpy.mock.calls) {
    if (type === 'storage') window.removeEventListener(type, listener)
  }
  storageSpy.mockRestore()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

it('memulihkan sesi dari localStorage selama refresh token masih berlaku', async () => {
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-1', -1)))
  vi.stubGlobal('fetch', vi.fn(async () => ok(session('baru', 'rt-2'))))
  const { store, http } = await load()

  expect(store.restoreWorkspaceSession()?.staff.fullName).toBe('Agent Uji')
  // The expired access token is renewed straight away.
  await vi.waitFor(() => expect(http.currentAuthToken()).toBe('baru'))
  expect(JSON.parse(localStorage.getItem(key)!).refreshToken).toBe('rt-2')
  store.saveWorkspaceSession(null)
})

it('memperbarui token lalu mengulang permintaan yang mendapat 401', async () => {
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-1')))
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    if (String(url).endsWith('/api/auth/staff/refresh')) {
      expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: 'rt-1' })
      return ok(session('baru', 'rt-2'))
    }
    const auth = new Headers(init?.headers).get('authorization')
    return auth === 'Bearer baru' ? ok({ items: [] }) : unauthorized()
  })
  vi.stubGlobal('fetch', fetchMock)
  const { store, staffApi } = await load()
  const restored = store.restoreWorkspaceSession()!
  const { useAuthStore } = await import('../stores/authStore')
  const initialWorkspace = useAuthStore.getState().workspaceSession

  await expect(staffApi.request('/api/calls', restored.token)).resolves.toEqual({ items: [] })
  expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/refresh'))).toHaveLength(1)
  expect(useAuthStore.getState().session?.token).toBe('baru')
  expect(useAuthStore.getState().workspaceSession).toBe(initialWorkspace)
  store.saveWorkspaceSession(null)
})

it('mengakhiri sesi ketika refresh token ditolak backend', async () => {
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-dicabut')))
  vi.stubGlobal('fetch', vi.fn(async () => unauthorized()))
  const { store, http } = await load()
  store.restoreWorkspaceSession()
  const changes: (Session | null)[] = []
  store.onWorkspaceSessionChange((next) => changes.push(next))

  await expect(store.refreshWorkspaceSession()).resolves.toBeNull()
  expect(changes).toEqual([null])
  expect(http.currentAuthToken()).toBeNull()
  expect(localStorage.getItem(key)).toBeNull()
})

it('memakai token yang sudah diperbarui tab lain tanpa memanggil backend', async () => {
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-1')))
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const { store, http } = await load()
  store.restoreWorkspaceSession()

  // Another tab rotated the refresh token in the meantime.
  localStorage.setItem(key, JSON.stringify(session('dari-tab-lain', 'rt-2')))
  await expect(store.refreshWorkspaceSession()).resolves.toBe('dari-tab-lain')
  expect(fetchMock).not.toHaveBeenCalled()
  expect(http.currentAuthToken()).toBe('dari-tab-lain')
  store.saveWorkspaceSession(null)
})

it('mencabut refresh token saat keluar', async () => {
  localStorage.setItem(key, JSON.stringify(session('lama', 'rt-1')))
  const fetchMock = vi.fn(async () => ok({ revoked: true }))
  vi.stubGlobal('fetch', fetchMock)
  const { store, http } = await load()
  store.restoreWorkspaceSession()

  store.signOutWorkspace()
  expect(localStorage.getItem(key)).toBeNull()
  expect(http.currentAuthToken()).toBeNull()
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toMatch(/\/api\/auth\/staff\/logout$/)
  expect(JSON.parse(String(init.body))).toEqual({ refreshToken: 'rt-1' })
})
