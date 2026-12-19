import { useEffect, useId, useRef } from 'react'
import type { Resource } from '../../../hooks/useResource'
import { callEventLabel, humanize } from '../../../utilities/labels'
import { formatClock, timeOfDay } from '../../../utilities/time'
import type { RecordingTimelineEvent } from '../../../types'
import { Card, Heading, Pill, type PillTone } from '../../atoms'
import { ResourceNotice } from '../../molecules'

function badgeFor(code: string): PillTone {
  if (code.startsWith('RECORDING_') || ['FAILED', 'CALL_FAILED', 'VERIFICATION_FAILED', 'CARD_BLOCKED', 'FRAUD_REPORTED', 'REJECTED'].includes(code)) return 'red'
  if (['ANSWERED', 'CALL_ANSWERED', 'VERIFIED', 'ENDED', 'CALL_ENDED'].includes(code)) return 'good'
  if (['CREATED', 'CALL_QUEUED', 'RINGING', 'CALL_RINGING', 'MEDIA_CONNECTED', 'MEDIA_RECONNECTED', 'RECONNECTED', 'SIGNALING_RECONNECTED'].includes(code)) return 'teal'
  if (['MEDIA_DISCONNECTED', 'SIGNALING_DISCONNECTED', 'RING_TIMEOUT', 'MISSED', 'CALL_MISSED', 'CANCELLED', 'CALL_CANCELLED'].includes(code)) return 'orange'
  if (code === 'TICKET_CREATED') return 'purple'
  return 'soft'
}

const ACTOR_LABEL: Record<string, string> = {
  AGENT: 'Agent CS',
  CALLER: 'Nasabah',
  SYSTEM: 'Sistem',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
}

export function RecordingTimelineCard({ events, startedAt, durationSeconds, verified, playbackPosition, onSeek }: {
  events: Resource<RecordingTimelineEvent[]>
  startedAt: number
  durationSeconds: number
  verified: boolean
  playbackPosition: number | null
  onSeek: (second: number) => void
}) {
  const id = useId()
  const scrollArea = useRef<HTMLDivElement>(null)
  const activeRow = useRef<HTMLLIElement>(null)
  const allEvents = events.data ?? []
  const durationMs = durationSeconds * 1000
  const startedIndex = allEvents.findIndex((event) => event.code === 'RECORDING_STARTED')
  const stoppedIndex = allEvents.findIndex((event, index) => index > startedIndex && event.code === 'RECORDING_STOPPED' && event.at >= startedAt)
  const entries = allEvents.flatMap((event, index) => {
    // The recording lifecycle events mark the audio boundaries even when their log timestamps differ slightly.
    if (index === startedIndex) return [{ ...event, offset: 0, beforeRecording: false }]
    if (index === stoppedIndex) return [{ ...event, offset: durationMs, beforeRecording: false }]

    const offset = event.at - startedAt
    const beforeRecording = offset < 0 || (startedIndex >= 0 && index < startedIndex)
    // Successful verification is relevant to the recording, even when it happened before consent.
    if (event.code === 'VERIFIED' && beforeRecording) {
      return [{ ...event, offset: Math.min(0, offset), beforeRecording: true }]
    }
    const insideLifecycle = index > startedIndex && (stoppedIndex < 0 || index < stoppedIndex)
    return insideLifecycle && offset >= 0 && offset <= durationMs ? [{ ...event, offset, beforeRecording: false }] : []
  })
  const startIndex = entries.findIndex((event) => event.code === 'RECORDING_STARTED')
  let activeIndex = -1
  if (playbackPosition !== null) {
    activeIndex = entries.findLastIndex((event) => !event.beforeRecording && event.offset <= playbackPosition * 1000)
    if (startIndex >= 0 && (activeIndex < 0 || entries[activeIndex].offset <= entries[startIndex].offset)) activeIndex = startIndex
  }

  useEffect(() => {
    const container = scrollArea.current
    const row = activeRow.current
    if (activeIndex < 0 || !container || !row) return
    const visible = container.getBoundingClientRect()
    const bounds = row.getBoundingClientRect()
    if (bounds.top < visible.top) container.scrollTop += bounds.top - visible.top
    else if (bounds.bottom > visible.bottom) container.scrollTop += bounds.bottom - visible.bottom
  }, [activeIndex])

  return (
    <Card labelledBy={id} className="gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <Heading id={id} size="lg">Event timeline</Heading>
          <p className="mt-1 text-xs text-ink-soft">Klik event untuk menuju waktu rekaman.</p>
        </div>
        <p className="text-xs font-medium text-ink-soft">
          {playbackPosition === null ? 'Waktu dari awal rekaman' : `Posisi audio ${formatClock(playbackPosition)}`}
        </p>
      </div>
      <ResourceNotice resource={events} what="event timeline" />
      {verified && !events.loading && !entries.some((event) => event.code === 'VERIFIED') && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface p-3">
          <Pill tone="good" size="md">Terverifikasi</Pill>
          <p className="text-xs text-ink-soft">Status nasabah terverifikasi. Waktu verifikasi tidak tersedia di timeline.</p>
        </div>
      )}
      {events.data && (entries.length ? (
        <div ref={scrollArea} className="max-h-96 overflow-y-auto pr-2">
          <ol aria-label="Riwayat event panggilan" className="flex flex-col">
            {entries.map((event, index) => {
              const offset = event.offset
              const isStart = index === startIndex
              const isCurrent = index === activeIndex
              const emphasized = isCurrent || (isStart && playbackPosition !== null)
              return (
                <li key={`${event.code}-${event.at}-${index}`} ref={isCurrent ? activeRow : undefined} aria-current={isCurrent ? 'step' : undefined} className="relative ml-1.5 border-l-2 border-hairline pb-3 pl-4 last:border-transparent last:pb-0">
                  <span aria-hidden="true" className={`absolute -left-[7px] top-3.5 size-3 rounded-full border-2 ${emphasized ? 'border-orange bg-orange' : 'border-[#b5b5b5] bg-white'}`} />
                  <button type="button" onClick={() => onSeek(offset / 1000)} className={`grid w-full cursor-pointer grid-cols-1 items-start gap-x-3 rounded-xl p-2 text-left transition focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none sm:grid-cols-[minmax(0,1fr)_auto] ${isCurrent ? 'bg-[#fff1e6] ring-1 ring-orange/40' : 'hover:bg-surface'}`}>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span title={event.code}>
                          <Pill tone={badgeFor(event.code)} size="md">{callEventLabel(event.code)}</Pill>
                        </span>
                        <span className={`text-xs ${emphasized ? 'font-bold text-ink' : 'font-medium text-ink-soft'}`}>{ACTOR_LABEL[event.actorType] ?? humanize(event.actorType)}</span>
                        {isStart && <span className="text-xs font-bold text-[#b8541a]">Awal rekaman</span>}
                        {event.beforeRecording && <span className="text-xs font-medium text-ink-soft">Sebelum rekaman</span>}
                      </span>
                      {event.detail && <span className={`mt-1.5 block font-mono text-xs leading-5 break-words whitespace-pre-wrap ${emphasized ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{event.detail}</span>}
                    </span>
                    <time title={timeOfDay(event.at)} className={`pt-1.5 font-mono text-xs tabular-nums sm:justify-self-end ${emphasized || offset === 0 ? 'font-bold text-ink' : 'text-ink-soft'}`}>
                      {offset < 0 ? '-' : ''}{formatClock(Math.abs(offset) / 1000)}
                    </time>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      ) : (
        <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-ink-soft">
          Belum ada event untuk rekaman ini.
        </p>
      ))}
    </Card>
  )
}
