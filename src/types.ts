// Domain types for the Agent Console (see Features.md).

export type AgentStatus = 'available' | 'away' | 'offline'

export type CallCategory = 'BLOCK_CARD' | 'FRAUD_REPORT' | 'LOGIN_ISSUE' | 'GENERAL' | 'CARD_REPLACEMENT'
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
  maskedPhone: string
  queue: 'Darurat' | 'Standar'
  queuePosition: number
  /** Seconds already waited in the queue when the call starts ringing. */
  queueWaitSeconds: number
  complaint: string
  profile?: CustomerProfile
  cards: DebitCard[]
  openTicketIds: string[]
  /** Simulated Core Banking answers for guest verification. */
  coreBanking?: GuestAnswers
}

export type TimelineTone = 'orange' | 'teal' | 'red' | 'purple' | 'gray' | 'olive'

export type TimelineEvent = {
  at: number
  code: string
  detail: string
  tone: TimelineTone
}

export type VerifyAttempt = { ok: boolean; reason?: string }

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
  consent: 'pending' | 'agreed' | 'declined'
  consentAt?: number
  timeline: TimelineEvent[]
  attempts: VerifyAttempt[]
  verified: boolean
  cards: DebitCard[]
  lastBlock?: BlockResult
  fraudReported: boolean
  actionCardPushed: boolean
  notes: string
  notesSavedAt?: number
  ticketIds: string[]
}

export type CallRecord = {
  id: string
  at: number
  name: string
  detail: string
  mode: CallerMode
  category: CallCategory
  outcome: 'COMPLETED' | 'MISSED'
  verification: 'AUTHENTICATED' | 'VERIFIED' | 'FAILED' | 'UNVERIFIED'
  durationSeconds: number
  blockRef?: string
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
  notes: TicketNote[]
}
