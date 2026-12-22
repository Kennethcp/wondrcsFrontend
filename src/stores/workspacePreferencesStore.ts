import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { PeriodKey } from '../types'

type ReportingRole = 'AGENT' | 'SUPERVISOR'
type ReportingPeriods = Record<ReportingRole, PeriodKey>

type WorkspacePreferences = {
  reportPeriod: ReportingPeriods
  setReportPeriod: (role: ReportingRole, period: PeriodKey) => void
}

const DEFAULT_PERIODS: ReportingPeriods = { AGENT: 'week', SUPERVISOR: 'week' }

function validPeriod(value: unknown): value is PeriodKey {
  return value === 'today' || value === 'week' || value === 'month'
}

/** Only non-sensitive display preferences are persisted. */
export const useWorkspacePreferencesStore = create<WorkspacePreferences>()(persist(
  immer((set) => ({
    reportPeriod: { ...DEFAULT_PERIODS },
    setReportPeriod: (role, period) => set((draft) => { draft.reportPeriod[role] = period }),
  })),
  {
    name: 'callcs.workspace-preferences',
    partialize: (state) => ({ reportPeriod: state.reportPeriod }),
    merge: (persisted, current) => {
      const saved = (persisted as Partial<WorkspacePreferences> | undefined)?.reportPeriod
      return {
        ...current,
        reportPeriod: {
          AGENT: validPeriod(saved?.AGENT) ? saved.AGENT : DEFAULT_PERIODS.AGENT,
          SUPERVISOR: validPeriod(saved?.SUPERVISOR) ? saved.SUPERVISOR : DEFAULT_PERIODS.SUPERVISOR,
        },
      }
    },
  },
))
