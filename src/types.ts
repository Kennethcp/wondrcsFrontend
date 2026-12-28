// Domain types for the Agent Console (see Features.md).

export type AgentStatus = 'available' | 'away' | 'offline'

export type CallCategory = 'BLOCK_CARD' | 'FRAUD_REPORT' | 'LOGIN_ISSUE' | 'FAILED_TRANSACTION' | 'GENERAL' | 'CARD_REPLACEMENT'
export type CallerMode = 'AUTHENTICATED' | 'GUEST'

export type TicketCategory =
  | 'LOGIN_ISSUE'
  | 'CARD_REPLACEMENT'
  | 'FRAUD_INVESTIGATION'
  | 'TRANSACTION_DISPUTE'
  | 'GENERAL'
export type TicketStatus = 'CREATED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'COMPLETED' | 'CANCELLED'

export type BlockReason = 'LOST' | 'STOLEN' | 'FRAUD' | 'OTHER'

export type DebitCard = {
  id: string
  name: string
  maskedNumber: string
  /** Colour of the mini card art. */
  art: 'orange' | 'teal' | 'purple'
  status: 'ACTIVE' | 'BLOCKED'
  blockRef?: string
}

export type CustomerProfile = {
  since: string
  tier: string
  maskedEmail: string
  channel: string
  kyc: string
  city: string
  calls30d: string
  recent: string[]
}

export type GuestAnswers = { phone: string; birthDate: string; motherName: string }

export type Caller = {
  name: string
  initials: string
  mode: CallerMode
  category: CallCategory
  emergency: boolean
  maskedCif?: string
  /** The customer's phone; for a guest not yet identified, the callback number they entered. */
  maskedPhone: string
  /** A guest matched to a customer record after verification: name and phone now come from it. */
  identified?: boolean
  /** The name the guest typed when calling, kept once `name` becomes the customer's name. */
  guestName?: string
  queue: 'Darurat' | 'Standar'
  queuePosition?: number
  /** Seconds already waited in the queue when the call starts ringing. */
  queueWaitSeconds: number
  /** Detail the wondr app sent with the call reason (transaction, card); empty for guests. */
  complaint: string
  profile?: CustomerProfile
  cards: DebitCard[]
  openTicketIds: string[]
  /** Simulated Core Banking answers for guest verification. */
  coreBanking?: GuestAnswers
}

export type TimelineTone = 'orange' | 'teal' | 'red' | 'purple' | 'blue' | 'gray' | 'olive'

export type TimelineEvent = {
  at: number
  code: string
  detail: string
  tone: TimelineTone
}

export type VerifyAttempt = { ok: boolean }

/** What a guest reads out to look up their transactions: exactly one of the two. */
export type TransactionQuery = { accountNumber: string } | { cardLast4: string }

export type Transaction = {
  occurredAt: string
  amount: number
  direction: 'DEBIT' | 'CREDIT'
  /** TRANSFER, QRIS, CARD_PAYMENT, CASH_WITHDRAWAL, BILL_PAYMENT, SALARY, or one this app does not know yet. */
  type: string
  counterparty: string | null
}

/** Lookup result. The transactions must never be stored: they only live in the card that shows them. */
export type TransactionCheck = { match: boolean; attemptsLeft: number; transactions: Transaction[] | null }
export type TransactionDecision = { transactionCheckPassed: boolean; attemptsLeft: number }

export type BlockResult = {
  cardId: string
  cardName: string
  maskedNumber: string
  reason: BlockReason
  ref: string
  at: number
}

export type CallPhase = 'ringing' | 'active' | 'wrapUp'

export type CallSession = {
  uuid: string
  phase: CallPhase
  caller: Caller
  ringAt: number
  answeredAt?: number
  endedAt?: number
  muted: boolean
  onHold: boolean
  quality?: string
  consent: 'pending' | 'agreed' | 'declined'
  consentAt?: number
  timeline: TimelineEvent[]
  attempts: VerifyAttempt[]
  verified: boolean
  /** A guest's recent transactions were confirmed: cards and fraud reports are open. Always false for logged-in callers. */
  transactionCheckPassed: boolean
  cards: DebitCard[]
  cardsLoadStatus?: 'loading' | 'ready' | 'error'
  lastBlock?: BlockResult
  fraudReported: boolean
  actionCardPushed: boolean
  notes: string
  notesSavedAt?: number
  ticketIds: string[]
}

export type CallHistoryAgent = { id: string; name: string }

export type CallRecord = {
  id: string
  at: number
  name: string
  detail: string
  mode: CallerMode
  category: CallCategory
  outcome: 'COMPLETED' | 'MISSED' | 'FAILED' | 'CANCELLED'
  verification: 'AUTHENTICATED' | 'VERIFIED' | 'FAILED' | 'UNVERIFIED'
  durationSeconds: number
  blockRef?: string
  agent?: CallHistoryAgent | null
}

