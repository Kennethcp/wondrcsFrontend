import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { createStaff, deactivateStaff, forceAgentOffline, listStaff, updateStaff } from '../../api/endpoints'
import { errorMessage } from '../../api/http'
import type { ApiStaff, ApiStaffRole } from '../../api/types'
import { Field, Modal } from '../../components/molecules'
import { Button, Card, Heading } from '../../components/atoms'
import { ResourceNotice } from '../../components/molecules/ResourceNotice'
import { PageTemplate } from '../../components/templates'
import { useResource } from '../../hooks/useResource'
import { validateStaffEmail, validateStaffPassword, validateText } from '../../utilities/validation'
import { FLOOR_STATUS_LABEL, STAFF_ROLE_LABEL } from '../../utilities/labels'

type Action =
  | { kind: 'create' }
  | { kind: 'edit' | 'deactivate' | 'offline'; member: ApiStaff }

const fieldClass = 'h-10 w-full rounded-xl border border-hairline bg-white px-3'
const roles: ApiStaffRole[] = ['AGENT', 'SUPERVISOR', 'ADMIN']
type StaffDraft = { fullName: string; email: string; employeeCode: string; password: string }
const EMPTY_DRAFT: StaffDraft = { fullName: '', email: '', employeeCode: '', password: '' }

export function StaffManagementPage({ currentStaffId }: { currentStaffId: number }) {
  const [action, setAction] = useState<Action | null>(null)
  const id = useId()
  const [role, setRole] = useState<ApiStaffRole>('AGENT')
  const [draft, setDraft] = useState<StaffDraft>(EMPTY_DRAFT)
  const [touched, setTouched] = useState<Partial<Record<keyof StaffDraft, boolean>>>({})
  const [reactivate, setReactivate] = useState(false)
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const url = useWorkspaceSearch()
  const page = url.page()
  const setPage = (page: number) => url.update({ page })
  const staff = useResource(`staff-${page}`, (signal) => listStaff(page, signal))
  const data = staff.data
  const member = action && 'member' in action ? action.member : undefined
  const isProfile = action?.kind === 'create' || action?.kind === 'edit'
  const errors: Record<keyof StaffDraft, string | undefined> = {
    fullName: validateText(draft.fullName, 'Nama lengkap', 100),
    email: validateStaffEmail(draft.email),
    employeeCode: role === 'AGENT' ? validateText(draft.employeeCode, 'Kode agent', 20) : undefined,
    password: validateStaffPassword(draft.password, action?.kind === 'create'),
  }
  const invalid = isProfile && Object.values(errors).some(Boolean)
  const fieldError = (field: keyof StaffDraft) => touched[field] ? errors[field] : undefined
  function changeField(field: keyof StaffDraft, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }))
    setTouched((previous) => ({ ...previous, [field]: true }))
  }
  function fieldProps(field: keyof StaffDraft) {
    const error = fieldError(field)
    return { id: `${id}-${field}`, name: field, value: draft[field], onChange: (event: ChangeEvent<HTMLInputElement>) => changeField(field, event.target.value), onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })), 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-${field}-error` : undefined, className: `${fieldClass} ${error ? 'border-danger-soft' : ''}` }
  }

  function open(next: Action) {
    setError('')
    setNotice('')
    const member = 'member' in next ? next.member : undefined
    setRole(member?.role ?? 'AGENT')
    setDraft({ fullName: member?.fullName ?? '', email: member?.email ?? '', employeeCode: member?.agent?.employeeCode ?? '', password: '' })
    setTouched({})
    setReactivate(false)
    setAction(next)
  }

  function close() {
    if (!saving.current) setAction(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!action || saving.current) return
    const { password } = draft
    const fullName = draft.fullName.trim()
    const email = draft.email.trim()
    const employeeCode = draft.employeeCode.trim()
    setError('')
    if (invalid) return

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
          ...(reactivate ? { isActive: true } : {}),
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
      <Modal open={Boolean(action)} onClose={close} labelledBy="staff-action-title" className="max-w-xl">
        <form className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto p-6" onSubmit={submit}>
          <Heading id="staff-action-title">
            {action?.kind === 'create' ? 'Tambah akun staf' : action?.kind === 'edit' ? 'Edit akun staf' :
              action?.kind === 'offline' ? 'Paksa agent offline' : 'Nonaktifkan akun staf'}
          </Heading>
          {isProfile ? (
            <fieldset disabled={pending} className="grid gap-3">
              <Field label="Nama lengkap" htmlFor={`${id}-fullName`} error={fieldError('fullName')}><input {...fieldProps('fullName')} required maxLength={100} /></Field>
              <Field label="Email staf" htmlFor={`${id}-email`} error={fieldError('email')}><input {...fieldProps('email')} type="email" required maxLength={150} /></Field>
              <label>Peran<select className={fieldClass} value={role} disabled={action?.kind === 'edit'} onChange={(event) => setRole(event.target.value as ApiStaffRole)}>
                {roles.map((value) => <option key={value} value={value}>{STAFF_ROLE_LABEL[value]}</option>)}
              </select></label>
              {role === 'AGENT' && <Field label="Kode agent" htmlFor={`${id}-employeeCode`} error={fieldError('employeeCode')}><input {...fieldProps('employeeCode')} required maxLength={20} /></Field>}
              <Field label={action?.kind === 'create' ? 'Password' : 'Password baru (opsional)'} htmlFor={`${id}-password`} error={fieldError('password')}>
                <input {...fieldProps('password')} type="password" autoComplete="new-password" required={action?.kind === 'create'} minLength={8} maxLength={72} />
              </Field>
              {member && !member.isActive && <label className="flex gap-2"><input type="checkbox" name="reactivate" checked={reactivate} onChange={(event) => setReactivate(event.target.checked)} /> Aktifkan kembali akun</label>}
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
            <Button type="submit" disabled={pending || invalid} variant={isProfile ? 'primary' : 'danger'}>
              {pending ? 'Memproses…' : isProfile ? 'Simpan' : action?.kind === 'offline' ? 'Paksa offline' : 'Nonaktifkan'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageTemplate>
  )
}
