import type {
  AgentWeek,
  EscalationTicket,
  FloorAgent,
  LowRating,
  PeriodKey,
  QueuedCall,
  Recording,
  RecoveryItem,
  TeamAgent,
  TicketCategory,
  WatchAlert,
} from '../types'

// Sample data taken from the Supervisor frames in Dashboard - Copy.figcraft
// ("Live Floor Wallboard", "Security & Fraud Watchlist", "Recovery Queue",
// "Tiket & SLA Board", "QA, Rekaman & Diagnostik VoIP", "Performa Agent").
// Replace with the SSE wallboard stream and the supervisor REST endpoints.

export const SUPERVISOR = { name: 'Dimas Hartono', shortName: 'Dimas H.', role: 'Supervisor · Shift Pagi', initials: 'DH' }
export const TEAM_NAME = 'Tim Shift Pagi'

export const TEAM: TeamAgent[] = [
  { id: 'P123456', name: 'Rina P.', initials: 'RP', tone: 'teal' },
  { id: 'P123471', name: 'Andi W.', initials: 'AW', tone: 'orange' },
  { id: 'P123480', name: 'Sari K.', initials: 'SK', tone: 'orange' },
  { id: 'P123422', name: 'Yoga S.', initials: 'YS', tone: 'lime' },
  { id: 'P123499', name: 'Mega L.', initials: 'ML', tone: 'orange' },
  { id: 'P123430', name: 'Fajar N.', initials: 'FN', tone: 'teal' },
  { id: 'P123402', name: 'Dewi A.', initials: 'DA', tone: 'teal' },
  { id: 'P123415', name: 'Bayu R.', initials: 'BR', tone: 'orange' },
  { id: 'P123468', name: 'Citra M.', initials: 'CM', tone: 'teal' },
  { id: 'P123477', name: 'Hendra T.', initials: 'HT', tone: 'orange' },
  { id: 'P123490', name: 'Intan P.', initials: 'IP', tone: 'lime' },
  { id: 'P123409', name: 'Joko S.', initials: 'JS', tone: 'gray' },
]

const BY_ID = new Map(TEAM.map((a) => [a.id, a]))

/** Team member by employee code. */
export function teamAgent(id: string): TeamAgent {
  return BY_ID.get(id) ?? { id, name: id, initials: '?', tone: 'gray' }
}

const loadedAt = Date.now()
/** Timestamp `seconds` before the dashboard loaded. */
const ago = (seconds: number) => loadedAt - seconds * 1000
/** Timestamp `seconds` after the dashboard loaded. */
const ahead = (seconds: number) => loadedAt + seconds * 1000
const MIN = 60
const HOUR = 3600
const DAY = 86_400

/** Timestamp for hh:mm:ss today (or `daysAgo` days back). */
function at(hh: number, mm: number, ss = 0, daysAgo = 0) {
  const d = new Date(loadedAt)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hh, mm, ss, 0)
  return d.getTime()
}

// ── Wallboard ──────────────────────────────────────────────────────────────

const floor = (id: string, rest: Omit<FloorAgent, keyof TeamAgent>): FloorAgent => ({ ...teamAgent(id), ...rest })

export const FLOOR: FloorAgent[] = [
  floor('P123456', { status: 'BUSY', since: ago(252), category: 'BLOCK_CARD' }),
  floor('P123471', { status: 'AVAILABLE', since: ago(192) }),
  floor('P123480', { status: 'BUSY', since: ago(125), category: 'GENERAL' }),
  floor('P123422', { status: 'WRAP_UP', since: ago(12) }),
  floor('P123499', { status: 'BUSY', since: ago(400), category: 'FRAUD_REPORT' }),
  floor('P123430', { status: 'AWAY', since: ago(729), note: 'Tidak merespons' }),
  floor('P123402', { status: 'AVAILABLE', since: ago(104) }),
  floor('P123415', { status: 'BUSY', since: ago(52), category: 'LOGIN_ISSUE' }),
  floor('P123468', { status: 'AVAILABLE', since: ago(31) }),
  floor('P123477', { status: 'BUSY', since: ago(208), category: 'GENERAL' }),
  floor('P123490', { status: 'WRAP_UP', since: ago(23) }),
  floor('P123409', { status: 'OFFLINE', since: ago(2 * HOUR), note: 'Logout' }),
]

