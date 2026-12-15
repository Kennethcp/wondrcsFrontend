// Response shapes of the wondr Care backend (wondr-call-cs-backend › docs/api-contract.md).
// Field names follow the backend exactly; src/api/mappers.ts turns them into the UI's types.

export type ApiPage<T> = { items: T[]; page: number; pageSize: number; total: number }

export type ApiStaffRole = 'AGENT' | 'SUPERVISOR' | 'ADMIN'
export type ApiAvailability = 'OFFLINE' | 'AVAILABLE' | 'BUSY' | 'WRAP_UP' | 'AWAY'
export type ApiCallerType = 'AUTHENTICATED' | 'GUEST'
export type ApiCallReason = 'GENERAL' | 'LOGIN_ISSUE' | 'BLOCK_CARD' | 'FRAUD_REPORT'
export type ApiCallStatus = 'QUEUED' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | 'CANCELLED' | 'FAILED'
export type ApiVerificationStatus = 'LOGGED_IN' | 'UNVERIFIED' | 'VERIFIED' | 'FAILED'
export type ApiTicketStatus = 'CREATED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'COMPLETED' | 'CANCELLED'
export type ApiTicketCategory = 'LOGIN_ISSUE' | 'CARD_REPLACEMENT' | 'FRAUD_INVESTIGATION' | 'TRANSACTION_DISPUTE' | 'GENERAL'
export type ApiTicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
export type ApiTicketEventType = 'CREATED' | 'ASSIGNED' | 'STATUS_CHANGED' | 'PUBLIC_UPDATE' | 'INTERNAL_NOTE' | 'CUSTOMER_REPLY'

export type ApiStaff = {
  id: number
  fullName: string
  email: string
  role: ApiStaffRole
  isActive: boolean
  lastLoginAt: string | null
  agent: { employeeCode: string; availability: ApiAvailability; statusChangedAt: string } | null
}

export type ApiStaffSession = { token: string; tokenType: 'Bearer'; expiresAt: string; staff: ApiStaff }

export type ApiStaffCall = {
  uuid: string
  callerType: ApiCallerType
  customerId: number | null
  deviceId: string
  guestName: string | null
  guestPhone: string | null
  callReason: ApiCallReason
  verificationStatus: ApiVerificationStatus
  failedVerifications: number
  verifiedBy: number | null
  verifiedAt: string | null
  agentId: number | null
  status: ApiCallStatus
  queuedAt: string
  answeredAt: string | null
  endedAt: string | null
  durationSec: number | null
  endedBy: 'CALLER' | 'AGENT' | 'SYSTEM' | null
  agentNotes: string | null
  candidateType: 'DIRECT' | 'RELAY' | null
}

