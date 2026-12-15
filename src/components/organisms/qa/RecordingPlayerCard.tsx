import { useId, useRef, useState } from 'react'
import { dayMonth, formatClock, hourMinute, timeOfDay } from '../../../lib/time'
import type { Recording, RecordingDetail, TimelineTone } from '../../../types'
import { Card, PauseIcon, Pill, PlayIcon } from '../../atoms'
import { ChipGroup } from '../../molecules'

const SPEEDS = [
  { value: '0.5', label: '0.5x' },
  { value: '1', label: '1x' },
  { value: '1.5', label: '1.5x' },
] as const

const MARKER: Record<TimelineTone, string> = {
  teal: 'bg-teal',
  red: 'bg-[#e5484d]',
  purple: 'bg-purple',
  orange: 'bg-orange',
  gray: 'bg-ink-soft',
  olive: 'bg-[#6b7410]',
}

/** A playback link issued by the backend (audited as ISSUED; streaming is audited as STREAMED). */
export type PlaybackLink = { src: string; issuedAt: number; expiresAt: number }

/** True while the link has more than 10 s left. */
const stillValid = (link: PlaybackLink | null): link is PlaybackLink => link !== null && link.expiresAt - Date.now() > 10_000

/**
 * Consent-verified recording: real audio from the backend, event markers from the
 * call's timeline and speed control. The playback link is requested on the first
 * "play" (every link is written to the access trail). Remount (key) per recording.
 */
export function RecordingPlayerCard({
  recording,
  detail,
  requestLink,
  onError,
}: {
  recording: Recording
  detail: RecordingDetail | undefined
  /** GET /api/calls/:uuid/recording-url; resolves null when refused. */
  requestLink: () => Promise<PlaybackLink | null>
  onError: (message: string) => void
}) {
  const id = useId()
  const audio = useRef<HTMLAudioElement>(null)
  const [link, setLink] = useState<PlaybackLink | null>(null)
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [speed, setSpeed] = useState(1)

  const total = recording.durationSeconds || 1
  const progress = Math.min(1, position / total)
  const duration = formatClock(recording.durationSeconds)

  /** A valid link (a new one once the previous expired). */
  const ensureLink = async () => {
    if (stillValid(link)) return link
    setLoading(true)
    const fresh = await requestLink()
    setLoading(false)
    if (fresh) setLink(fresh)
    return fresh
  }

  const play = async (from?: number) => {
    const el = audio.current
    if (!el) return
    const current = await ensureLink()
    if (!current) return
    if (el.getAttribute('src') !== current.src) el.src = current.src
    if (from !== undefined) el.currentTime = from
    el.playbackRate = speed
    try {
      await el.play()
    } catch {
      onError('Audio rekaman tidak bisa diputar')
    }
  }

  const toggle = () => {
    if (playing) audio.current?.pause()
    else void play()
  }

  const seek = (second: number) => {
    setPosition(second)
    if (audio.current?.getAttribute('src')) audio.current.currentTime = second
  }

  return (
    <Card labelledBy={id} className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={id} className="text-lg leading-6 font-bold">
            Rekaman panggilan
          </h2>
          <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">
            {recording.category} · {recording.agent} · {dayMonth(recording.at)} {hourMinute(recording.at)} · {duration}
          </p>
        </div>
        <Pill tone="teal" dot size="md">
          Consent {recording.consentVersion}
          {detail ? ` · ${timeOfDay(detail.consentAt)}` : ''}
        </Pill>
      </div>

      <audio
        ref={audio}
        preload="none"
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          // The token may have expired: the next "play" asks for a new link.
          setLink(null)
        }}
        className="hidden"
      />

      <div className="relative h-14 rounded-[18px] bg-surface px-5">
        <div aria-hidden="true" className="absolute inset-x-5 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-[#d9d9d9]">
          <div className="h-full rounded-full bg-orange" style={{ width: `${progress * 100}%` }} />
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 w-0.5 rounded-full bg-ink"
          style={{ left: `calc(20px + (100% - 40px) * ${progress})` }}
        />
        <input
          type="range"
          min={0}
          max={recording.durationSeconds}
          step={1}
          value={Math.round(position)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Posisi pemutaran"
          aria-valuetext={`${formatClock(position)} dari ${duration}`}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {detail && detail.markers.length > 0 && (
        <ul aria-label="Penanda event" className="relative -mt-1 h-5">
          {detail.markers.map((m) => (
            <li key={`${m.label}-${m.second}`} className="absolute" style={{ left: `calc(20px + (100% - 40px) * ${m.second / total})` }}>
              <button
                type="button"
                onClick={() => void play(m.second)}
                className="flex -translate-x-1.25 items-center gap-1 rounded-full pr-1 text-xs leading-4.5 font-semibold whitespace-nowrap text-ink-soft hover:text-ink"
              >
                <span aria-hidden="true" className={`size-2.5 rounded-full ${MARKER[m.tone]}`} />
                {m.label}
                <span className="sr-only"> pada {formatClock(m.second)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          disabled={loading}
          aria-label={playing ? 'Jeda' : 'Putar'}
          className="grid size-14 place-items-center rounded-full bg-orange transition hover:brightness-95 focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none disabled:opacity-60"
        >
          {playing ? <PauseIcon className="size-6" /> : <PlayIcon className="size-6" />}
        </button>
        <p className="text-[15px] leading-5.5 font-bold tabular-nums">
          {formatClock(position)} / {duration}
        </p>
        <ChipGroup
          className="ml-auto"
          size="sm"
          label="Kecepatan putar"
          options={SPEEDS}
          value={String(speed) as (typeof SPEEDS)[number]['value']}
          onChange={(v) => {
            setSpeed(Number(v))
            if (audio.current) audio.current.playbackRate = Number(v)
          }}
        />
      </div>

      <p className="border-t border-[#efefef] pt-4 text-[13px] leading-5 font-medium text-ink-soft">
        {link
          ? `Akses diaudit: link diterbitkan ${timeOfDay(link.issuedAt)} · berlaku s.d. ${timeOfDay(link.expiresAt)}`
          : 'Memutar rekaman menerbitkan link 5 menit yang dicatat di jejak akses (ISSUED/STREAMED).'}
        {' · '}disimpan s.d. {dayMonth(recording.retainUntil)}
      </p>
    </Card>
  )
}
