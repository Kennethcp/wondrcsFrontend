import { useId } from 'react'
import { getCall, getCallEvents } from '../../../api/endpoints'
import { useResource } from '../../../hooks/useResource'
import { timeline } from '../../../lib/staffApi'
import { CALL_OUTCOME } from '../../../lib/tones'
import type { CallRecord } from '../../../types'
import { callDurationLabel } from '../../../utilities/agentHistory'
import { longDate } from '../../../utilities/date'
import { CALLER_MODE_LABEL, categoryLabel, verificationLabel } from '../../../utilities/labels'
import { timeOfDay } from '../../../utilities/time'
import { Button, Pill } from '../../atoms'
import { DataItem, Modal, ResourceNotice, Timeline } from '../../molecules'

const ENDED_BY = { AGENT: 'Agent CS', CALLER: 'Nasabah', SYSTEM: 'Sistem' }

function dateTime(value: string | null) {
  if (!value) return '—'
  const at = Date.parse(value)
  return `${longDate(at)}, ${timeOfDay(at)}`
}

export function CallHistoryDetail({ call, onClose }: { call: CallRecord; onClose: () => void }) {
  const id = useId()
  const detail = useResource(`history-detail:${call.id}`, (signal) => getCall(call.id, signal))
  const events = useResource(`history-events:${call.id}`, async (signal) => {
    const result = await getCallEvents(call.id, signal)
    return result.map(timeline).sort((a, b) => a.at - b.at)
  })
  const result = CALL_OUTCOME[call.outcome]

  return (
    <Modal open onClose={onClose} labelledBy={id} className="max-w-3xl">
      <div className="max-h-[85dvh] overflow-y-auto p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-5">
          <div className="min-w-0">
            <h2 id={id} className="text-xl font-bold">Detail panggilan</h2>
            <p className="mt-1 break-all font-mono text-xs text-ink-soft">{call.id}</p>
          </div>
          <Button onClick={onClose} data-autofocus size="sm">Tutup</Button>
        </div>

        <div className="mt-5 rounded-2xl bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold">{call.name}</p>
              <p className="mt-1 text-xs text-ink-soft">{call.detail}</p>
            </div>
            <Pill tone={result.tone} dot>{result.label}</Pill>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-hairline pt-4 sm:grid-cols-3">
            {call.agent !== undefined && <DataItem label="Agent CS" value={call.agent?.name ?? 'Belum ditugaskan'} />}
            <DataItem label="Tanggal" value={longDate(call.at)} />
            <DataItem label="Waktu" value={timeOfDay(call.at)} />
            <DataItem label="Durasi" value={callDurationLabel(call)} />
            <DataItem label="Mode penelepon" value={CALLER_MODE_LABEL[call.mode]} />
            <DataItem label="Kategori" value={categoryLabel(call.category)} />
            <DataItem label="Verifikasi" value={verificationLabel(call.verification)} />
          </dl>
        </div>

        <section className="mt-6 flex flex-col gap-4" aria-label="Informasi panggilan">
          <h3 className="text-base font-bold">Informasi panggilan</h3>
          <ResourceNotice resource={detail} what="detail panggilan" />
          {detail.data && (
            <>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

        <section className="mt-6 flex flex-col gap-4 border-t border-hairline pt-5" aria-label="Timeline panggilan">
          <h3 className="text-base font-bold">Timeline panggilan</h3>
          <ResourceNotice resource={events} what="timeline panggilan" />
          {events.data && (events.data.length
            ? <Timeline events={events.data} label="Riwayat event panggilan" />
            : <p className="text-sm text-ink-soft">Belum ada event panggilan.</p>)}
        </section>
      </div>
    </Modal>
  )
}
