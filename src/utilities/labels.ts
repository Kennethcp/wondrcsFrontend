import type { ApiStaffTicketEvent, ApiTicketEventType, ApiTicketPriority } from '../api/types'
import type { CallCategory, CallerMode, FloorStatus, RecoveryKind, TicketCategory, WatchAlertType } from '../types'

// Display names for the backend's enum codes (BLOCK_CARD, WRAP_UP, CALL_ANSWERED…).
// Keep the codes for logic and API calls; show these to people.

/** "SOME_CODE" → "Some code": the fallback for a code with no entry below. */
export function humanize(code: string) {
  const text = code.replace(/_/g, ' ').trim().toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const CALL_CATEGORY_LABEL: Record<CallCategory, string> = {
  BLOCK_CARD: 'Blokir kartu',
  FRAUD_REPORT: 'Laporan fraud',
  LOGIN_ISSUE: 'Masalah login',
  FAILED_TRANSACTION: 'Transaksi gagal',
  CARD_REPLACEMENT: 'Penggantian kartu',
  GENERAL: 'Umum',
}

export const TICKET_CATEGORY_LABEL: Record<TicketCategory, string> = {
  LOGIN_ISSUE: 'Masalah login',
  CARD_REPLACEMENT: 'Penggantian kartu',
  FRAUD_INVESTIGATION: 'Investigasi fraud',
  TRANSACTION_DISPUTE: 'Transaksi bermasalah',
  GENERAL: 'Umum',
}

const CATEGORY_LABEL: Record<string, string> = { ...CALL_CATEGORY_LABEL, ...TICKET_CATEGORY_LABEL }

/** Call reason or ticket category. */
export const categoryLabel = (code: string) => CATEGORY_LABEL[code] ?? humanize(code)

const TICKET_PRIORITY_LABEL: Record<ApiTicketPriority, string> = {
  LOW: 'Rendah',
  MEDIUM: 'Sedang',
  HIGH: 'Tinggi',
  URGENT: 'Mendesak',
}

export const ticketPriorityLabel = (code: ApiTicketPriority) => TICKET_PRIORITY_LABEL[code] ?? humanize(code)

const TICKET_EVENT_LABEL: Record<ApiTicketEventType, string> = {
  CREATED: 'Tiket dibuat',
  ASSIGNED: 'Penanggung jawab diubah',
  STATUS_CHANGED: 'Status diubah',
  PUBLIC_UPDATE: 'Kabar untuk nasabah',
  INTERNAL_NOTE: 'Catatan internal',
  CUSTOMER_REPLY: 'Balasan nasabah',
}

export const ticketEventLabel = (code: ApiTicketEventType) => TICKET_EVENT_LABEL[code] ?? humanize(code)

/** Who caused a ticket event. */
export const TICKET_ACTOR_LABEL: Record<ApiStaffTicketEvent['actorType'], string> = {
  SYSTEM: 'Sistem',
  CALLER: 'Nasabah',
  AGENT: 'Agent',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
}

export const CALLER_MODE_LABEL: Record<CallerMode, string> = {
  AUTHENTICATED: 'Nasabah login',
  GUEST: 'Tamu',
}

export const FLOOR_STATUS_LABEL: Record<FloorStatus, string> = {
  AVAILABLE: 'Tersedia',
  BUSY: 'Dalam panggilan',
  WRAP_UP: 'Wrap-up',
  AWAY: 'Istirahat',
  OFFLINE: 'Offline',
}

export const STAFF_ROLE_LABEL: Record<'AGENT' | 'SUPERVISOR' | 'ADMIN', string> = {
  AGENT: 'Agent',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
}

export const ALERT_TYPE_LABEL: Record<WatchAlertType, string> = {
  FRAUD_REPORTED: 'Laporan fraud',
  VERIFICATION_FAILED: 'Verifikasi gagal',
}

export const RECOVERY_KIND_LABEL: Record<RecoveryKind, string> = {
  MISSED: 'Tidak terjawab',
  FAILED: 'Gagal tersambung',
}

const VERIFICATION_LABEL: Record<string, string> = {
  LOGGED_IN: 'Login wondr',
  AUTHENTICATED: 'Login wondr',
  VERIFIED: 'Terverifikasi',
  FAILED: 'Verifikasi gagal',
  UNVERIFIED: 'Belum diverifikasi',
}

export const verificationLabel = (code: string) => VERIFICATION_LABEL[code] ?? humanize(code)

const CALL_EVENT_LABEL: Record<string, string> = {
  CREATED: 'Panggilan dibuat',
  RINGING: 'Panggilan berdering',
  ANSWERED: 'Panggilan dijawab',
  ENDED: 'Panggilan berakhir',
  MISSED: 'Panggilan tidak terjawab',
  FAILED: 'Panggilan gagal',
  CANCELLED: 'Panggilan dibatalkan',
  REJECTED: 'Panggilan ditolak',
  RING_TIMEOUT: 'Waktu menjawab habis',
  CALL_QUEUED: 'Masuk antrean',
  CALL_RINGING: 'Berdering',
  CALL_ANSWERED: 'Panggilan dijawab',
  CALL_ENDED: 'Panggilan berakhir',
  CALL_MISSED: 'Panggilan tidak terjawab',
  CALL_FAILED: 'Panggilan gagal',
  CALL_CANCELLED: 'Panggilan dibatalkan',
  HOLD_STARTED: 'Panggilan ditahan',
  HOLD_ENDED: 'Panggilan dilanjutkan',
  CALL_HELD: 'Panggilan ditahan',
  CALL_RESUMED: 'Panggilan dilanjutkan',
  RECORDING_CONSENT_GIVEN: 'Nasabah setuju direkam',
  RECORDING_CONSENT_DECLINED: 'Nasabah menolak direkam',
  RECORDING_STARTED: 'Rekaman dimulai',
  RECORDING_STOPPED: 'Rekaman dihentikan',
  VERIFY_ATTEMPT: 'Percobaan verifikasi',
  VERIFICATION_ATTEMPT: 'Percobaan verifikasi',
  VERIFIED: 'Verifikasi berhasil',
  VERIFICATION_FAILED: 'Verifikasi gagal',
  TRANSACTIONS_VIEWED: 'Transaksi nasabah ditampilkan',
  TRANSACTIONS_CONFIRMED: 'Transaksi nasabah cocok',
  CARD_BLOCKED: 'Kartu diblokir',
  FRAUD_REPORTED: 'Fraud dilaporkan',
  TICKET_CREATED: 'Tiket dibuat',
  ACTION_CARD_PUSHED: 'Kartu aksi dikirim ke nasabah',
  NOTES_SAVED: 'Catatan disimpan',
  LOCATION_SHARED: 'Lokasi dibagikan nasabah',
  MEDIA_CONNECTED: 'Audio tersambung',
  MEDIA_DISCONNECTED: 'Audio terputus',
  MEDIA_RECONNECTED: 'Audio tersambung kembali',
  SIGNALING_DISCONNECTED: 'Koneksi sinyal terputus',
  SIGNALING_RECONNECTED: 'Koneksi sinyal pulih',
  RECONNECTED: 'Tersambung kembali',
}

/** A call-event type, e.g. "CALL_ANSWERED" → "Panggilan dijawab". A trailing number is kept ("VERIFY_ATTEMPT 2" → "Percobaan verifikasi 2"). */
export function callEventLabel(code: string) {
  const [, type, suffix = ''] = /^([A-Z_]+)(.*)$/.exec(code) ?? [code, code, '']
  return `${CALL_EVENT_LABEL[type] ?? humanize(type)}${suffix}`
}
