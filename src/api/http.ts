// HTTP client for the wondr Care backend: the `{ success, data }` envelope,
// the Staff JWT, and the backend's error codes turned into messages for staff.

/** Empty in development: Vite proxies /api to the backend (vite.config.ts). */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

let authToken: string | null = null
let onUnauthorized: (() => void) | null = null

/** Origin of the backend: VITE_API_BASE_URL, or this page's origin (the dev/preview proxy). */
export function apiOrigin() {
  return BASE_URL || window.location.origin
}

/** The signed-in staff JWT (for Socket.IO and the SSE stream, which do not go through api()). */
export function getAuthToken() {
  return authToken
}

/** Reports a 401 seen outside api() (Socket.IO handshake, SSE stream). */
export function reportUnauthorized() {
  if (authToken) onUnauthorized?.()
}

export function setAuthToken(token: string | null) {
  authToken = token
}

/** Called when a signed-in request gets 401 (token expired or revoked). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

type Query = Record<string, string | number | boolean | readonly string[] | null | undefined>

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

function urlFor(path: string, query?: Query) {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => url.searchParams.append(key, v))
    else url.searchParams.set(key, String(value))
  }
  return url
}

/** Calls the backend and returns `data` from the success envelope; throws ApiError otherwise. */
export async function api<T>(path: string, { method = 'GET', query, body, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authToken) headers.Authorization = `Bearer ${authToken}`

  let response: Response
  try {
    response = await fetch(urlFor(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'NETWORK_ERROR', 'Server tidak bisa dihubungi')
  }

  const json = await response.json().catch(() => null)
  if (response.ok && json?.success) return json.data as T

  const error = json?.error
  if (response.status === 401 && authToken) onUnauthorized?.()
  throw new ApiError(response.status, error?.code ?? `HTTP_${response.status}`, error?.message ?? response.statusText, error?.details)
}

const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Server tidak bisa dihubungi. Periksa koneksi atau coba lagi.',
  BAD_REQUEST: 'Permintaan tidak valid.',
  VALIDATION_ERROR: 'Isian belum lengkap atau tidak valid.',
  CONFLICT: 'Data sudah berubah. Muat ulang lalu coba lagi.',
  INVALID_STAFF_INPUT: 'Data staf tidak valid.',
  UNAUTHORIZED: 'Sesi berakhir. Silakan masuk kembali.',
  FORBIDDEN: 'Akun Anda tidak punya akses untuk tindakan ini.',
  NOT_FOUND: 'Data tidak ditemukan.',
  TOO_MANY_REQUESTS: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  INVALID_TICKET_TRANSITION: 'Status tiket tidak bisa diubah ke status itu.',
  TICKET_CLOSED: 'Tiket sudah ditutup dan tidak bisa diubah.',
  INVALID_TICKET_INPUT: 'Isian tiket belum lengkap atau tidak valid.',
  INVALID_STAFF_STATE: 'Status agent tidak bisa diubah sekarang.',
  NOT_AN_AGENT: 'Staf ini bukan agent.',
  SERVICE_UNAVAILABLE: 'Layanan sedang tidak tersedia. Coba lagi sebentar lagi.',
  UPSTREAM_ERROR: 'Core Banking tidak merespons. Coba lagi.',
}

/** A message safe to show staff (never the backend's server_message). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? (error.status >= 500 ? 'Terjadi kesalahan di server.' : error.message)
  return 'Terjadi kesalahan. Coba lagi.'
}