export const QUEUED_CALLS: QueuedCall[] = [
  { id: 'q1', queue: 'emergency', category: 'FRAUD_REPORT', mode: 'GUEST', caller: 'Tamu', since: ago(72) },
  { id: 'q2', queue: 'emergency', category: 'BLOCK_CARD', mode: 'AUTHENTICATED', caller: 'Wulan S.', since: ago(38) },
  { id: 'q3', queue: 'emergency', category: 'BLOCK_CARD', mode: 'GUEST', caller: 'Tamu', since: ago(14) },
  ...[288, 251, 222, 190, 166, 140, 118, 95, 71, 52, 30, 9].map(
    (seconds, i): QueuedCall => ({
      id: `s${i + 1}`,
      queue: 'standard',
      category: i % 3 === 1 ? 'LOGIN_ISSUE' : 'GENERAL',
      mode: i % 4 === 2 ? 'GUEST' : 'AUTHENTICATED',
      caller: ['Anton W.', 'Siti R.', 'Tamu', 'Galih P.', 'Nadia F.', 'Rahmat H.', 'Tamu', 'Lia M.', 'Yusuf A.', 'Tamu', 'Desi K.', 'Eko B.'][i],
      since: ago(seconds),
    }),
  ),
]

// ── Security & Fraud Watchlist ─────────────────────────────────────────────

export const WATCHLIST_TOTALS = {
  verificationFailed: 4,
  fraudReported: 7,
  cardsBlocked: 12,
  cardsBlockedDetail: 'LOST 6 · STOLEN 2 · FRAUD 4',
  avgResponse: '02:40',
  responseTarget: 'Target ≤ 05:00',
}

