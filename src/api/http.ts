// HTTP client for the wondr Care backend: the `{ success, data }` envelope,
// the Staff JWT, and every error turned into a plain-language message for staff (errorMessage).

import { fetchJsonResponse } from '../utilities/api/jsonTransport'

/** Empty in development: Vite proxies /api to the backend (vite.config.ts). */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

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
let refresher: (() => Promise<string | null>) | null = null

export function setAuthToken(token: string | null) {
  authToken = token
}

/** The newest access token. It rotates every few minutes, so read it right before each request. */
export function currentAuthToken() {
  return authToken
}

/** Called when a signed-in request gets 401 and the session cannot be renewed. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export function notifyUnauthorized() {
  onUnauthorized?.()
}

/** Renews the access token (utilities/auth/workspaceSession.ts); resolves null when the session has ended. */
export function setTokenRefresher(fn: (() => Promise<string | null>) | null) {
  refresher = fn
}

/** Gets a new access token after a 401; null when there is no session left to renew. */
export function refreshAuthToken(): Promise<string | null> {
  return refresher ? refresher() : Promise.resolve(null)
}

type Query = Record<string, string | number | boolean | readonly string[] | null | undefined>
type PathParams = Record<string, string | number>

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  params?: PathParams
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

export function resolveApiPath(path: string, params?: PathParams) {
  return path.replace(/(^|\/):([A-Za-z_]\w*)(?=\/|$)/g, (_, prefix: string, name: string) => {
    const value = params?.[name]
    const valid = typeof value === 'string'
      ? value.trim().length > 0 && value !== '.' && value !== '..'
      : typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    if (!valid) throw new ApiError(400, 'VALIDATION_ERROR', `Parameter URL ${name} tidak valid.`)
    return `${prefix}${encodeURIComponent(String(value))}`
  })
}

function urlFor(path: string, params?: PathParams, query?: Query) {
  const resolvedPath = resolveApiPath(path, params)
  const url = new URL(`${BASE_URL}${resolvedPath}`, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => url.searchParams.append(key, v))
    else url.searchParams.set(key, String(value))
  }
  return url
}

/** Calls the backend and returns `data` from the success envelope; throws ApiError otherwise. */
export async function api<T>(path: string, req: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal } = req
  const url = urlFor(path, req.params, query)
  const signedIn = Boolean(authToken)
  const response = await fetchJsonResponse(url, {
    method, body, signal, token: authToken, headers: { Accept: 'application/json' },
    onFetchError(error) {
      if (signal?.aborted) throw error
      throw new ApiError(0, 'NETWORK_ERROR', 'Server tidak bisa dihubungi')
    },
  }, refreshAuthToken)

  const json = await response.json().catch(() => null)
  if (response.ok && json?.success) return json.data as T

  const error = json?.error
  if (response.status === 401 && signedIn) onUnauthorized?.()
  throw new ApiError(response.status, error?.code ?? `HTTP_${response.status}`, error?.message ?? response.statusText, error?.details)
}