export type TicketNote = { at: number; text: string; visibility: 'public' | 'internal' }

export type Ticket = {
  id: string
  category: TicketCategory
  status: TicketStatus
  subject: string
  customer: string
  callUuid: string
  createdAt: number
  /** Short SLA label, e.g. "SLA 2 jam lagi". */
  sla?: string
  createdBy?: number | null
  assignedTo?: { id: number; fullName: string } | null
  notes: TicketNote[]
  description?: string
  resolutionNotes?: string
}

// ── Supervisor Dashboard (see Features.md › B) ─────────────────────────────

/** Avatar fill; matches the atoms' AvatarTone keys. */
export type PersonTone = 'mint' | 'teal' | 'orange' | 'lime' | 'purple' | 'gray'

/** `id` is the staff id; `code` the employee code shown to people (e.g. P123456). */
export type TeamAgent = { id: string; name: string; initials: string; tone: PersonTone; code?: string }

export type FloorStatus = 'AVAILABLE' | 'BUSY' | 'WRAP_UP' | 'AWAY' | 'OFFLINE'

/** One agent on the live floor (wallboard). */
export type FloorAgent = TeamAgent & {
  status: FloorStatus
  since: number
  /** Category of the current call while BUSY. */
  category?: CallCategory
  /** Reason shown while AWAY or OFFLINE. */
  note?: string
}

export type QueueName = 'emergency' | 'standard'

/** A caller still waiting in a queue. */
export type QueuedCall = {
  id: string
  queue: QueueName
  category: CallCategory
  mode: CallerMode
  caller: string
  since: number
}

export type WatchAlertType = 'FRAUD_REPORTED' | 'VERIFICATION_FAILED'
export type WatchAlertStatus = 'NEW' | 'REVIEWED' | 'CLOSED'

export type WatchAlert = {
  id: string
  type: WatchAlertType
  at: number
  caller: string
  mode: CallerMode
  /** Masked phone or CIF, e.g. "0813 •••• 9921". */
  reference: string
  agentId: string
  summary: string
  duration: string
  verification: string
  action: string
  status: WatchAlertStatus
  events: TimelineEvent[]
  investigationTicketId?: string
}

export type RecoveryKind = 'MISSED' | 'FAILED'

export type RecoveryItem = {
  id: string
  kind: RecoveryKind
  at: number
  caller: string
  initials: string
  mode: CallerMode
  reference: string
  category: CallCategory
  reason: string
  attempts: number
  assignee?: string
}

export type EscalationTicket = {
  id: string
  category: TicketCategory
  subject: string
  status: 'CREATED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'COMPLETED'
  assigneeId?: string
  assigneeName?: string
  dueAt: number
  waitingSince?: number
  completedAt?: number
}

export type RecordingMarker = { second: number; label: string; tone: TimelineTone }

export type NetworkStats = {
  path: 'DIRECT' | 'RELAY'
  jitterMs: number
  lossPct: number
  /** RTT samples (ms) across the call. */
  rttMs: number[]
}

export type Recording = {
  id: string
  customer: string
  agentId: string
  at: number
  durationSeconds: number
  markers: RecordingMarker[]
  network: NetworkStats
}

export type LowRating = {
  id: string
  customer: string
  stars: 1 | 2
  comment: string
  agentId: string
  at: number
  /** Absent when the caller declined recording. */
  recordingId?: string
  contacted: boolean
}

/** One agent's figures for the reporting week. */
export type AgentWeek = {
  agentId: string
  calls: number
  escalated: number
  ahtSeconds: number
  /** % resolved on the call in the three weeks before this one, oldest first. */
  fcrHistory: [number, number, number]
}

/** Reporting period on the Performa pages. */
export type PeriodKey = 'today' | 'week' | 'month'

/** A consent-gated call recording (GET /api/recordings); `id` is the call UUID. */
export type QaRecording = {
  id: string
  agent: string
  category: CallCategory
  verification: string
  at: number
  durationSeconds: number
  consentVersion: string
  retainUntil: number
}

export type RecordingTimelineEvent = {
  at: number
  code: string
  actorType: string
  detail: string | null
}

/** GET /api/calls/:uuid/recording plus the call: markers, consent proof and connection quality. */
export type RecordingDetail = {
  markers: RecordingMarker[]
  consentAt: number
  /** SHA-256 of the consent text the caller saw. */
  consentHash: string
  network: CallNetwork
}

/** What the backend records about a call's connection (CALL_EVENT trail and `candidateType`). */
export type CallNetwork = {
  path: 'DIRECT' | 'RELAY' | null
  mediaDrops: number
  signalingDrops: number
  reconnects: number
  /** RTT measured during the call; not stored by the backend yet (API v1.5), so it is left out. */
  rtt?: RttSample[]
}

/** One WebRTC round-trip-time reading, `second` from the start of the call. */
export type RttSample = { second: number; ms: number }
