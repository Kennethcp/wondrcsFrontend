import { useState, type ReactNode } from 'react'
import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import { formatClock } from '../../../utilities/time'
import type { CallSession } from '../../../types'
import { useAudioLevels } from '../../../hooks/useAudioLevels'
import { Button, MicMuteIcon, PauseIcon, Pill, PlayIcon, RestartIcon } from '../../atoms'
import { AudioLevelMeter } from '../../molecules'

// Design: "Popup/Panggilan aktif", State=Expanded.

export function ActiveCallCard({
  call,
  durationSeconds,
  onToggleMute,
  onToggleHold,
  onReconnectAudio,
  audioReady,
  onEnd,
  pendingAction,
  holding = false,
  topBar,
}: {
  call: CallSession
  durationSeconds: number
  onToggleMute: () => void
  onToggleHold: () => void
  /** Renews the call session (POST /api/calls/{uuid}/session) and rebuilds the socket + WebRTC audio. */
  onReconnectAudio: () => Promise<unknown>
  audioReady: boolean
  onEnd: () => void
  pendingAction?: string
  holding?: boolean
  /** Drag handle and minimize button of the popup. */
  topBar?: ReactNode
}) {
  const { caller } = call
  const guest = caller.mode === 'GUEST'
  const [reconnecting, setReconnecting] = useState(false)
  async function reconnect() {
    setReconnecting(true)
    try {
      await onReconnectAudio()
    } finally {
      setReconnecting(false)
    }
  }
  return (
    <section
      aria-labelledby="active-call-name"
      className="relative isolate max-h-[calc(100dvh-2rem)] overflow-x-hidden overflow-y-auto rounded-3xl bg-orange shadow-popup"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-27.5 -right-12.5 size-62.5 rounded-full bg-[#fea86b]" />
        <div className="absolute -top-37.5 -right-47.5 size-62.5 rounded-full bg-orange" />
      </div>

      {topBar}

      <div className="flex flex-col p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 text-[11px] leading-3.75 font-bold">
            <span aria-hidden="true" className={`size-2 rounded-full bg-[#e5484d] ${call.onHold ? '' : 'animate-pulse'}`} />
            {call.onHold ? 'DITAHAN' : 'LIVE'}
          </span>
          <span className="min-w-0 truncate text-[13px] leading-5 font-medium max-[420px]:sr-only">{call.onHold ? 'Panggilan ditahan' : 'Panggilan aktif'}</span>
          <button
            type="button"
            onClick={reconnect}
            disabled={reconnecting || Boolean(pendingAction)}
            title="Buat ulang sambungan suara jika audio putus atau terdengar terganggu"
            className="ml-auto inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-xs leading-4 font-bold transition-colors hover:bg-[#fff3ea] disabled:cursor-wait disabled:opacity-70"
          >
            <RestartIcon className={`size-3.5 ${reconnecting ? 'animate-spin' : ''}`} />
            {reconnecting ? 'Menyambungkan…' : 'Sambung ulang'}
          </button>
        </div>

        <p className="mt-3 text-5xl leading-14.5 font-bold tabular-nums" role="timer" aria-label="Durasi panggilan">
          {formatClock(durationSeconds)}
        </p>
        <h2 id="active-call-name" className="text-xl leading-6.5 font-bold">
          {caller.name}
        </h2>
        <p className="mt-0.5 text-[13px] leading-4.5">
          {guest && !caller.identified
            ? `Alasan menelepon: ${[categoryLabel(caller.category), caller.complaint].filter(Boolean).join(' · ')}`
            : `${caller.maskedCif} · ${caller.maskedPhone}`}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Pill tone={guest ? 'purple' : 'whiteTeal'}>{CALLER_MODE_LABEL[caller.mode]}</Pill>
          {guest && !caller.identified ? (
            caller.emergency && <Pill tone="dark">Darurat</Pill>
          ) : (
            <Pill tone="dark">
              {categoryLabel(caller.category)}
              {caller.emergency ? ' · Darurat' : ''}
            </Pill>
          )}
        </div>

        <CallAudioLevels call={call} audioReady={audioReady} />

        <div className="mt-4 grid grid-cols-2 gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] border-t border-[#ffb07a] pt-4">
          <Button variant="white" size="md" onClick={onToggleMute} disabled={!audioReady || call.onHold} aria-pressed={call.muted} className="min-h-11 min-w-0 gap-1.5 px-2! text-[13px] whitespace-normal">
            <MicMuteIcon className="size-4 shrink-0" />
            {call.muted ? 'Bunyikan' : 'Bisukan'}
          </Button>
          <Button variant="white" size="md" onClick={onToggleHold} disabled={!audioReady || holding || Boolean(pendingAction)} aria-pressed={call.onHold} aria-busy={holding} className="min-h-11 min-w-0 gap-1.5 px-2! text-[13px] whitespace-normal">
            {/* While waiting only the icon changes: a longer label does not fit next to it. */}
            {holding ? (
              <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" />
            ) : call.onHold ? <PlayIcon className="size-4 shrink-0" /> : <PauseIcon className="size-4 shrink-0" />}
            {call.onHold ? 'Lanjutkan' : 'Tahan'}
          </Button>
          <Button variant="dark" size="md" onClick={onEnd} disabled={Boolean(pendingAction) || holding} className="col-span-2 min-h-11 min-w-0 px-2 whitespace-normal min-[420px]:col-span-1">
            {pendingAction === 'end' ? 'Mengakhiri…' : 'Akhiri'}
          </Button>
        </div>
      </div>
    </section>
  )
}

/** Speaking threshold (0–100) for the "Bicara" / "Hening" label. */
const SPEAKING = 12

/** Live mic levels of the agent and the customer. Re-renders on its own (~16×/s), not the card. */
function CallAudioLevels({ call, audioReady }: { call: CallSession; audioReady: boolean }) {
  const levels = useAudioLevels()
  const voice = (level: number) => (level >= SPEAKING ? 'Bicara' : 'Hening')

  const agentStatus = !audioReady ? 'Menyambungkan…' : call.onHold ? 'Ditahan' : call.muted ? 'Dibisukan' : voice(levels.agent)
  const customerStatus = !audioReady ? 'Menyambungkan…' : call.onHold ? 'Ditahan' : voice(levels.customer)

  return (
    <div role="group" aria-label="Level suara panggilan" className="mt-4 flex flex-col gap-2.5 rounded-2xl bg-white/30 px-2 sm:px-3.5 py-3">
      <AudioLevelMeter label="Anda" level={levels.agent} status={agentStatus} dimmed={!audioReady || call.onHold || call.muted} />
      <AudioLevelMeter label="Nasabah" level={levels.customer} status={customerStatus} dimmed={!audioReady || call.onHold} />
      {audioReady && call.muted && levels.agent >= SPEAKING && (
        <p role="status" className="text-[11px] leading-4 font-semibold">
          Anda sedang bicara, tetapi mikrofon dibisukan.
        </p>
      )}
    </div>
  )
}
