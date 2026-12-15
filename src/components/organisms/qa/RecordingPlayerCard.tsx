import { useId } from 'react'
import { usePlayback } from '../../../hooks/usePlayback'
import { dayMonth, formatClock, hourMinute, timeOfDay } from '../../../lib/time'
import type { Recording, TimelineTone } from '../../../types'
import { Card, PauseIcon, Pill, PlayIcon } from '../../atoms'
import { ChipGroup } from '../../molecules'

const BAR_COUNT = 96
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

/** Stable pseudo-random bar heights (0.15–1) so each recording keeps its shape. */
function waveform(seed: string) {
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: BAR_COUNT }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0
    const noise = (h % 1000) / 1000
    const envelope = 0.5 + 0.5 * Math.abs(Math.sin(i * 0.19))
    return 0.15 + 0.85 * (0.35 * noise + 0.65 * envelope * noise ** 0.5)
  })
}

export type RecordingAudit = { by: string; at: number; reason: string }

/**
 * Consent-verified recording with a waveform, event markers and speed control.
 * Playback is simulated (usePlayback). Remount (key) per recording.
 */
export function RecordingPlayerCard({ recording, agentName, audit }: { recording: Recording; agentName: string; audit: RecordingAudit }) {
  const id = useId()
  const { position, playing, speed, setSpeed, toggle, seek } = usePlayback(recording.durationSeconds)
  const bars = waveform(recording.id)
  const progress = position / recording.durationSeconds
  const duration = formatClock(recording.durationSeconds)

  return (
    <Card labelledBy={id} className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={id} className="text-lg leading-6 font-bold">
            Rekaman panggilan
          </h2>
          <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">
            {recording.customer} · {agentName} · {dayMonth(recording.at)} {hourMinute(recording.at)} · {duration}
          </p>
        </div>
        <Pill tone="teal" dot size="md">
          Consent: tombol 1
        </Pill>
      </div>

      <div className="relative h-37.5 rounded-[18px] bg-surface px-5">
        <div aria-hidden="true" className="flex h-full items-center gap-[3px]">
          {bars.map((v, i) => (
            <span
              key={i}
              className={`w-1 flex-1 rounded-[2px] ${i / BAR_COUNT < progress ? 'bg-orange' : 'bg-[#d9d9d9]'}`}
              style={{ height: `${Math.round(v * 100)}px` }}
            />
          ))}
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 bottom-3 w-0.5 rounded-full bg-ink"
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

      <ul aria-label="Penanda event" className="relative -mt-1 h-5">
        {recording.markers.map((m) => (
          <li key={`${m.label}-${m.second}`} className="absolute" style={{ left: `calc(20px + (100% - 40px) * ${m.second / recording.durationSeconds})` }}>
            <button
              type="button"
              onClick={() => seek(m.second)}
              className="flex -translate-x-1.25 items-center gap-1 rounded-full pr-1 text-xs leading-4.5 font-semibold text-ink-soft hover:text-ink"
            >
              <span aria-hidden="true" className={`size-2.5 rounded-full ${MARKER[m.tone]}`} />
              {m.label}
              <span className="sr-only"> pada {formatClock(m.second)}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Jeda' : 'Putar'}
          className="grid size-14 place-items-center rounded-full bg-orange transition hover:brightness-95 focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none"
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
          onChange={(v) => setSpeed(Number(v))}
        />
      </div>

      <p className="border-t border-[#efefef] pt-4 text-[13px] leading-5 font-medium text-ink-soft">
        Akses diaudit: RECORDING_ACCESSED · {audit.by} · {timeOfDay(audit.at)} · alasan “{audit.reason}”
      </p>
    </Card>
  )
}
