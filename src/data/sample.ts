import type { Caller, CallRecord, Ticket } from '../types'

// Sample data taken from the Agent Console designs in Dashboard - Copy.figcraft.
// Replace with API data (Staff JWT profile, queue SSE, CS_APP history, tickets).

export const AGENT = { name: 'Rina Prameswari', id: 'P123456', initials: 'RP' }

export const SHIFT = 'Shift pagi · 08:00–16:00'

export const TODAY_BASELINE = { completed: 14, aht: '04:21', rating: '4,7 / 5', ticketsCreated: 3 }

export const QUEUES = [
  { title: 'Antrean darurat', sla: 'SLA 60 dtk', tone: 'red', waiting: 1, longest: '00:12' },
  { title: 'Antrean standar', sla: 'SLA 5 mnt', tone: 'teal', waiting: 6, longest: '01:48' },
] as const

export const DEVICE_CHECKS = ['Headset terdeteksi · Jabra Evolve2', 'SIP terhubung · latensi 38 ms', 'Rekaman SFU aktif']

export const ANNOUNCEMENTS = [
  {
    title: 'Waspada modus QRIS palsu',
    body: 'Laporan naik 40% sejak pagi. Prioritaskan blokir kartu & catat FRAUD_REPORTED.',
    highlight: true,
  },
  { title: 'SOP verifikasi tamu v2.1', body: 'Berlaku mulai 12 Des 2026 · 3 kesempatan verifikasi.', highlight: false },
]

/** Timestamp for hh:mm today (or `daysAgo` days back). */
function at(hh: number, mm: number, daysAgo = 0) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hh, mm, 0, 0)
  return d.getTime()
}

/** Incoming callers used by the call simulator, in turn. */
export const SAMPLE_CALLERS: Caller[] = [
  {
    name: 'Putra Nagara',
    initials: 'PN',
    mode: 'AUTHENTICATED',
    category: 'BLOCK_CARD',
    emergency: true,
    maskedCif: 'CIF •••• 8812',
    maskedPhone: '0812 •••• 4471',
    queue: 'Darurat',
    queuePosition: 1,
    queueWaitSeconds: 24,
    complaint: '“Dompet saya hilang di KRL, tolong blokir kartu debit saya.”',
    profile: {
      since: '2019',
      tier: 'Emerald',
      maskedEmail: 'pu•••@mail.com',
      channel: 'wondr app 3.4',
      kyc: 'Terverifikasi',
      city: 'Jakarta Selatan',
      calls30d: '2 kali',
      recent: ['03 Des · LOGIN_ISSUE · selesai 05:10', '18 Nov · GENERAL · selesai 02:47'],
    },
    cards: [
      { id: 'c1', name: 'Debit wondr Visa', maskedNumber: '5264 •••• •••• 2210', art: 'orange', status: 'ACTIVE' },
      { id: 'c2', name: 'Debit Taplus Mastercard', maskedNumber: '5371 •••• •••• 8841', art: 'teal', status: 'ACTIVE' },
      { id: 'c3', name: 'Debit Taplus Muda', maskedNumber: '6019 •••• •••• 0193', art: 'purple', status: 'ACTIVE' },
    ],
    openTicketIds: ['TCK-240912', 'TCK-240877'],
  },
  {
    name: 'Budi Santoso',
    initials: 'BS',
    mode: 'GUEST',
    category: 'FRAUD_REPORT',
    emergency: true,
    maskedPhone: '0813 •••• 9921',
    queue: 'Darurat',
    queuePosition: 1,
    queueWaitSeconds: 18,
    complaint: '“Ada transaksi QRIS Rp2,4 juta yang tidak saya lakukan.”',
    cards: [
      { id: 'g1', name: 'Debit wondr Visa', maskedNumber: '5264 •••• •••• 7781', art: 'orange', status: 'ACTIVE' },
      { id: 'g2', name: 'Debit Taplus Mastercard', maskedNumber: '5371 •••• •••• 3306', art: 'teal', status: 'ACTIVE' },
    ],
    openTicketIds: [],
    // Demo answers checked by the simulated Core Banking.
    coreBanking: { phone: '081399214410', birthDate: '14/04/1990', motherName: 'Siti Aminah' },
  },
]

