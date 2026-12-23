import { getMyPerformance, getTeamPerformance } from '../api/endpoints'
import type { ApiPerformanceReport, ApiTeamPerformanceReport } from '../api/types'
import type { PeriodKey } from '../types'
import { compactDate } from '../utilities/date'
import { useResource } from './useResource'

type Reports = { AGENT: ApiPerformanceReport; TEAM: ApiTeamPerformanceReport }

const LOAD: { [S in keyof Reports]: (period: PeriodKey, signal: AbortSignal) => Promise<Reports[S]> } = {
  AGENT: getMyPerformance,
  TEAM: getTeamPerformance,
}

/** The backend's report for the active period: the signed-in agent's own calls, or the whole team's. */
export function usePerformanceData<S extends keyof Reports>(scope: S, active: boolean, period: PeriodKey, now: number) {
  const key = active ? `performance:${scope}:${compactDate(now)}:${period}` : null
  return useResource<Reports[S]>(key, (signal) => LOAD[scope](period, signal))
}
