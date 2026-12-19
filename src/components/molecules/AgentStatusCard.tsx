import { FLOOR_STATUS_LABEL } from '../../utilities/labels'
import type { FloorStatus } from '../../types'
import { Avatar, Button, Pill, type AvatarTone, type PillTone } from '../atoms'

/** One agent on the live floor grid (render inside a <ul>). */
export function AgentStatusCard({
  name,
  id,
  initials,
  status,
  statusTone,
  statusDot,
  avatarTone,
  timer,
  activity,
  longCall,
  onForceOffline,
}: {
  name: string
  id: string
  initials: string
  status: FloorStatus
  statusTone: PillTone
  statusDot: string
  avatarTone: AvatarTone
  /** Time in the current status, or null when offline. */
  timer: string | null
  activity: string
  longCall: boolean
  onForceOffline: () => void
}) {
  const offline = status === 'OFFLINE'
  return (
    <li className={`flex flex-col gap-3 rounded-[18px] bg-surface p-4 ${longCall ? 'ring-[1.5px] ring-orange' : ''}`}>
      <div className="flex items-center gap-2.5">
        <span className="relative shrink-0">
          <Avatar initials={initials} tone={avatarTone} />
          <span aria-hidden="true" className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-surface ${statusDot}`} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm leading-5 font-bold">{name}</p>
          <p className="text-xs leading-4.5 text-ink-soft">{id}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Pill tone={statusTone}>{FLOOR_STATUS_LABEL[status]}</Pill>
        <span className="text-sm leading-5 font-bold tabular-nums" aria-label={timer ? `Durasi status ${timer}` : 'Tidak aktif'}>
          {timer ?? '—'}
        </span>
      </div>
      <p className="-mt-1 truncate text-xs leading-4.5 font-medium text-ink-soft">
        {activity}
        {longCall && <span className="sr-only"> · panggilan panjang</span>}
      </p>
      <Button size="xs" className="w-full" disabled={offline} onClick={onForceOffline} aria-label={`Paksa offline ${name}`}>
        Paksa offline
      </Button>
    </li>
  )
}