export const WATCH_ALERTS: WatchAlert[] = [
  {
    id: 'AL-0711',
    type: 'FRAUD_REPORTED',
    at: at(10, 32),
    caller: 'Budi Santoso',
    mode: 'GUEST',
    reference: '0813 •••• 9921',
    agentId: 'P123499',
    summary: 'Transaksi QRIS Rp2,4 juta tidak dikenal',
    duration: '06:40 · masih aktif',
    verification: 'Berhasil (percobaan 2)',
    action: 'Kartu diblokir (FRAUD)',
    status: 'NEW',
    events: [
      { at: at(10, 31, 20), code: 'CALL_ANSWERED', detail: 'Antrean darurat · tunggu 00:18', tone: 'teal' },
      { at: at(10, 32, 40), code: 'VERIFY_ATTEMPT 2', detail: 'Berhasil', tone: 'teal' },
      { at: at(10, 33, 5), code: 'FRAUD_REPORTED', detail: 'Dicatat oleh Mega L.', tone: 'red' },
      { at: at(10, 33, 30), code: 'CARD_BLOCKED', detail: 'BLK-20261211-0051 · FRAUD', tone: 'red' },
    ],
  },
  {
    id: 'AL-0710',
    type: 'VERIFICATION_FAILED',
    at: at(10, 18),
    caller: 'Tidak dikenal',
    mode: 'GUEST',
    reference: '0857 •••• 1102',
    agentId: 'P123471',
    summary: 'Gagal 3x: nama ibu kandung & tanggal lahir tidak cocok',
    duration: '03:12 · selesai',
    verification: 'Gagal 3x',
    action: 'Tidak ada aksi (tamu tidak terverifikasi)',
    status: 'NEW',
    events: [
      { at: at(10, 15, 2), code: 'CALL_ANSWERED', detail: 'Antrean darurat · tunggu 00:22', tone: 'teal' },
      { at: at(10, 16, 10), code: 'VERIFY_ATTEMPT 1', detail: 'Tanggal lahir tidak cocok', tone: 'orange' },
      { at: at(10, 17, 5), code: 'VERIFY_ATTEMPT 2', detail: 'Nama ibu kandung tidak cocok', tone: 'orange' },
      { at: at(10, 18, 0), code: 'VERIFICATION_FAILED', detail: 'Percobaan ke-3 gagal · sesi dikunci', tone: 'red' },
    ],
  },
  {
    id: 'AL-0709',
    type: 'FRAUD_REPORTED',
    at: at(9, 57),
    caller: 'Lestari Ayu',
    mode: 'AUTHENTICATED',
    reference: 'CIF •••• 4410',
    agentId: 'P123480',
    summary: 'Login dari perangkat asing, OTP diminta pihak lain',
    duration: '05:48 · selesai',
    verification: 'JWT wondr',
    action: 'FRAUD_REPORTED dicatat',
    status: 'REVIEWED',
    events: [
      { at: at(9, 52, 30), code: 'CALL_ANSWERED', detail: 'Antrean darurat · tunggu 00:09', tone: 'teal' },
      { at: at(9, 54, 12), code: 'FRAUD_REPORTED', detail: 'Dicatat oleh Sari K.', tone: 'red' },
      { at: at(9, 56, 40), code: 'TICKET_CREATED', detail: 'TCK-240851 · FRAUD_INVESTIGATION', tone: 'purple' },
    ],
  },
  {
    id: 'AL-0708',
    type: 'VERIFICATION_FAILED',
    at: at(9, 41),
    caller: 'Tidak dikenal',
    mode: 'GUEST',
    reference: '0812 •••• 7781',
    agentId: 'P123456',
    summary: 'Gagal 3x: nomor HP tidak terdaftar di Core Banking',
    duration: '02:35 · selesai',
    verification: 'Gagal 3x',
    action: 'Tidak ada aksi',
    status: 'REVIEWED',
    events: [
      { at: at(9, 38, 50), code: 'CALL_ANSWERED', detail: 'Antrean standar · tunggu 01:40', tone: 'teal' },
      { at: at(9, 41, 0), code: 'VERIFICATION_FAILED', detail: 'Percobaan ke-3 gagal · sesi dikunci', tone: 'red' },
    ],
  },
  {
    id: 'AL-0707',
    type: 'FRAUD_REPORTED',
    at: at(9, 12),
    caller: 'Agus Salim',
    mode: 'AUTHENTICATED',
    reference: 'CIF •••• 9013',
    agentId: 'P123415',
    summary: 'Kartu debit dipakai belanja online tanpa izin',
    duration: '04:20 · selesai',
    verification: 'JWT wondr',
    action: 'Kartu diblokir (STOLEN)',
    status: 'CLOSED',
    events: [
      { at: at(9, 8, 10), code: 'CALL_ANSWERED', detail: 'Antrean darurat · tunggu 00:15', tone: 'teal' },
      { at: at(9, 9, 30), code: 'CARD_BLOCKED', detail: 'BLK-20261211-0032 · STOLEN', tone: 'red' },
      { at: at(9, 10, 2), code: 'FRAUD_REPORTED', detail: 'Dicatat oleh Bayu R.', tone: 'red' },
    ],
  },
  {
    id: 'AL-0706',
    type: 'FRAUD_REPORTED',
    at: at(8, 50),
    caller: 'Nina Kurnia',
    mode: 'AUTHENTICATED',
    reference: 'CIF •••• 2201',
    agentId: 'P123402',
    summary: 'Telepon mengaku petugas bank meminta PIN',
    duration: '03:05 · selesai',
    verification: 'JWT wondr',
    action: 'FRAUD_REPORTED dicatat',
    status: 'CLOSED',
    events: [
      { at: at(8, 47, 0), code: 'CALL_ANSWERED', detail: 'Antrean darurat · tunggu 00:11', tone: 'teal' },
      { at: at(8, 49, 15), code: 'FRAUD_REPORTED', detail: 'Dicatat oleh Dewi A.', tone: 'red' },
    ],
  },
  {
    id: 'AL-0705',
    type: 'VERIFICATION_FAILED',
    at: at(8, 31),
    caller: 'Tidak dikenal',
    mode: 'GUEST',
    reference: '0821 •••• 6630',
    agentId: 'P123468',
    summary: 'Gagal 3x: penelepon tidak bisa menyebut tanggal lahir',
    duration: '02:02 · selesai',
    verification: 'Gagal 3x',
    action: 'Tidak ada aksi',
    status: 'CLOSED',
    events: [
      { at: at(8, 29, 0), code: 'CALL_ANSWERED', detail: 'Antrean standar · tunggu 00:48', tone: 'teal' },
      { at: at(8, 31, 0), code: 'VERIFICATION_FAILED', detail: 'Percobaan ke-3 gagal · sesi dikunci', tone: 'red' },
    ],
  },
]

// ── Missed & Dropped Call Recovery ─────────────────────────────────────────

export const RECOVERY_TOTALS = { missed: 8, failed: 3, recovered: 6, avgCallback: '07:50', callbackTarget: 'Target ≤ 15:00' }
export const MAX_CALLBACK_ATTEMPTS = 3

