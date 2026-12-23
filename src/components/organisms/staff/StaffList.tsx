import type { ApiAvailability, ApiStaff, ApiStaffRole } from '../../../api/types'
import { shortDate } from '../../../utilities/date'
import { FLOOR_STATUS_LABEL, STAFF_ROLE_LABEL } from '../../../utilities/labels'
import { initialsOf, toneFor } from '../../../utilities/people'
import { hourMinute } from '../../../utilities/time'
import { Avatar, Button, Pill, type PillTone } from '../../atoms'

const ROLE_TONE: Record<ApiStaffRole, PillTone> = { AGENT: 'teal', SUPERVISOR: 'purple', ADMIN: 'orange' }
const AVAILABILITY_TONE: Record<ApiAvailability, PillTone> = { AVAILABLE: 'good', BUSY: 'orange', WRAP_UP: 'lime', AWAY: 'purple', OFFLINE: 'muted' }

/** One grid for the header and every row, so the columns line up from xl up; below that a row is a small card. */
const COLUMNS = 'xl:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,1fr)_21rem]'

function lastLogin(value: string | null) {
  if (!value) return 'Belum pernah'
  const at = Date.parse(value)
  return `${shortDate(at)}, ${hourMinute(at)}`
}

/** Staff accounts with their role, status and the actions an admin may take on them. */
export function StaffList({ items, currentStaffId, onEdit, onDeactivate, onForceOffline }: {
  items: readonly ApiStaff[]
  currentStaffId: number
  onEdit: (member: ApiStaff) => void
  onDeactivate: (member: ApiStaff) => void
  onForceOffline: (member: ApiStaff) => void
}) {
  return (
    <div>
      <div aria-hidden="true" className={`hidden gap-4 px-4 pb-2 text-xs leading-4 font-medium text-ink-soft xl:grid ${COLUMNS}`}>
        <span>Staf</span>
        <span>Peran</span>
        <span>Status</span>
        <span>Login terakhir</span>
        <span className="text-right">Aksi</span>
      </div>
      <ul aria-label="Daftar akun staf" className="flex flex-col gap-2">
        {items.map((member) => (
          <li key={member.id} className={`grid grid-cols-2 gap-3 rounded-2xl bg-surface px-4 py-3 xl:items-center xl:gap-4 ${COLUMNS}`}>
            <div className={`flex min-w-0 items-center gap-3 col-span-2 xl:col-span-1 ${member.isActive ? '' : 'opacity-60'}`}>
              <Avatar initials={initialsOf(member.fullName)} tone={member.isActive ? toneFor(member.id) : 'gray'} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5 font-bold">
                  <span className="min-w-0 break-words">{member.fullName}</span>
                  {member.id === currentStaffId && <span className="text-xs font-medium text-ink-soft">(Anda)</span>}
                </p>
                <p className="text-xs leading-4.5 break-all text-ink-soft">{member.email}</p>
              </div>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <Pill tone={ROLE_TONE[member.role]}>{STAFF_ROLE_LABEL[member.role]}</Pill>
              {member.agent && <span title="Kode agent" className="font-mono text-xs break-all text-ink-soft">{member.agent.employeeCode}</span>}
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <Pill tone={member.isActive ? 'mint' : 'red'}>{member.isActive ? 'Aktif' : 'Nonaktif'}</Pill>
              {member.agent && member.isActive && (
                <Pill tone={AVAILABILITY_TONE[member.agent.availability]} dot>{FLOOR_STATUS_LABEL[member.agent.availability]}</Pill>
              )}
            </div>
            <p className="col-span-2 text-xs leading-4.5 text-ink-soft tabular-nums sm:col-span-1">
              <span className="xl:sr-only">Login terakhir: </span>
              {lastLogin(member.lastLoginAt)}
            </p>
            <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:justify-end">
              <Button size="sm" aria-label={`Edit ${member.fullName}`} onClick={() => onEdit(member)}>Edit</Button>
              {member.agent && member.agent.availability !== 'OFFLINE' && (
                <Button size="sm" aria-label={`Paksa offline ${member.fullName}`} onClick={() => onForceOffline(member)}>Paksa offline</Button>
              )}
              {member.isActive && member.id !== currentStaffId && (
                <Button size="sm" variant="dangerOutline" aria-label={`Nonaktifkan ${member.fullName}`} onClick={() => onDeactivate(member)}>Nonaktifkan</Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