/**
 * An error whose message was written for staff and is shown as is, e.g.
 * `throw new UserFacingError('Kartu ini tidak ditemukan.')`. Any other error is
 * translated by errorMessage, so technical text never reaches the screen.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserFacingError'
  }
}

// What happened, then what to do about it. Codes: backend error codes (docs/openapi.yaml)
// plus NETWORK_ERROR and TIMEOUT from the browser side.
const MESSAGES: Record<string, string> = {
  // Connection
  NETWORK_ERROR: 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.',
  TIMEOUT: 'Server terlalu lama merespons. Coba lagi sebentar lagi.',
  // General
  BAD_REQUEST: 'Permintaan tidak bisa diproses. Periksa kembali isian Anda.',
  VALIDATION_ERROR: 'Ada isian yang belum lengkap atau formatnya belum sesuai.',
  UNAUTHORIZED: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
  FORBIDDEN: 'Akun Anda tidak punya izin untuk melakukan ini.',
  NOT_FOUND: 'Data yang dicari tidak ditemukan. Mungkin sudah dihapus atau dipindahkan.',
  GONE: 'Data ini sudah tidak tersedia lagi.',
  CONFLICT: 'Data ini baru saja berubah. Muat ulang halaman, lalu coba lagi.',
  PAYLOAD_TOO_LARGE: 'Isian terlalu panjang. Persingkat, lalu coba lagi.',
  TOO_MANY_REQUESTS: 'Terlalu banyak percobaan dalam waktu singkat. Tunggu sebentar, lalu coba lagi.',
  INTERNAL_ERROR: 'Terjadi gangguan di server. Coba lagi beberapa saat lagi.',
  SERVICE_UNAVAILABLE: 'Layanan sedang tidak tersedia. Coba lagi beberapa saat lagi.',
  UPSTREAM_ERROR: 'Sistem Core Banking sedang tidak merespons. Coba lagi beberapa saat lagi.',
  // Calls
  INVALID_CALL_INPUT: 'Data panggilan tidak lengkap. Muat ulang halaman, lalu coba lagi.',
  INVALID_CALL_TRANSITION: 'Status panggilan sudah berubah, jadi tindakan ini tidak bisa dilakukan.',
  AGENT_NOT_ASSIGNED: 'Panggilan ini tidak lagi ditangani oleh Anda.',
  CALL_NOT_ONGOING: 'Panggilan sudah berakhir, jadi tindakan ini tidak bisa dilakukan lagi.',
  CALL_ALREADY_ON_HOLD: 'Panggilan ini sudah ditahan.',
  CALL_NOT_ON_HOLD: 'Panggilan ini sedang tidak ditahan.',
  CALL_ALREADY_ENDED: 'Panggilan ini sudah berakhir.',
  VERIFICATION_NOT_REQUIRED: 'Nasabah ini sudah terverifikasi, jadi tidak perlu diverifikasi lagi.',
  VERIFICATION_LIMIT_REACHED: 'Kesempatan verifikasi sudah habis setelah 3 kali percobaan.',
  CALLER_NOT_VERIFIED: 'Verifikasi identitas nasabah dulu sebelum melakukan tindakan ini.',
  TRANSACTION_CHECK_REQUIRED: 'Cocokkan transaksi terakhir nasabah dulu sebelum melakukan tindakan ini.',
  TRANSACTIONS_NOT_VIEWED: 'Daftar transaksi perlu dimuat lagi. Cocokkan nomor rekening atau kartu nasabah sekali lagi.',
  INVALID_CONSENT_INPUT: 'Jawaban persetujuan rekaman tidak dikenali.',
  CONSENT_ALREADY_RECORDED: 'Persetujuan rekaman sudah tercatat sebelumnya.',
  // Tickets
  INVALID_TICKET_INPUT: 'Isian tiket belum lengkap atau formatnya belum sesuai.',
  INVALID_TICKET_TRANSITION: 'Status tiket tidak bisa diubah ke status tersebut.',
  TICKET_CLOSED: 'Tiket ini sudah ditutup, jadi tidak bisa diubah lagi.',
  TICKET_NOT_WAITING_CUSTOMER: 'Tiket ini sedang tidak menunggu balasan nasabah.',
  TICKET_NUMBER_TAKEN: 'Nomor tiket bentrok dengan tiket lain. Coba simpan sekali lagi.',
  // Staff and customers
  INVALID_STAFF_INPUT: 'Data staf belum lengkap atau formatnya belum sesuai.',
  DUPLICATE_STAFF: 'Email ini sudah dipakai staf lain.',
  INVALID_STAFF_STATE: 'Status agent tidak bisa diubah saat ini, misalnya karena sedang dalam panggilan.',
  NOT_AN_AGENT: 'Staf ini bukan agent, jadi tidak punya status ketersediaan.',
  INVALID_CUSTOMER_INPUT: 'Data nasabah belum lengkap atau formatnya belum sesuai.',
  DUPLICATE_CUSTOMER: 'Data nasabah ini sudah terdaftar.',
  CUSTOMER_HAS_CALLS: 'Nasabah ini sudah punya riwayat panggilan, jadi datanya tidak bisa dihapus.',
}

/** The general code for an HTTP status, for codes the table above does not know. */
function codeForStatus(status: number | undefined) {
  if (status === undefined) return undefined
  if (status === 0) return 'NETWORK_ERROR'
  if (status === 400 || status === 422) return 'BAD_REQUEST'
  if (status === 401) return 'UNAUTHORIZED'
  if (status === 403) return 'FORBIDDEN'
  if (status === 404) return 'NOT_FOUND'
  if (status === 408 || status === 504) return 'TIMEOUT'
  if (status === 409) return 'CONFLICT'
  if (status === 410) return 'GONE'
  if (status === 413) return 'PAYLOAD_TOO_LARGE'
  if (status === 429) return 'TOO_MANY_REQUESTS'
  if (status === 502 || status === 503) return 'SERVICE_UNAVAILABLE'
  if (status >= 500) return 'INTERNAL_ERROR'
  return undefined
}

const MICROPHONE_MESSAGES: Record<string, string> = {
  NotAllowedError: 'Akses mikrofon ditolak. Izinkan mikrofon di pengaturan situs browser, lalu sambung ulang audio.',
  NotFoundError: 'Mikrofon tidak terdeteksi. Pasang headset, lalu sambung ulang audio.',
  NotReadableError: 'Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu sambung ulang audio.',
}

/**
 * A message safe to show staff for any error: never the backend's own text, a code or an
 * HTTP status. Works for ApiError, the console's request() and Socket.IO acks (both carry
 * `code`/`status`), network failures, timeouts and microphone errors. `overrides` replaces
 * the message for a code where the context changes its meaning (e.g. 401 on sign-in).
 */
export function errorMessage(error: unknown, overrides: Record<string, string> = {}): string {
  if (error instanceof UserFacingError) return error.message
  if (error instanceof DOMException && MICROPHONE_MESSAGES[error.name]) return MICROPHONE_MESSAGES[error.name]
  // fetch() rejects with a TypeError when the server cannot be reached
  // ("Failed to fetch" in Chrome/Edge, "NetworkError…" in Firefox, "Load failed" in Safari).
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) {
    return overrides.NETWORK_ERROR ?? MESSAGES.NETWORK_ERROR
  }
  if (error instanceof Error && /timed? ?out/i.test(error.message)) return overrides.TIMEOUT ?? MESSAGES.TIMEOUT

  const { code, status } = (error ?? {}) as { code?: unknown; status?: unknown }
  const byCode = typeof code === 'string' ? code : undefined
  const byStatus = codeForStatus(typeof status === 'number' ? status : undefined)
  for (const key of [byCode, byStatus]) {
    if (key && overrides[key]) return overrides[key]
    if (key && MESSAGES[key]) return MESSAGES[key]
  }
  return 'Terjadi kesalahan. Coba lagi, dan hubungi Admin jika masalah berlanjut.'
}

export function apiOrigin() {
  return BASE_URL || window.location.origin
}