export const RECOVERY_QUEUE: RecoveryItem[] = [
  { id: 'RC-112', kind: 'MISSED', at: at(10, 12), caller: 'Lestari Ayu', initials: 'LA', mode: 'AUTHENTICATED', reference: 'CIF •••• 4410', category: 'BLOCK_CARD', reason: 'Timeout antrean (5:00)', attempts: 1 },
  { id: 'RC-111', kind: 'MISSED', at: at(9, 58), caller: 'Tamu', initials: 'T', mode: 'GUEST', reference: '0857 •••• 1102', category: 'FRAUD_REPORT', reason: 'Ditolak 2 agent', attempts: 0 },
  { id: 'RC-109', kind: 'MISSED', at: at(9, 40), caller: 'Rudi Hartono', initials: 'RH', mode: 'AUTHENTICATED', reference: 'CIF •••• 7720', category: 'LOGIN_ISSUE', reason: 'Timeout antrean (5:00)', attempts: 2, assignee: 'Sari K.' },
  { id: 'RC-107', kind: 'MISSED', at: at(9, 21), caller: 'Tamu', initials: 'T', mode: 'GUEST', reference: '0812 •••• 5560', category: 'GENERAL', reason: 'Nasabah membatalkan', attempts: 0 },
  { id: 'RC-104', kind: 'MISSED', at: at(8, 47), caller: 'Maya Sari', initials: 'MS', mode: 'AUTHENTICATED', reference: 'CIF •••• 3302', category: 'GENERAL', reason: 'Timeout antrean (5:00)', attempts: 1, assignee: 'Andi W.' },
  { id: 'RC-110', kind: 'FAILED', at: at(10, 5), caller: 'Wulan Sari', initials: 'WS', mode: 'AUTHENTICATED', reference: 'CIF •••• 5521', category: 'BLOCK_CARD', reason: 'ICE gagal (RELAY tidak tersedia)', attempts: 1 },
  { id: 'RC-106', kind: 'FAILED', at: at(9, 33), caller: 'Tamu', initials: 'T', mode: 'GUEST', reference: '0819 •••• 4410', category: 'LOGIN_ISSUE', reason: 'Reconnect 45 dtk habis', attempts: 0 },
]

// ── Ticket Escalation & SLA Board ──────────────────────────────────────────

export const ESCALATION_TICKETS: EscalationTicket[] = [
  { id: 'TCK-241105', category: 'TRANSACTION_DISPUTE', subject: 'Saldo terpotong saat tarik tunai', status: 'IN_PROGRESS', dueAt: ahead(8 * HOUR) },
  { id: 'TCK-241102', category: 'FRAUD_INVESTIGATION', subject: 'Transaksi QRIS tidak dikenal', status: 'IN_PROGRESS', dueAt: ahead(3 * HOUR + 20 * MIN) },
  { id: 'TCK-241098', category: 'CARD_REPLACEMENT', subject: 'Kartu pengganti Debit Taplus', status: 'IN_PROGRESS', dueAt: ahead(DAY + 4 * HOUR) },
  { id: 'TCK-241090', category: 'LOGIN_ISSUE', subject: 'Tidak bisa login setelah ganti HP', status: 'IN_PROGRESS', dueAt: ahead(6 * HOUR) },
  { id: 'TCK-240877', category: 'TRANSACTION_DISPUTE', subject: 'Top-up e-wallet gagal, saldo terpotong', status: 'IN_PROGRESS', assigneeId: 'P123480', dueAt: ago(2 * HOUR + 14 * MIN) },
  { id: 'TCK-240851', category: 'FRAUD_INVESTIGATION', subject: 'Akun diakses perangkat asing', status: 'IN_PROGRESS', assigneeId: 'P123415', dueAt: ago(40 * MIN) },
  { id: 'TCK-240830', category: 'GENERAL', subject: 'Permintaan rekening koran', status: 'IN_PROGRESS', assigneeId: 'P123471', dueAt: ago(15 * MIN) },
  { id: 'TCK-240912', category: 'CARD_REPLACEMENT', subject: 'Konfirmasi alamat pengiriman', status: 'WAITING_CUSTOMER', assigneeId: 'P123456', dueAt: ahead(2 * DAY), waitingSince: ago(DAY) },
  { id: 'TCK-240790', category: 'TRANSACTION_DISPUTE', subject: 'Butuh bukti transfer', status: 'WAITING_CUSTOMER', assigneeId: 'P123499', dueAt: ahead(DAY), waitingSince: ago(3 * DAY) },
  { id: 'TCK-241001', category: 'LOGIN_ISSUE', subject: 'Reset perangkat terdaftar', status: 'IN_PROGRESS', assigneeId: 'P123402', dueAt: ahead(20 * HOUR) },
  { id: 'TCK-240990', category: 'GENERAL', subject: 'Koreksi data email', status: 'IN_PROGRESS', assigneeId: 'P123468', dueAt: ahead(DAY + 2 * HOUR) },
  { id: 'TCK-240975', category: 'FRAUD_INVESTIGATION', subject: 'Klarifikasi merchant', status: 'IN_PROGRESS', assigneeId: 'P123477', dueAt: ahead(2 * DAY) },
  { id: 'TCK-240968', category: 'CARD_REPLACEMENT', subject: 'Pengiriman kartu pengganti', status: 'IN_PROGRESS', assigneeId: 'P123422', dueAt: ahead(2 * DAY + 4 * HOUR) },
  { id: 'TCK-240955', category: 'LOGIN_ISSUE', subject: 'Aktivasi ulang wondr', status: 'IN_PROGRESS', assigneeId: 'P123490', dueAt: ahead(3 * DAY) },
]

