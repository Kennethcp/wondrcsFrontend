import { useId } from 'react'
import { Link, useLocation } from 'react-router'
import { toCallRecord } from '../../../api/mappers'
import { getCall, getCallEvents, getRecording, getStaff } from '../../../api/endpoints'
import { ApiError, UserFacingError } from '../../../api/http'
import { useResource } from '../../../hooks/useResource'
import { useCallLocationsStore } from '../../../stores/callLocationsStore'
import { timeline } from '../../../utilities/api/staffApi'
import { isRecordingAvailable } from '../../../utilities/audio/recordings'
import { supervisorRoutes } from '../../../utilities/routing/workspaceRoutes'
import { CALL_OUTCOME } from '../../../utilities/tones'
import type { CallHistoryAgent, CallRecord } from '../../../types'
import { callDurationLabel } from '../../../utilities/agentHistory'
import { longDate } from '../../../utilities/date'
import { CALLER_MODE_LABEL, categoryLabel, verificationLabel } from '../../../utilities/labels'
import { timeOfDay } from '../../../utilities/time'
import { Button, Pill } from '../../atoms'
import { DataItem, LocationDetails, Modal, ResourceNotice, Timeline } from '../../molecules'

const ENDED_BY = { AGENT: 'Agent CS', CALLER: 'Nasabah', SYSTEM: 'Sistem' }

function dateTime(value: string | null) {
  if (!value) return '—'
  const at = Date.parse(value)
  return `${longDate(at)}, ${timeOfDay(at)}`
}

function RelatedRecording({ callId }: { callId: string }) {
  const { state, search } = useLocation()
  const recording = useResource(`history-recording:${callId}`, async (signal) => {
    try {
      const result = await getRecording(callId, signal)
      if (result.recording.callUuid !== callId) throw new UserFacingError('Rekaman tidak cocok dengan panggilan ini.')
      return isRecordingAvailable(result.recording)
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 410)) return false
      throw error
    }
  })
  const recordingSearch = new URLSearchParams(typeof state?.recordingSearch === 'string' ? state.recordingSearch : '')
  recordingSearch.set('callUuid', callId)
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline px-4 py-3" aria-label="Rekaman terkait">
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold">Rekaman terkait</h3>
        <ResourceNotice resource={recording} what="ketersediaan rekaman" layout="compact" />
        {recording.data === false && <p className="mt-1 text-xs text-ink-soft">Rekaman panggilan tidak tersedia.</p>}
      </div>
      {recording.data && (
        <Link
          to={{ pathname: supervisorRoutes['QA & Rekaman'], search: `?${recordingSearch}` }}
          state={{ historySearch: search }}
          className="inline-flex h-9.5 items-center rounded-full border border-hairline px-4 text-[13px] font-bold text-[#c2540a] hover:bg-surface focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
        >
          Lihat rekaman
        </Link>
      )}
    </section>
  )
}

/** The map when this browser received the location; otherwise why a shared location cannot be shown. */
function SharedLocation({ callId, own, shared }: { callId: string; own: boolean; shared: boolean }) {
  const saved = useCallLocationsStore((state) => state.locations[callId])
  const location = own ? saved : undefined
  if (!location && !shared) return null
  return (
    <section className="flex flex-col gap-4 border-t border-hairline pt-6" aria-label="Lokasi nasabah">
      <h3 className="text-base font-bold">Lokasi nasabah</h3>
      {location
        ? <LocationDetails location={location} />
        : <p className="text-sm text-ink-soft">{own
          ? 'Nasabah membagikan lokasi, tetapi titiknya sudah tidak tersimpan di browser ini.'
          : 'Nasabah membagikan lokasi. Titiknya hanya dapat dilihat oleh Agent yang menjawab panggilan.'}</p>}
    </section>
  )
}