export const SAMPLE_HISTORY: CallRecord[] = [
  { id: 'h1', at: at(10, 18), name: 'Putra Nagara', detail: 'CIF •••• 8812 · Nasabah login', mode: 'AUTHENTICATED', category: 'BLOCK_CARD', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 372 },
  { id: 'h2', at: at(10, 5), name: 'Tamu', detail: '0813 •••• 9921 · GUEST terverifikasi', mode: 'GUEST', category: 'FRAUD_REPORT', outcome: 'COMPLETED', verification: 'VERIFIED', durationSeconds: 520 },
  { id: 'h3', at: at(9, 47), name: 'Siti Rahma', detail: 'CIF •••• 3310 · Nasabah login', mode: 'AUTHENTICATED', category: 'LOGIN_ISSUE', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 185 },
  { id: 'h4', at: at(9, 31), name: 'Andreas Tanoto', detail: 'CIF •••• 5521 · Nasabah login', mode: 'AUTHENTICATED', category: 'GENERAL', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 138 },
  { id: 'h5', at: at(9, 12), name: 'Dewi Lestari', detail: 'CIF •••• 7740 · Nasabah login', mode: 'AUTHENTICATED', category: 'CARD_REPLACEMENT', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 351 },
  { id: 'h6', at: at(8, 54), name: 'Tamu', detail: '0857 •••• 1123 · GUEST terverifikasi', mode: 'GUEST', category: 'LOGIN_ISSUE', outcome: 'COMPLETED', verification: 'VERIFIED', durationSeconds: 164 },
  { id: 'h7', at: at(8, 41), name: 'Tamu', detail: '0821 •••• 5502 · GUEST', mode: 'GUEST', category: 'GENERAL', outcome: 'MISSED', verification: 'UNVERIFIED', durationSeconds: 0 },
  { id: 'h8', at: at(15, 22, 1), name: 'Rudi Hartono', detail: 'CIF •••• 1047 · Nasabah login', mode: 'AUTHENTICATED', category: 'BLOCK_CARD', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 297 },
  { id: 'h9', at: at(14, 3, 1), name: 'Tamu', detail: '0878 •••• 2290 · GUEST · verifikasi gagal', mode: 'GUEST', category: 'FRAUD_REPORT', outcome: 'COMPLETED', verification: 'FAILED', durationSeconds: 412 },
  { id: 'h10', at: at(11, 36, 1), name: 'Maya Kusuma', detail: 'CIF •••• 6631 · Nasabah login', mode: 'AUTHENTICATED', category: 'LOGIN_ISSUE', outcome: 'COMPLETED', verification: 'AUTHENTICATED', durationSeconds: 226 },
]

export const SAMPLE_TICKETS: Ticket[] = [
  {
    id: 'TCK-240931',
    category: 'TRANSACTION_DISPUTE',
    status: 'IN_PROGRESS',
    subject: 'Sanggahan transaksi QRIS Rp2,4 juta',
    customer: 'Putra Nagara',
    callUuid: '1b7e2c90-6f1d-4a55-8a0e-0c3f1d9e2a41',
    createdAt: at(10, 25),
    sla: 'SLA 2 jam lagi',
    notes: [
      { at: at(10, 25), text: 'Sanggahan diterima dan sedang ditinjau tim dispute.', visibility: 'public' },
      { at: at(10, 26), text: 'Merchant QRIS terindikasi sama dengan laporan fraud pagi ini.', visibility: 'internal' },
    ],
  },
  {
    id: 'TCK-240912',
    category: 'CARD_REPLACEMENT',
    status: 'IN_PROGRESS',
    subject: 'Kartu pengganti Debit Taplus',
    customer: 'Dewi Lestari',
    callUuid: '9d0a4f6b-3c2e-4e11-b7a4-2f6c8e1d5b70',
    createdAt: at(9, 18),
    notes: [{ at: at(9, 18), text: 'Kartu pengganti sedang dicetak.', visibility: 'public' }],
  },
  {
    id: 'TCK-240877',
    category: 'TRANSACTION_DISPUTE',
    status: 'WAITING_CUSTOMER',
    subject: 'Konfirmasi mutasi transfer ganda',
    customer: 'Andreas Tanoto',
    callUuid: '4c8e9d1a-55e0-4b2f-a1b7-7f3c9a1e2b44',
    createdAt: at(16, 40, 1),
    notes: [
      { at: at(16, 40, 1), text: 'Mohon unggah bukti mutasi dari aplikasi wondr.', visibility: 'public' },
    ],
  },
  {
    id: 'TCK-240850',
    category: 'LOGIN_ISSUE',
    status: 'COMPLETED',
    subject: 'Reset perangkat terdaftar',
    customer: 'Maya Kusuma',
    callUuid: '2a41b7e2-c906-4f1d-9a55-8a0e0c3f1d9e',
    createdAt: at(11, 40, 1),
    notes: [{ at: at(13, 5, 1), text: 'Perangkat berhasil direset. Silakan login ulang.', visibility: 'public' }],
  },
]

/**
 * Stand-in for the customer's last transactions in the guest's additional verification. The API has no endpoint
 * for them yet, so the screen labels them as sample data and they never decide the outcome.
 */
export const SAMPLE_TRANSACTIONS = [
  { id: 'trx-1', title: 'Transfer BI-FAST ke •••• 3390', at: '22 Des 2026 · 18:42', amount: '−Rp1.250.000', incoming: false },
  { id: 'trx-2', title: 'Top-up e-wallet', at: '22 Des 2026 · 12:10', amount: '−Rp200.000', incoming: false },
  { id: 'trx-3', title: 'Pembayaran QRIS · merchant kuliner', at: '21 Des 2026 · 09:31', amount: '−Rp87.500', incoming: false },
  { id: 'trx-4', title: 'Transfer masuk dari •••• 5120', at: '20 Des 2026 · 08:05', amount: '+Rp2.000.000', incoming: true },
]
