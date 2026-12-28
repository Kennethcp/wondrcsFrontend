import { useReducer } from 'react'
import {
  ESCALATION_TICKETS,
  FLOOR,
  LOW_RATINGS,
  MAX_CALLBACK_ATTEMPTS,
  QUEUED_CALLS,
  RECOVERY_QUEUE,
  RECOVERY_TOTALS,
  SUPERVISOR,
  TICKET_SLA_HOURS,
  WATCH_ALERTS,
} from '../data/supervisorSample'
import type { EscalationTicket, FloorAgent, LowRating, QueuedCall, RecoveryItem, WatchAlert } from '../types'

/**
 * Supervisor Dashboard state: the live floor, fraud alerts, the recovery
 * queue, escalated tickets and low ratings.
 *
 * Everything starts from sample data and changes only in memory. Replace the
 * initial state with the wallboard SSE stream and each action with its REST call.
 */

type State = {
  floor: FloorAgent[]
  queue: QueuedCall[]
  alerts: WatchAlert[]
  recovery: RecoveryItem[]
  recovered: number
  tickets: EscalationTicket[]
  ticketSeq: number
  ratings: LowRating[]
}

type Action =
  | { type: 'forceOffline'; agentId: string; at: number }
  | { type: 'setAlertStatus'; id: string; status: WatchAlert['status'] }
  | { type: 'openInvestigation'; id: string; at: number }
  | { type: 'callBack'; id: string }
  | { type: 'resolveRecovery'; id: string }
  | { type: 'assignTicket'; id: string; agentId: string }
  | { type: 'contactRating'; id: string }

const initialState: State = {
  floor: FLOOR,
  queue: QUEUED_CALLS,
  alerts: WATCH_ALERTS,
  recovery: RECOVERY_QUEUE,
  recovered: RECOVERY_TOTALS.recovered,
  tickets: ESCALATION_TICKETS,
  ticketSeq: 241106,
  ratings: LOW_RATINGS,
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'forceOffline':
      return {
        ...state,
        floor: state.floor.map((a) =>
          a.id === action.agentId
            ? {
                ...a,
                status: 'OFFLINE',
                since: action.at,
                category: undefined,
                note: 'Dipaksa offline',
              }
            : a,
        ),
      }

    case 'setAlertStatus':
      return {
        ...state,
        alerts: state.alerts.map((a) => (a.id === action.id ? { ...a, status: action.status } : a)),
      }

    case 'openInvestigation': {
      const alert = state.alerts.find((a) => a.id === action.id)
      if (!alert || alert.investigationTicketId) return state
      const ticket: EscalationTicket = {
        id: `TCK-${state.ticketSeq}`,
        category: 'FRAUD_INVESTIGATION',
        subject: alert.summary,
        status: 'IN_PROGRESS',
        dueAt: action.at + TICKET_SLA_HOURS.FRAUD_INVESTIGATION * 3_600_000,
      }
      return {
        ...state,
        ticketSeq: state.ticketSeq + 1,
        tickets: [ticket, ...state.tickets],
        alerts: state.alerts.map((a) =>
          a.id === alert.id
            ? {
                ...a,
                investigationTicketId: ticket.id,
                status: a.status === 'NEW' ? 'REVIEWED' : a.status,
              }
            : a,
        ),
      }
    }

    case 'callBack':
      return {
        ...state,
        recovery: state.recovery.map((r) =>
          r.id === action.id && r.attempts < MAX_CALLBACK_ATTEMPTS
            ? {
                ...r,
                attempts: r.attempts + 1,
                assignee: r.assignee ?? SUPERVISOR.shortName,
              }
            : r,
        ),
      }

    case 'resolveRecovery':
      if (!state.recovery.some((r) => r.id === action.id)) return state
      return {
        ...state,
        recovery: state.recovery.filter((r) => r.id !== action.id),
        recovered: state.recovered + 1,
      }

    case 'assignTicket':
      return {
        ...state,
        tickets: state.tickets.map((t) => (t.id === action.id ? { ...t, assigneeId: action.agentId } : t)),
      }

    case 'contactRating':
      return {
        ...state,
        ratings: state.ratings.map((r) => (r.id === action.id ? { ...r, contacted: true } : r)),
      }
  }
}

export function useSupervisorDashboard() {
  const [state, dispatch] = useReducer(reducer, initialState)

  const actions = {
    forceOffline: (agentId: string) => dispatch({ type: 'forceOffline', agentId, at: Date.now() }),
    markAlertReviewed: (id: string) => dispatch({ type: 'setAlertStatus', id, status: 'REVIEWED' }),
    closeAlert: (id: string) => dispatch({ type: 'setAlertStatus', id, status: 'CLOSED' }),
    openInvestigation: (id: string) => dispatch({ type: 'openInvestigation', id, at: Date.now() }),
    callBack: (id: string) => dispatch({ type: 'callBack', id }),
    resolveRecovery: (id: string) => dispatch({ type: 'resolveRecovery', id }),
    assignTicket: (id: string, agentId: string) => dispatch({ type: 'assignTicket', id, agentId }),
    contactRating: (id: string) => dispatch({ type: 'contactRating', id }),
  }

  return { state, actions }
}

export type SupervisorState = ReturnType<typeof useSupervisorDashboard>['state']
export type SupervisorActions = ReturnType<typeof useSupervisorDashboard>['actions']
