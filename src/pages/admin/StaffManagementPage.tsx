import { useRef, useState, type FormEvent } from 'react'
import { createStaff, deactivateStaff, forceAgentOffline, listStaff, updateStaff } from '../../api/endpoints'
import { errorMessage } from '../../api/http'
import type { ApiStaff, ApiStaffRole } from '../../api/types'
import { Modal } from '../../components/molecules'
import { Button, Card, Heading } from '../../components/atoms'
import { ResourceNotice } from '../../components/molecules/ResourceNotice'
import { PageTemplate } from '../../components/templates'
import { useResource } from '../../hooks/useResource'
import { FLOOR_STATUS_LABEL, STAFF_ROLE_LABEL } from '../../utilities/labels'

type Action =
  | { kind: 'create' }
  | { kind: 'edit' | 'deactivate' | 'offline'; member: ApiStaff }

const fieldClass = 'h-10 w-full rounded-xl border border-hairline bg-white px-3'
const roles: ApiStaffRole[] = ['AGENT', 'SUPERVISOR', 'ADMIN']

export function StaffManagementPage({ currentStaffId }: { currentStaffId: number }) {
  const [action, setAction] = useState<Action | null>(null)
  const [role, setRole] = useState<ApiStaffRole>('AGENT')
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const staff = useResource(`staff-${page}`, (signal) => listStaff(page, signal))
  const data = staff.data
  const member = action && 'member' in action ? action.member : undefined
  const isProfile = action?.kind === 'create' || action?.kind === 'edit'

  function open(next: Action) {
    setError('')
    setNotice('')
    setRole('member' in next ? next.member.role : 'AGENT')
    setAction(next)
  }

  function close() {
    if (!saving.current) setAction(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!action || saving.current) return
    const form = new FormData(event.currentTarget)
    const fullName = String(form.get('fullName') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const employeeCode = String(form.get('employeeCode') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError('')
    if (isProfile && (!fullName || (role === 'AGENT' && !employeeCode))) {
      setError('Nama lengkap dan kode agent wajib diisi sesuai peran.')
      return
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password maksimal 72 byte.')
      return
    }

    saving.current = true
    setPending(true)
    try {
      const profile = { fullName, email, ...(role === 'AGENT' ? { employeeCode } : {}) }
      if (action.kind === 'create') {
        await createStaff({ ...profile, role, password })
      } else if (action.kind === 'edit') {
        await updateStaff(action.member.id, {
          ...profile,
          ...(password ? { password } : {}),
          ...(form.has('reactivate') ? { isActive: true } : {}),
        })
      } else if (action.kind === 'deactivate') {
        await deactivateStaff(action.member.id)
      } else {
        await forceAgentOffline(action.member.id, action.member.agent?.availability === 'BUSY')
      }
      setNotice('Perubahan staf berhasil disimpan.')
      setAction(null)
      staff.reload()
    } catch (cause) {
      setError(errorMessage(cause))
      staff.reload()
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  return (
    <PageTemplate
      title="Manajemen Staf"
      description="Kelola akun staf dan ketersediaan agent."
      actions={<Button variant="primary" onClick={() => open({ kind: 'create' })}>Tambah akun</Button>}
    >
      {notice && <p role="status">{notice}</p>}
      <Card className="gap-4">
        <Heading>Daftar staf</Heading>
        <ResourceNotice resource={staff} what="daftar staf" />
        {data && (
          <>
            {data.items.length ? (
              <ul className="divide-y divide-hairline">
                {data.items.map((member) => (
                  <li key={member.id} className="flex flex-wrap justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{member.fullName}</p>
                      <p className="break-all text-sm text-ink-soft">{member.email}</p>
                    </div>
                    <div className="text-right text-sm text-ink-soft">
                      <p>{STAFF_ROLE_LABEL[member.role]} · {member.isActive ? 'Aktif' : 'Nonaktif'}</p>
                      {member.agent && <p>{member.agent.employeeCode} · {FLOOR_STATUS_LABEL[member.agent.availability]}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" aria-label={`Edit ${member.fullName}`} onClick={() => open({ kind: 'edit', member })}>Edit</Button>
                      {member.isActive && member.id !== currentStaffId && (
                        <Button size="sm" variant="dangerOutline" onClick={() => open({ kind: 'deactivate', member })}>Nonaktifkan</Button>
                      )}
                      {member.agent && member.agent.availability !== 'OFFLINE' && (
                        <Button size="sm" onClick={() => open({ kind: 'offline', member })}>Paksa offline</Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p>Belum ada data staf.</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">{data.total} staf · Halaman {data.page}</p>
              <div className="flex gap-2">
                <Button variant="outline" disabled={staff.loading || page <= 1} onClick={() => setPage(page - 1)}>
                  Sebelumnya
                </Button>
                <Button variant="outline" disabled={staff.loading || data.page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
      <Modal open={Boolean(action)} onClose={close} labelledBy="staff-action-title">
        <form className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto p-6" onSubmit={submit}>
          <Heading id="staff-action-title">
            {action?.kind === 'create' ? 'Tambah akun staf' : action?.kind === 'edit' ? 'Edit akun staf' :
              action?.kind === 'offline' ? 'Paksa agent offline' : 'Nonaktifkan akun staf'}
          </Heading>
          {isProfile ? (
            <fieldset disabled={pending} className="grid gap-3">
              <label>Nama lengkap<input name="fullName" className={fieldClass} defaultValue={member?.fullName} required maxLength={100} /></label>
              <label>Email staf<input name="email" type="email" className={fieldClass} defaultValue={member?.email} required maxLength={150} /></label>
              <label>Peran<select className={fieldClass} value={role} disabled={action?.kind === 'edit'} onChange={(event) => setRole(event.target.value as ApiStaffRole)}>
                {roles.map((value) => <option key={value} value={value}>{STAFF_ROLE_LABEL[value]}</option>)}
              </select></label>
              {role === 'AGENT' && <label>Kode agent<input name="employeeCode" className={fieldClass} defaultValue={member?.agent?.employeeCode} required maxLength={20} /></label>}
              <label>{action?.kind === 'create' ? 'Password' : 'Password baru (opsional)'}
                <input name="password" type="password" autoComplete="new-password" className={fieldClass} required={action?.kind === 'create'} minLength={8} maxLength={72} />
              </label>
              {member && !member.isActive && <label className="flex gap-2"><input type="checkbox" name="reactivate" /> Aktifkan kembali akun</label>}
            </fieldset>
          ) : member && (
            <p>
              {action?.kind === 'deactivate'
                ? `${member.fullName} akan kehilangan akses masuk sampai akun diaktifkan kembali.`
                : member.agent?.availability === 'BUSY'
                  ? `Panggilan aktif ${member.fullName} akan diakhiri dan agent dipaksa offline.`
                  : `${member.fullName} akan berhenti menerima panggilan baru.`}
            </p>
          )}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={close} disabled={pending}>Batal</Button>
            <Button type="submit" disabled={pending} variant={isProfile ? 'primary' : 'danger'}>
              {pending ? 'Memproses…' : isProfile ? 'Simpan' : action?.kind === 'offline' ? 'Paksa offline' : 'Nonaktifkan'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageTemplate>
  )
}