export type ApiStaffTicket = {
  ticketNumber: string
  subject: string
  category: ApiTicketCategory
  priority: ApiTicketPriority
  status: ApiTicketStatus
  callUuid: string | null
  customer: { cif: string; fullName: string } | null
  contactPhone: string | null
  createdBy: number | null
  assignedTo: { id: number; fullName: string } | null
  resolutionNotes: string | null
  slaDueAt: string
  overdue: boolean
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ApiStaffTicketEvent = {
  type: ApiTicketEventType
  fromStatus: ApiTicketStatus | null
  toStatus: ApiTicketStatus | null
  actorType: 'SYSTEM' | 'CALLER' | 'AGENT' | 'SUPERVISOR' | 'ADMIN'
  actorId: number | null
  actorName: string | null
  isPublic: boolean
  message: string | null
  occurredAt: string
}

export type ApiStaffTicketDetail = ApiStaffTicket & { description: string; events: ApiStaffTicketEvent[] }

export type ApiRosterEntry = {
  id: number
  fullName: string
  employeeCode: string
  availability: ApiAvailability
  statusChangedAt: string
  currentCallUuid: string | null
}

export type ApiDashboardSnapshot = {
  queue: {
    emergency: number
    standard: number
    averageWaitSec: number
    longestWaitSec: number
    emergencySlaBreached: boolean
    calls: {
      uuid: string
      position: number
      callReason: ApiCallReason
      priority: 'EMERGENCY' | 'STANDARD'
      callerType: ApiCallerType
      waitSec: number
      status: 'QUEUED'
    }[]
  }
  activeCalls: number
  today: {
    total: number
    ended: number
    missed: number
    cancelled: number
    failed: number
    abandonedRatePct: number
    averageHandleSec: number | null
    averageAnswerSec: { emergency: number | null; standard: number | null }
  }
  agents: { counts: Record<ApiAvailability, number>; roster: ApiRosterEntry[] }
  tickets: { open: number; overdue: number; unassigned: number }
  generatedAt: string
}

export type ApiCallbackItem = {
  uuid: string
  status: 'MISSED' | 'FAILED'
  callReason: ApiCallReason
  callerName: string | null
  callbackPhone: string | null
  cif: string | null
  endedAt: string
  ticketNumber: string | null
}

// ── Calls in progress (docs/openapi.yaml v1.5, docs/realtime-api.md) ───────

export type ApiCallEventType =
  | 'CREATED'
  | 'RINGING'
  | 'REJECTED'
  | 'RING_TIMEOUT'
  | 'ANSWERED'
  | 'RECONNECTED'
  | 'ENDED'
  | 'CANCELLED'
  | 'MISSED'
  | 'FAILED'
  | 'VERIFIED'
  | 'VERIFICATION_FAILED'
  | 'CARD_BLOCKED'
  | 'FRAUD_REPORTED'
  | 'MEDIA_CONNECTED'
  | 'MEDIA_DISCONNECTED'
  | 'MEDIA_RECONNECTED'
  | 'SIGNALING_DISCONNECTED'
  | 'SIGNALING_RECONNECTED'
  | 'RECORDING_CONSENT_GIVEN'
  | 'RECORDING_CONSENT_DECLINED'
  | 'RECORDING_STARTED'
  | 'RECORDING_STOPPED'
  | 'TICKET_CREATED'

export type ApiCallEvent = {
  type: ApiCallEventType
  actorType: 'SYSTEM' | 'CALLER' | 'AGENT' | 'SUPERVISOR' | 'ADMIN'
  actorId: number | null
  detail: string | null
  occurredAt: string
}

export type ApiIceServer = { urls: string | string[]; username?: string; credential?: string }

export type ApiRealtimeSession = {
  callToken: string
  expiresAt: string
  signalingPath: string
  iceServers: ApiIceServer[]
  iceExpiresAt: string
  reconnect: { graceSec: number; retryDelaysMs: number[] }
}

export type ApiAnswerCallResponse = ApiStaffCall & { session: ApiRealtimeSession }

export type ApiTurnCredentials = { iceServers: ApiIceServer[]; iceExpiresAt: string }

export type ApiCallContext = { txRef?: string; txType?: string; txStatus?: string; cardLast4?: string }

/** Agent socket `incoming_call`. */
export type ApiIncomingCall = {
  call: ApiStaffCall
  context: ApiCallContext | null
  priority: boolean
  customer: { cif: string; fullName: string; phone: string | null } | null
  ringExpiresAt: string
}

export type ApiCard = { id: number; cardType: string; maskedNumber: string; status: string; maskedAccountNumber: string }
export type ApiCardBlockReason = 'LOST' | 'STOLEN' | 'FRAUD' | 'OTHER'
export type ApiCardBlocked = { cardId: number; blockRef: string; blockedAt: string }

export type ApiVerification = { match: boolean; verificationStatus: ApiVerificationStatus; attemptsLeft: number }

export type ApiCustomer = { id: number; cif: string; fullName: string; phone: string | null; hasWondrAccount: boolean }

// ── Call recordings (QA) ───────────────────────────────────────────────────

export type ApiRecording = {
  callUuid: string
  agentId: number | null
  agentName: string | null
  callReason: ApiCallReason
  verificationStatus: ApiVerificationStatus
  consentTextVersion: string
  mimeType: string
  sizeBytes: number
  durationSec: number
  startedAt: string
  stoppedAt: string
  retainUntil: string
  purgedAt: string | null
}

export type ApiRecordingDetail = {
  recording: ApiRecording
  consent: { textVersion: string; textHash: string; decidedAt: string }
  timeline: { type: string; actorType: string; offsetSec: number; detail: string | null }[]
}

/** Relative URL of the audio route with a short-lived `?token=`. */
export type ApiPlaybackUrl = { url: string; expiresAt: string }

/** SSE `alert` on /api/dashboard/stream. */
export type ApiDashboardAlert = { kind: 'VERIFICATION_FAILED' | 'FRAUD_REPORTED'; callUuid: string; agentId: number | null; at: string }
