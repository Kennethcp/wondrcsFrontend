import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { getCall, getCallEvents, getPlaybackUrl, getRecording, getTicket, updateStaff } from '../api/endpoints'
import { api, setAuthToken, setTokenRefresher, setUnauthorizedHandler } from '../api/http'
import { apiFetch } from '../utilities/api/apiFetch'
import { request } from '../utilities/api/staffApi'

let fetchMock: MockInstance<typeof fetch>

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    new Response(JSON.stringify({ success: true, data: {} })),
  )
})

afterEach(() => {
  setTokenRefresher(null)
  setUnauthorizedHandler(null)
  setAuthToken(null)
  fetchMock.mockRestore()
})

it('fills and encodes the URL parameters for the six API endpoints', async () => {
  const signal = new AbortController().signal
  await getCall('CALL/1', signal)
  await getCallEvents('CALL/1', signal)
  await getTicket('TKT #1', signal)
  await getRecording('CALL/1', signal)
  await getPlaybackUrl('CALL/1')
  await updateStaff(7, { fullName: 'Rina' })

  expect(fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
    '/api/calls/CALL%2F1',
    '/api/calls/CALL%2F1/events',
    '/api/tickets/TKT%20%231',
    '/api/calls/CALL%2F1/recording',
    '/api/calls/CALL%2F1/recording-url',
    '/api/staff/7',
  ])
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET', signal })
  expect(fetchMock.mock.calls[5][1]).toMatchObject({ method: 'PATCH', body: '{"fullName":"Rina"}' })
})

it('keeps query parameters separate and rejects invalid URL parameters before fetching', async () => {
  await api('/api/calls/:uuid', { params: { uuid: 'CALL-1' }, query: { page: 2 } })
  expect(new URL(String(fetchMock.mock.calls[0][0])).search).toBe('?page=2')

  await expect(api('/api/calls/:uuid')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getCall(' ')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getCall('..')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getCallEvents('')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getTicket(' ')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getRecording('..')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(getPlaybackUrl('.')).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  await expect(updateStaff(-1, {})).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('validates and encodes ticket paths for Agent Console requests', async () => {
  const route = '/api/tickets/:ticketNo/notes'
  const body = { message: 'Catatan', isPublic: false }
  await request(route, 'staff-token', 'POST', body, undefined, { params: { ticketNo: 'TKT #1' } })
  expect(new URL(String(fetchMock.mock.calls[0][0])).pathname).toBe('/api/tickets/TKT%20%231/notes')
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify(body) })
  await expect(request(route, 'staff-token', 'POST', body, undefined, { params: { ticketNo: '..' } }))
    .rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('keeps the validated path parameter when retrying after refreshing the token', async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ success: true, data: [] }))
  setAuthToken('expired')
  const refresh = vi.fn(async () => {
    setAuthToken('fresh')
    return 'fresh'
  })
  setTokenRefresher(refresh)

  await expect(getCallEvents('CALL/1')).resolves.toEqual([])
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
    '/api/calls/CALL%2F1/events', '/api/calls/CALL%2F1/events',
  ])
  expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('authorization')).toBe('Bearer expired')
  expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('authorization')).toBe('Bearer fresh')
})


it('keeps unauthenticated login and refresh requests separate from an existing access token', async () => {
  setAuthToken('existing-token')
  const refresh = vi.fn(async () => 'fresh-token')
  const unauthorized = vi.fn()
  setTokenRefresher(refresh)
  setUnauthorizedHandler(unauthorized)
  fetchMock.mockResolvedValueOnce(Response.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }))

  await expect(apiFetch('/api/auth/staff/login', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 401 })
  expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('authorization')).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(refresh).not.toHaveBeenCalled()
  expect(unauthorized).not.toHaveBeenCalled()
})
