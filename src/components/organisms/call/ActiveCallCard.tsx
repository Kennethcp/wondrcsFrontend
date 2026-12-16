import { CALLER_MODE_LABEL, categoryLabel } from '../../../lib/labels'
import { formatClock } from '../../../lib/time'
import type { CallSession } from '../../../types'
import { useAudioLevels } from '../../../hooks/useAudioLevels'
import { Button, MicMuteIcon, Pill, RestartIcon } from '../../atoms'
import { AudioLevelMeter } from '../../molecules'

// Design: "Panggilan Aktif" card of "Agent – Panggilan Aktif".

export function ActiveCallCard({
  call,
  durationSeconds,
  onToggleMute,
  onToggleHold,
  onReconnectAudio,
  audioReady,
  onEnd,
}: {
  call: CallSession
  durationSeconds: number
  onToggleMute: () => void
  onToggleHold: () => void
  onReconnectAudio: () => void
  audioReady: boolean
  onEnd: () => void
}) {
  const { caller } = call
  const guest = caller.mode === 'GUEST'
  return (
    <section
      aria-labelledby="active-call-name"
      className="relative isolate flex flex-col overflow-hidden rounded-3xl bg-orange p-6 shadow-card"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-27.5 -right-12.5 size-62.5 rounded-full bg-[#fea86b]" />
        <div className="absolute -top-37.5 -right-47.5 size-62.5 rounded-full bg-orange" />
      </div>

      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-white px-2.5 text-[11px] leading-3.75 font-bold">
          <span aria-hidden="true" className={`size-2 rounded-full bg-[#e5484d] ${call.onHold ? '' : 'animate-pulse'}`} />
          {call.onHold ? 'DITAHAN' : 'LIVE'}
        </span>
        <span className="text-[13px] leading-5 font-medium">{call.onHold ? 'Panggilan ditahan' : 'Panggilan aktif'}</span>
      </div>

      <p className="mt-3 text-5xl leading-14.5 font-bold tabular-nums" role="timer" aria-label="Durasi panggilan">
        {formatClock(durationSeconds)}
      </p>
      <h2 id="active-call-name" className="text-xl leading-6.5 font-bold">
        {caller.name}
      </h2>
      <p className="mt-0.5 text-[13px] leading-4.5">
        {guest && !caller.identified ? `Tamu · callback ${caller.maskedPhone}` : `${caller.maskedCif} · ${caller.maskedPhone}`}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Pill tone={guest ? 'purple' : 'whiteTeal'}>{CALLER_MODE_LABEL[caller.mode]}</Pill>
        <Pill tone="dark">
          {categoryLabel(caller.category)}
          {caller.emergency ? ' · Darurat' : ''}
        </Pill>
      </div>

      <CallAudioLevels call={call} audioReady={audioReady} />

      <div className="mt-4 grid grid-cols-[1fr_1fr_1.25fr] gap-2 border-t border-[#ffb07a] pt-4">
        <Button variant="white" size="md" onClick={onToggleMute} disabled={!audioReady || call.onHold} aria-pressed={call.muted} className="gap-1.5 px-3 text-[13px]">
          <MicMuteIcon className="size-4" />
          {call.muted ? 'Bunyikan' : 'Bisukan'}
        </Button>
        <Button variant="white" size="md" onClick={audioReady ? onToggleHold : onReconnectAudio} aria-pressed={audioReady ? call.onHold : undefined} className="gap-1.5 px-3 text-[13px]">
          <RestartIcon className="size-4" />
          {audioReady ? (call.onHold ? 'Lanjutkan' : 'Tahan') : 'Sambungkan audio'}
        </Button>
        <Button variant="dark" size="md" onClick={onEnd}>
          Akhiri
        </Button>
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
    <div role="group" aria-label="Level suara panggilan" className="mt-4 flex flex-col gap-2.5 rounded-2xl bg-white/30 px-3.5 py-3">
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
