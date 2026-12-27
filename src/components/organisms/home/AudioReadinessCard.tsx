import { useEffect, useState, type ComponentType, type ReactNode, type SVGProps } from 'react'
import { playHoldMusicOnce, useAudioDevices, useMicTest } from '../../../hooks/useAudioDevices'
import { useNotificationPermission } from '../../../hooks/useIncomingCallAlert'
import { BellIcon, Button, Card, Heading, MicIcon, Pill, SpeakerIcon, WifiIcon, type PillTone } from '../../atoms'
import { AudioLevelMeter } from '../../molecules'

/** Level (0–100) a mic test must reach to count as "suara terdengar". */
const HEARD = 12

type Check = { tone: PillTone; text: string }

function DeviceRow({
  icon: Icon,
  label,
  device,
  check,
  action,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  label: string
  device: ReactNode
  check: Check
  /** Replaces the status when the agent has something to do first. */
  action?: ReactNode
}) {
  return (
    <li className="flex min-w-0 items-center gap-2 rounded-2xl bg-surface px-3.5 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink">
        <Icon className="size-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs leading-4 text-ink-soft">{label}</p>
        <p className="truncate text-[13px] leading-4.5 font-bold" title={typeof device === 'string' ? device : undefined}>
          {device}
        </p>
      </div>
      {action ?? (
        <Pill tone={check.tone} dot>
          {check.text}
        </Pill>
      )}
    </li>
  )
}

/** Beranda › "Kesiapan audio": the mic and speaker the browser will use, mic access, network, and quick tests. */
export function AudioReadinessCard() {
  const { devices, refresh } = useAudioDevices()
  const { permission: notifications, request: requestNotifications } = useNotificationPermission()
  const mic = useMicTest(() => void refresh())
  const [playback, setPlayback] = useState<ReturnType<typeof playHoldMusicOnce> | null>(null)

  const [speakerLevel, setSpeakerLevel] = useState(0)

  // Stop the test melody if the agent leaves the Beranda while it plays.
  useEffect(() => () => playback?.stop(), [playback])

  const micCheck: Check = !devices.supported
    ? { tone: 'red', text: 'Tidak didukung' }
    : devices.permission === 'denied'
      ? { tone: 'red', text: 'Diblokir' }
      : devices.micCount === 0
        ? { tone: 'red', text: 'Tidak ada' }
        : devices.permission === 'granted'
          ? { tone: 'good', text: 'Siap' }
          : { tone: 'orange', text: 'Perlu izin' }

  const micName =
    devices.micCount === 0
      ? 'Tidak terdeteksi'
      : devices.mic || (devices.permission === 'granted' ? 'Mikrofon default' : 'Nama muncul setelah izin diberikan')

  const speakerCheck: Check = devices.speaker === null ? { tone: 'soft', text: 'Default' } : { tone: 'good', text: 'Siap' }
  const speakerName = devices.speaker || 'Output default sistem'

  const netCheck: Check = devices.online ? { tone: 'good', text: 'Online' } : { tone: 'red', text: 'Offline' }

  const notificationCheck: Check = notifications === 'granted'
    ? { tone: 'good', text: 'Aktif' }
    : { tone: 'red', text: notifications === 'denied' ? 'Diblokir' : 'Tidak didukung' }

  const micStatus = mic.testing
    ? mic.level >= HEARD
      ? 'Suara terdengar'
      : 'Coba bicara…'
    : mic.peak >= HEARD
      ? 'Mic berfungsi'
      : mic.peak > 0
        ? 'Terlalu pelan'
        : '—'

  return (
    <Card className="h-full gap-3" labelledBy="home-audio">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id="home-audio">Kesiapan audio</Heading>
        <span className="text-xs leading-4 text-ink-soft">perangkat ini</span>
      </div>

      <ul className="flex flex-col gap-2">
        <DeviceRow icon={MicIcon} label="Mikrofon" device={micName} check={micCheck} />
        <DeviceRow icon={SpeakerIcon} label="Speaker / headset" device={speakerName} check={speakerCheck} />
        <DeviceRow icon={WifiIcon} label="Koneksi internet" device={devices.online ? 'Terhubung' : 'Tidak terhubung'} check={netCheck} />
        <DeviceRow
          icon={BellIcon}
          label="Notifikasi"
          device="Panggilan"
          check={notificationCheck}
          action={notifications === 'default' && (
            <Button size="xs" onClick={() => void requestNotifications()} aria-label="Aktifkan notifikasi panggilan">Aktifkan</Button>
          ) || undefined}
        />
      </ul>

      {devices.permission === 'denied' && (
        <p role="alert" className="rounded-2xl bg-[#fde8e8] px-4 py-3 text-xs leading-4.5 text-[#b42318]">
          Akses mikrofon diblokir. Klik ikon gembok di address bar, izinkan Mikrofon, lalu muat ulang halaman.
        </p>
      )}

      {notifications === 'denied' && (
        <p className="text-xs leading-4.5 text-ink-soft">
          Notifikasi diblokir. Klik ikon gembok di address bar, izinkan Notifikasi, lalu muat ulang halaman.
        </p>
      )}

      <div className="mt-auto flex flex-col gap-3 rounded-2xl bg-surface px-3.5 py-3">
        <AudioLevelMeter
          label="Tes mic"
          level={mic.level}
          status={micStatus}
          dimmed={!mic.testing}
          surface="white"
        />
        <AudioLevelMeter
          label="Speaker"
          level={speakerLevel}
          status={playback ? 'Memutar' : '—'}
          dimmed={!playback}
          surface="white"
        />
        {mic.error && (
          <p role="alert" className="text-xs leading-4 text-[#b42318]">
            {mic.error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          <Button
            size="sm"
            className="min-h-11 min-w-0 gap-1 px-2 whitespace-normal sm:min-h-9.5"
            variant={mic.testing ? 'dark' : 'outline'}
            onClick={() => (mic.testing ? mic.stop() : void mic.start())}
            disabled={!devices.supported || devices.permission === 'denied'}
          >
            <MicIcon className="size-4" />
            {mic.testing ? 'Berhenti' : 'Tes mikrofon'}
          </Button>
          <Button
            size="sm"
            className="min-h-11 min-w-0 gap-1 px-2 whitespace-normal sm:min-h-9.5"
            variant={playback ? 'dark' : 'outline'}
            aria-pressed={Boolean(playback)}
            onClick={() => {
              if (playback) return playback.stop()
              const next = playHoldMusicOnce(setSpeakerLevel)
              setPlayback(next)
              void next.done.then(() => setPlayback(null))
            }}
          >
            <SpeakerIcon className="size-4" />
            {playback ? 'Berhenti' : 'Tes speaker'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
