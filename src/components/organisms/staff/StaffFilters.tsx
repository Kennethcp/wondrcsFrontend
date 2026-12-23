import type { ApiStaffRole } from '../../../api/types'
import { STAFF_ROLE_LABEL } from '../../../utilities/labels'
import { SearchIcon, TextInput } from '../../atoms'
import { SegmentedControl, type SegmentOption } from '../../molecules'

export type StaffRoleFilter = ApiStaffRole | 'all'

const ROLE_OPTIONS: SegmentOption<StaffRoleFilter>[] = [
  { value: 'all', label: 'Semua' },
  { value: 'AGENT', label: STAFF_ROLE_LABEL.AGENT },
  { value: 'SUPERVISOR', label: STAFF_ROLE_LABEL.SUPERVISOR },
  { value: 'ADMIN', label: STAFF_ROLE_LABEL.ADMIN },
]

/** Search box and role filter of the staff directory. */
export function StaffFilters({ query, onQueryChange, role, onRoleChange }: {
  query: string
  onQueryChange: (query: string) => void
  role: StaffRoleFilter
  onRoleChange: (role: StaffRoleFilter) => void
}) {
  return (
    <div role="search" className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 flex-1 basis-full sm:max-w-100 sm:basis-72">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" />
        <TextInput
          type="search"
          aria-label="Cari staf"
          placeholder="Cari nama, email, atau kode agent"
          maxLength={150}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="pl-10.5"
        />
      </div>
      <div className="min-w-0 max-w-full overflow-x-auto">
        <SegmentedControl options={ROLE_OPTIONS} value={role} onChange={onRoleChange} label="Filter peran" size="lg" />
      </div>
    </div>
  )
}
