import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Link, useLocation } from 'react-router'
import { errorMessage, UserFacingError } from '../../../api/http'
import { categoryLabel } from '../../../utilities/labels'
import { formatClock, hourMinute, timeOfDay } from '../../../utilities/time'
import { dayMonth } from '../../../utilities/date'
import { decodeLoudness } from '../../../utilities/audio/waveform'
import { supervisorRoutes } from '../../../utilities/routing/workspaceRoutes'
import type { QaRecording, RecordingDetail, TimelineTone } from '../../../types'
import { Card, PauseIcon, Pill, PlayIcon } from '../../atoms'
import { ChipGroup, Waveform } from '../../molecules'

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
  blue: 'bg-[#3b82f6]',
  gray: 'bg-ink-soft',
  olive: 'bg-[#6b7410]',
}

/** A playback link issued by the backend (audited as ISSUED; streaming is audited as STREAMED). */
export type PlaybackLink = { src: string; issuedAt: number; expiresAt: number }
export type RecordingPlayerHandle = { seek: (second: number) => void }

/**
 * Consent-verified recording: real audio from the backend drawn as a sound wave, event
 * markers from the call's timeline and speed control. On the first "play" a playback link
 * is requested (written to the access trail) and the audio is downloaded once: the same
 * bytes feed the <audio> element and the waveform. Remount (key) per recording.
 */