/** Resolution SLA for a new ticket of each category. */
export const TICKET_SLA_HOURS: Record<TicketCategory, number> = {
  FRAUD_INVESTIGATION: 4,
  TRANSACTION_DISPUTE: 24,
  CARD_REPLACEMENT: 48,
  LOGIN_ISSUE: 24,
  GENERAL: 72,
}

// ── QA, Recordings & VoIP Diagnostics ──────────────────────────────────────

/** 44 RTT samples: a gentle wave around `base` with an optional spike window. */
function rttSamples(base: number, spike?: { from: number; to: number; level: number }) {
  return Array.from({ length: 44 }, (_, i) => {
    const wave = Math.round(base + base * 0.28 * Math.sin(i * 1.1) + base * 0.08 * Math.cos(i * 2.3))
    return spike && i >= spike.from && i < spike.to ? spike.level + ((i * 7) % 15) : wave
  })
}

export const RECORDINGS: Recording[] = [
  {
    id: 'REC-8841',
    customer: 'Putra Nagara',
    agentId: 'P123456',
    at: at(10, 21, 0, 1),
    durationSeconds: 442,
    markers: [
      { second: 34, label: 'Consent', tone: 'teal' },
      { second: 188, label: 'CARD_BLOCKED', tone: 'red' },
      { second: 329, label: 'Tiket', tone: 'purple' },
    ],
    network: { path: 'RELAY', jitterMs: 12, lossPct: 0.8, rttMs: rttSamples(72, { from: 19, to: 23, level: 101 }) },
  },
  {
    id: 'REC-8790',
    customer: 'Hadi Prasetyo',
    agentId: 'P123415',
    at: at(9, 2, 0, 1),
    durationSeconds: 386,
    markers: [
      { second: 21, label: 'Consent', tone: 'teal' },
      { second: 140, label: 'RECONNECT', tone: 'orange' },
      { second: 262, label: 'RECONNECT', tone: 'orange' },
    ],
    network: { path: 'RELAY', jitterMs: 27, lossPct: 2.6, rttMs: rttSamples(96, { from: 14, to: 20, level: 168 }) },
  },
  {
    id: 'REC-8802',
    customer: 'Nur Aini',
    agentId: 'P123480',
    at: at(11, 40, 0, 1),
    durationSeconds: 298,
    markers: [
      { second: 18, label: 'Consent', tone: 'teal' },
      { second: 205, label: 'Tiket', tone: 'purple' },
    ],
    network: { path: 'RELAY', jitterMs: 34, lossPct: 4.1, rttMs: rttSamples(118, { from: 8, to: 30, level: 150 }) },
  },
  {
    id: 'REC-8815',
    customer: 'Rizky Ananda',
    agentId: 'P123499',
    at: at(13, 12, 0, 1),
    durationSeconds: 512,
    markers: [
      { second: 25, label: 'Consent', tone: 'teal' },
      { second: 410, label: 'Tiket', tone: 'purple' },
    ],
    network: { path: 'DIRECT', jitterMs: 6, lossPct: 0.2, rttMs: rttSamples(41) },
  },
]

export const LOW_RATINGS: LowRating[] = [
  { id: 'RT-301', customer: 'Hadi Prasetyo', stars: 1, comment: 'Lama menunggu, putus 2 kali.', agentId: 'P123415', at: at(9, 9, 0, 1), recordingId: 'REC-8790', contacted: false },
  { id: 'RT-302', customer: 'Tamu · 0857••1102', stars: 2, comment: 'Agent kurang jelas soal blokir.', agentId: 'P123471', at: at(10, 2, 0, 1), contacted: false },
  { id: 'RT-303', customer: 'Nur Aini', stars: 2, comment: 'Suara putus-putus di jaringan seluler.', agentId: 'P123480', at: at(11, 45, 0, 1), recordingId: 'REC-8802', contacted: false },
  { id: 'RT-304', customer: 'Rizky Ananda', stars: 1, comment: 'Masalah login belum selesai.', agentId: 'P123499', at: at(13, 21, 0, 1), recordingId: 'REC-8815', contacted: false },
]

