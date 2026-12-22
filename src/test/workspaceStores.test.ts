import { afterEach, beforeEach, expect, it } from 'vitest'
import { createAgentWorkspaceStore } from '../stores/agentWorkspaceStore'
import { useAudioLevelsStore } from '../stores/audioLevelsStore'
import { useWorkspacePreferencesStore } from '../stores/workspacePreferencesStore'
import { call } from './callFixture'
import type { Session } from '../utilities/api/staffApi'

const member: Session['staff'] = { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null }

beforeEach(() => {
  localStorage.clear()
  useAudioLevelsStore.getState().reset()
  useWorkspacePreferencesStore.getState().setReportPeriod('AGENT', 'week')
  useWorkspacePreferencesStore.getState().setReportPeriod('SUPERVISOR', 'week')
})

afterEach(() => {
  useAudioLevelsStore.getState().reset()
  useWorkspacePreferencesStore.getState().setReportPeriod('AGENT', 'week')
  useWorkspacePreferencesStore.getState().setReportPeriod('SUPERVISOR', 'week')
  localStorage.clear()
})

it('memperbarui panggilan melalui Immer tanpa mutasi dan mengisolasi tiap workspace', () => {
  const first = createAgentWorkspaceStore(member)
  const second = createAgentWorkspaceStore({ ...member, id: 2 })
  first.getState().setCall({ ...call, caller: { ...call.caller } })
  const previous = first.getState().call!
  first.getState().patchCall(call.uuid, { notes: 'Catatan baru' })
  first.getState().patchCall('panggilan-lain', { notes: 'Abaikan' })
  expect(first.getState().call?.notes).toBe('Catatan baru')
  expect(previous.notes).toBe('')
  expect(first.getState().call?.caller).toBe(previous.caller)
  expect(second.getState().call).toBeNull()
  first.getState().patchCall(call.uuid, { phase: 'wrapUp' })
  first.getState().setAgent('AVAILABLE', new Date().toISOString())
  expect(first.getState().call).toBeNull()
})

it('mempertahankan peluruhan audio dan mengabaikan pembaruan identik', () => {
  const store = useAudioLevelsStore
  store.getState().push(100, 50)
  store.getState().push(0, 0)
  expect(store.getState().levels).toEqual({ agent: 80, customer: 40 })
  const current = store.getState().levels
  store.getState().push(80, 40)
  expect(store.getState().levels).toBe(current)
})

it('menyimpan hanya preferensi periode laporan yang terpisah menurut role', async () => {
  const store = useWorkspacePreferencesStore
  store.getState().setReportPeriod('AGENT', 'today')
  store.getState().setReportPeriod('SUPERVISOR', 'month')
  expect(JSON.parse(localStorage.getItem('callcs.workspace-preferences')!).state).toEqual({ reportPeriod: { AGENT: 'today', SUPERVISOR: 'month' } })
  localStorage.setItem('callcs.workspace-preferences', JSON.stringify({ state: { reportPeriod: { AGENT: 'invalid', SUPERVISOR: 'month' } }, version: 0 }))
  await store.persist.rehydrate()
  expect(store.getState().reportPeriod).toEqual({ AGENT: 'week', SUPERVISOR: 'month' })
})