export function RecordingPlayerCard({
  recording,
  detail,
  requestLink,
  onError,
  onPlaybackPositionChange,
  ref,
}: {
  recording: QaRecording
  detail: RecordingDetail | undefined
  /** GET /api/calls/:uuid/recording-url; resolves null when refused. */
  requestLink: () => Promise<PlaybackLink | null>
  onError: (message: string) => void
  onPlaybackPositionChange: (second: number) => void
  ref: Ref<RecordingPlayerHandle>
}) {
  const id = useId()
  const { search, state } = useLocation()
  const audio = useRef<HTMLAudioElement>(null)
  /** Object URL of the downloaded audio; revoked on unmount. */
  const audioUrl = useRef<string | null>(null)
  const mounted = useRef(true)
  const hasPlayed = useRef(false)
  const [link, setLink] = useState<PlaybackLink | null>(null)
  const [levels, setLevels] = useState<number[] | null>(null)
  const [waveFailed, setWaveFailed] = useState(false)
  const [position, setPosition] = useState(0)
  const positionRef = useRef(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current)
      audioUrl.current = null
    }
  }, [])

  const duration = formatClock(recording.durationSeconds)
  const total = recording.durationSeconds || 1

  /** Downloads the audio once (true when it is ready to play). */
  const load = async (el: HTMLAudioElement) => {
    if (audioUrl.current) return true
    setLoading(true)
    try {
      const fresh = await requestLink()
      if (!fresh) return false
      setLink(fresh)
      const res = await fetch(fresh.src)
      if (res.status === 410) throw new UserFacingError('Masa simpan rekaman ini sudah habis, jadi audionya tidak bisa diputar lagi.')
      if (res.status === 403) throw new UserFacingError('Tautan rekaman sudah kedaluwarsa. Tekan putar sekali lagi.')
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
      const data = await res.arrayBuffer()
      if (!mounted.current) return false
      audioUrl.current = URL.createObjectURL(new Blob([data], { type: res.headers.get('content-type') ?? 'audio/ogg' }))
      el.src = audioUrl.current
      decodeLoudness(data).then(
        (l) => mounted.current && setLevels(l),
        () => mounted.current && setWaveFailed(true),
      )
      return true
    } catch (e) {
      onError(`Audio rekaman gagal dimuat. ${errorMessage(e)}`)
      return false
    } finally {
      if (mounted.current) setLoading(false)
    }
  }

  const play = async (from?: number) => {
    const el = audio.current
    if (!el || loading) return
    const first = !audioUrl.current
    if (from !== undefined) seek(from)
    if (!(await load(el))) return
    // Start where the user scrubbed to before the audio was loaded.
    if (first) el.currentTime = positionRef.current
    el.playbackRate = speed
    try {
      await el.play()
    } catch {
      onError('Audio rekaman tidak bisa diputar. Coba tekan putar sekali lagi.')
    }
  }

  const toggle = () => {
    if (playing) audio.current?.pause()
    else void play()
  }

  const updatePosition = (second: number) => {
    positionRef.current = second
    setPosition(second)
    onPlaybackPositionChange(second)
  }

  const seek = (second: number) => {
    if (!Number.isFinite(second)) return
    const target = Math.max(0, Math.min(recording.durationSeconds, second))
    updatePosition(target)
    if (audioUrl.current && audio.current) audio.current.currentTime = target
  }

  useImperativeHandle(ref, () => ({ seek }))

  return (
    <Card labelledBy={id} className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-lg leading-6 font-bold">
            Rekaman panggilan
          </h2>
          <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">
            {categoryLabel(recording.category)} · {recording.agent} · {dayMonth(recording.at)} {hourMinute(recording.at)} · {duration}
          </p>
          <p title="Call UUID" className="mt-1 font-mono text-[11px] leading-4 break-all text-ink-soft">{recording.id}</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Pill tone="teal" dot size="md">
            Consent {recording.consentVersion}
            {detail ? ` · ${timeOfDay(detail.consentAt)}` : ''}
          </Pill>
          <Link
            to={{ pathname: `${supervisorRoutes.Riwayat}/${encodeURIComponent(recording.id)}`, search: typeof state?.historySearch === 'string' ? state.historySearch : '' }}
            state={{ recordingSearch: search }}
            className="inline-flex h-9.5 items-center rounded-full border border-hairline px-4 text-[13px] font-bold text-[#c2540a] hover:bg-surface focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
          >
            Lihat riwayat panggilan
          </Link>
        </div>
      </div>

      <audio
        ref={audio}
        preload="none"
        onTimeUpdate={(e) => {
          if (hasPlayed.current) updatePosition(e.currentTarget.currentTime)
        }}
        onPlay={(e) => {
          hasPlayed.current = true
          setPlaying(true)
          updatePosition(e.currentTarget.currentTime)
        }}
        onPause={(e) => {
          setPlaying(false)
          if (hasPlayed.current) updatePosition(e.currentTarget.currentTime)
        }}
        onEnded={(e) => {
          setPlaying(false)
          updatePosition(e.currentTarget.currentTime)
        }}
        onError={() => {
          setPlaying(false)
          if (audioUrl.current) onError('Audio rekaman tidak bisa diputar di browser ini. Coba buka dengan Chrome atau Edge versi terbaru.')
        }}
        className="hidden"
      />

      <Waveform
        levels={levels}
        position={position}
        duration={recording.durationSeconds}
        onSeek={seek}
        status={
          loading
            ? 'Memuat audio rekaman…'
            : waveFailed
              ? 'Gelombang suara tidak bisa dibuat di browser ini'
              : 'Tekan putar untuk memuat gelombang suara'
        }
      />

      {detail && detail.markers.length > 0 && (
        <ul aria-label="Penanda event" className="relative -mt-1 flex flex-wrap gap-x-3 gap-y-1 lg:block lg:h-5">
          {detail.markers.map((m) => (
            <li key={`${m.label}-${m.second}`} className={`lg:absolute ${m.second / total > 0.8 ? 'lg:-translate-x-full' : m.second / total > 0.2 ? 'lg:-translate-x-1/2' : ''}`} style={{ left: `calc(20px + (100% - 40px) * ${m.second / total})` }}>
              <button
                type="button"
                onClick={() => void play(m.second)}
                className="flex items-center gap-1 rounded-full pr-1 text-xs leading-4.5 font-semibold whitespace-nowrap text-ink-soft hover:text-ink"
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
          ? `Akses diaudit: link diterbitkan ${timeOfDay(link.issuedAt)} · audio diunduh sekali untuk diputar`
          : 'Memutar rekaman menerbitkan link 5 menit yang dicatat di jejak akses (ISSUED/STREAMED).'}
        {' · '}disimpan s.d. {dayMonth(recording.retainUntil)}
      </p>
    </Card>
  )
}