/** Thresholds shown under the diagnostics tiles. */
export const VOIP_LIMITS = { rttMs: 100, jitterMs: 30, lossPct: 3 }

// ── Agent performance (reporting week) ─────────────────────────────────────

const week = (agentId: string, calls: number, escalated: number, aht: string, deltas: [number, number, number]): AgentWeek => {
  const [m, s] = aht.split(':').map(Number)
  const fcr = ((calls - escalated) / calls) * 100
  return {
    agentId,
    calls,
    escalated,
    ahtSeconds: m * 60 + s,
    fcrHistory: deltas.map((d) => Math.round((fcr + d) * 10) / 10) as [number, number, number],
  }
}

export const AGENT_WEEK: AgentWeek[] = [
  week('P123471', 142, 21, '04:05', [1, 0, 0]),
  week('P123402', 138, 18, '04:10', [-4, -2, -1]),
  week('P123422', 135, 18, '03:58', [-3, -2, -2]),
  week('P123468', 131, 19, '04:02', [-5.5, -3.5, -1.5]),
  week('P123456', 128, 24, '04:21', [-7, -4, -3]),
  week('P123490', 127, 19, '04:15', [-4, -2, -1]),
  week('P123415', 124, 23, '04:40', [-2.5, -1.5, -1.5]),
  week('P123480', 119, 29, '05:12', [2.4, 1.4, 0.4]),
  week('P123477', 117, 25, '04:55', [2.4, 1.4, 0.4]),
  week('P123499', 110, 31, '05:40', [3, 2, 0]),
  week('P123430', 96, 26, '05:25', [3, 2, 1]),
  week('P123409', 88, 22, '05:05', [-3, -2, -1]),
]

/** Calls and follow-up tickets per call category for the week. */
export const CATEGORY_WEEK = [
  { category: 'TRANSACTION_DISPUTE', calls: 205, escalated: 93 },
  { category: 'CARD_REPLACEMENT', calls: 162, escalated: 66 },
  { category: 'FRAUD_REPORT', calls: 122, escalated: 48 },
  { category: 'LOGIN_ISSUE', calls: 318, escalated: 31 },
  { category: 'GENERAL', calls: 412, escalated: 23 },
  { category: 'BLOCK_CARD', calls: 236, escalated: 14 },
] as const

/**
 * Each period scales the week's per-agent figures by `factor`. The trend
 * weights split the period's total into buckets; `fcr` is % resolved per bucket.
 * `previous` is the comparison period for the KPI badges.
 */
export const PERIODS: Record<
  PeriodKey,
  {
    label: string
    factor: number
    trend: { title: string; buckets: string[]; weights: number[]; fcr: number[] }
    previous: { label: string; calls: number; fcrPct: number; ticketPct: number; ahtSeconds: number }
  }
> = {
  today: {
    label: 'Hari ini',
    factor: 271 / 1455,
    trend: {
      title: 'Tren per jam',
      buckets: ['08', '09', '10', '11', '12', '13', '14', '15'],
      weights: [28, 41, 37, 33, 30, 36, 39, 27],
      fcr: [78, 80, 83, 82, 79, 81, 84, 80],
    },
    previous: { label: 'kemarin', calls: 262, fcrPct: 80, ticketPct: 20, ahtSeconds: 280 },
  },
  week: {
    label: 'Minggu ini',
    factor: 1,
    trend: {
      title: 'Tren harian tim',
      buckets: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
      weights: [236, 262, 228, 271, 245, 213],
      fcr: [79, 80, 82, 81, 83, 81],
    },
    previous: { label: 'minggu lalu', calls: 1347, fcrPct: 79, ticketPct: 20, ahtSeconds: 277 },
  },
  month: {
    label: 'Bulan ini',
    factor: 2.12,
    trend: {
      title: 'Tren mingguan tim',
      buckets: ['Mgg 1', 'Mgg 2'],
      weights: [1630, 1455],
      fcr: [79, 81],
    },
    previous: { label: 'periode sama bulan lalu', calls: 2896, fcrPct: 78, ticketPct: 22, ahtSeconds: 290 },
  },
}
