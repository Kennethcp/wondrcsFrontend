// Response shapes of the wondr Care backend (wondr-call-cs-backend › docs/api-contract.md).
// Field names follow the backend exactly; src/api/mappers.ts turns them into the UI's types.

export type ApiPage<T> = { items: T[]; page: number; pageSize: number; total: number }

export type ApiStaffRole = 'AGENT' | 'SUPERVISOR' | 'ADMIN'
export type ApiAvailability = 'OFFLINE' | 'AVAILABLE' | 'BUSY' | 'WRAP_UP' | 'AWAY'
export type ApiCallerType = 'AUTHENTICATED' | 'GUEST'
export type ApiCallReason = 'GENERAL' | 'LOGIN_ISSUE' | 'BLOCK_CARD' | 'FRAUD_REPORT' | 'FAILED_TRANSACTION'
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

export type ApiStaffSession = {
  token: string
  tokenType: 'Bearer'
  expiresAt: string
  refreshToken: string
  refreshExpiresAt: string
  staff: ApiStaff
}

export type ApiStaffCall = {
  uuid: string
  callerType: ApiCallerType
  customerId: number | null
  /** Who the caller is, once known: logged in, or a guest after verification. */
  customer?: { fullName: string; phone: string | null; cif: string } | null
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

export type ApiCallEvent = {
  type: string
  actorType: string
  detail: string | null
  occurredAt: string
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

/** Handled calls: `resolved` on the call, or `withTicket` (cancelled tickets do not count). They add up to `calls`. */
export type ApiCallCounts = { calls: number; resolved: number; withTicket: number }
export type ApiCallTotals = ApiCallCounts & { averageHandleSec: number | null }
export type ApiCallCountsFrom = ApiCallCounts & { from: string }

/** ENDED calls of one Asia/Jakarta day, week (from Monday) or month, up to `to`. */
export type ApiPerformanceReport = {
  period: 'today' | 'week' | 'month'
  from: string
  /** When the report was made. */
  to: string
  totals: ApiCallTotals
  /** The same elapsed span of the period before. */
  previous: ApiCallTotals & { from: string; to: string }
  /** Per hour (today), day (week) or 7 days from the 1st (month), up to `to`; empty ones included. */
  volume: ApiCallCountsFrom[]
  /** The last four periods, oldest first; the last one is this period so far. */
  trend: ApiCallCountsFrom[]
  /** Highest ticket share first. */
  categories: (ApiCallCounts & { callReason: ApiCallReason })[]
}

export type ApiTeamPerformanceReport = ApiPerformanceReport & {
  /** Everyone who handled a call this period. */
  agents: (ApiCallTotals & { id: number; fullName: string; employeeCode: string; trend: ApiCallCountsFrom[] })[]
}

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