export function CallHistoryDetail({ callId, call: knownCall, agents, agentId, onClose }: { callId: string; call?: CallRecord; agents?: readonly CallHistoryAgent[]; agentId?: number; onClose: () => void }) {
  const id = useId()
  const detail = useResource(`history-detail:${callId}`, async (signal) => {
    const result = await getCall(callId, signal)
    if (agentId !== undefined && result.agentId !== agentId) throw new UserFacingError('Panggilan ini tidak termasuk riwayat Anda.')
    return result
  })
  const mayLoadEvents = agentId === undefined || knownCall !== undefined || detail.data !== undefined
  const events = useResource(mayLoadEvents ? `history-events:${callId}` : null, async (signal) => {
    const result = await getCallEvents(callId, signal)
    return result.map(timeline).sort((a, b) => a.at - b.at)
  })
  const assignedId = detail.data?.agentId
  const knownAgent = agents?.find((agent) => agent.id === String(assignedId))
  const assigned = useResource(agents && assignedId != null && !knownAgent && !knownCall?.agent ? `history-detail-agent:${assignedId}` : null, (signal) => getStaff(assignedId!, signal))
  const fetchedCall = detail.data ? toCallRecord(detail.data) : undefined
  if (fetchedCall && agents) {
    fetchedCall.agent = assignedId == null ? null : knownAgent ?? { id: String(assignedId), name: assigned.data?.fullName ?? `Agent #${assignedId}` }
  }
  const call = knownCall ?? fetchedCall
  const result = call ? CALL_OUTCOME[call.outcome] : undefined

  return (
    <Modal open onClose={onClose} labelledBy={id} className="max-w-3xl">
      <div className="relative flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="min-w-0">
            <h2 id={id} className="text-xl font-bold">Detail panggilan</h2>
            <p className="mt-1 break-all font-mono text-xs text-ink-soft">{callId}</p>
          </div>
          <Button onClick={onClose} data-autofocus size="sm">Tutup</Button>
        </div>

        {/* Only the content scrolls. The right and bottom margins keep the scrollbar clear of the rounded corners. */}
        <div
          role="region"
          aria-label="Isi detail panggilan"
          tabIndex={0}
          className="mr-2 mb-4 min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain rounded-lg pt-5 pr-3 pb-6 pl-5 [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none focus-visible:ring-inset sm:pr-5 sm:pl-7"
        >
          {call && result && <div className="rounded-2xl bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold">{call.name}</p>
                <p className="mt-1 text-xs text-ink-soft">{call.detail}</p>
              </div>
              <Pill tone={result.tone} dot>{result.label}</Pill>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-hairline pt-4 sm:grid-cols-3 [&_dd]:whitespace-normal [&_dd]:break-words">
              {call.agent !== undefined && <DataItem label="Agent CS" value={call.agent?.name ?? 'Belum ditugaskan'} />}
              <DataItem label="Tanggal" value={longDate(call.at)} />
              <DataItem label="Waktu" value={timeOfDay(call.at)} />
              <DataItem label="Durasi" value={callDurationLabel(call)} />
              <DataItem label="Mode penelepon" value={CALLER_MODE_LABEL[call.mode]} />
              <DataItem label="Kategori" value={categoryLabel(call.category)} />
              <DataItem label="Verifikasi" value={verificationLabel(call.verification)} />
            </dl>
          </div>}

          {agents !== undefined && agentId === undefined && <RelatedRecording callId={callId} />}

          <section className="flex flex-col gap-4" aria-label="Informasi panggilan">
            <h3 className="text-base font-bold">Informasi panggilan</h3>
            <ResourceNotice resource={detail} what="detail panggilan" />
            {detail.data && (
              <>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&_dd]:whitespace-normal [&_dd]:break-words">
                  <DataItem label="Masuk antrean" value={dateTime(detail.data.queuedAt)} />
                  <DataItem label="Dijawab" value={dateTime(detail.data.answeredAt)} />
                  <DataItem label="Berakhir" value={dateTime(detail.data.endedAt)} />
                  <DataItem label="Diakhiri oleh" value={detail.data.endedBy ? ENDED_BY[detail.data.endedBy] : '—'} />
                  <DataItem label="Waktu verifikasi" value={dateTime(detail.data.verifiedAt)} />
                  <DataItem label="Percobaan verifikasi gagal" value={detail.data.failedVerifications} />
                </dl>
                <div className="rounded-2xl bg-surface p-4">
                  <h4 className="text-sm font-bold">Catatan Agent</h4>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-soft">{detail.data.agentNotes?.trim() || 'Belum ada catatan.'}</p>
                </div>
              </>
            )}
          </section>

          <SharedLocation callId={callId} own={agentId !== undefined} shared={events.data?.some((event) => event.code === 'LOCATION_SHARED') ?? false} />

          {mayLoadEvents && <section className="flex flex-col gap-4 border-t border-hairline pt-6" aria-label="Timeline panggilan">
            <h3 className="text-base font-bold">Timeline panggilan</h3>
            <ResourceNotice resource={events} what="timeline panggilan" />
            {events.data && (events.data.length
              ? <Timeline events={events.data} label="Riwayat event panggilan" />
              : <p className="text-sm text-ink-soft">Belum ada event panggilan.</p>)}
          </section>}
        </div>
        {/* Fades the last visible line instead of cutting it; right-6 leaves the scrollbar uncovered. */}
        <div aria-hidden="true" className="pointer-events-none absolute right-6 bottom-4 left-5 h-8 bg-linear-to-t from-white to-transparent sm:left-7" />
      </div>
    </Modal>
  )
}
