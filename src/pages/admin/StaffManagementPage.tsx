import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { createStaff, deactivateStaff, forceAgentOffline, searchStaff, updateStaff } from '../../api/endpoints'
import { errorMessage } from '../../api/http'
import type { ApiStaff, ApiStaffRole } from '../../api/types'
import { Button, Card, Heading, Select, TextInput } from '../../components/atoms'
import { Field, Modal, ResourceNotice, Toast } from '../../components/molecules'
import { StaffFilters, StaffList, type StaffRoleFilter } from '../../components/organisms/staff'
import { PageTemplate } from '../../components/templates'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useResource } from '../../hooks/useResource'
import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { STAFF_ROLE_LABEL } from '../../utilities/labels'
import { validateStaffEmail, validateStaffPassword, validateText } from '../../utilities/validation'

type Action =
  | { kind: 'create' }
  | { kind: 'edit' | 'deactivate' | 'offline'; member: ApiStaff }

const roles: ApiStaffRole[] = ['AGENT', 'SUPERVISOR', 'ADMIN']
type StaffDraft = { fullName: string; email: string; employeeCode: string; password: string }
const NOTICE_MS = 4000
const EMPTY_DRAFT: StaffDraft = { fullName: '', email: '', employeeCode: '', password: '' }

export function StaffManagementPage({ currentStaffId }: { currentStaffId: number }) {
  const [action, setAction] = useState<Action | null>(null)
  const id = useId()
  const [role, setRole] = useState<ApiStaffRole>('AGENT')
  const [draft, setDraft] = useState<StaffDraft>(EMPTY_DRAFT)
  const [touched, setTouched] = useState<Partial<Record<keyof StaffDraft, boolean>>>({})
  const [reactivate, setReactivate] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const url = useWorkspaceSearch()
  const page = url.page()
  const roleFilter = url.option<StaffRoleFilter>('role', ['all', ...roles], 'all')
  // Names and emails stay out of the URL; only the role and page are shareable.
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim())
  const filtering = Boolean(search) || roleFilter !== 'all'
  const staff = useResource(
    `staff-${roleFilter}-${page}-${search}`,
    (signal) => searchStaff({ page, role: roleFilter === 'all' ? undefined : roleFilter, q: search }, signal),
    { keepPrevious: true },
  )
  const totalPages = staff.data ? Math.max(1, Math.ceil(staff.data.total / staff.data.pageSize)) : 1
  const setPage = (next: number) => url.update({ page: next })
  function changeQuery(value: string) {
    setQuery(value)
    url.update({ page: null })
  }
  function resetFilters() {
    setQuery('')
    url.update({ page: null, role: null })
  }
  const data = staff.data

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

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
    return { id: `${id}-${field}`, name: field, value: draft[field], onChange: (event: ChangeEvent<HTMLInputElement>) => changeField(field, event.target.value), onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })), 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-${field}-error` : undefined }
  }

  function open(next: Action) {
    setError('')
    setNotice('')
    const member = 'member' in next ? next.member : undefined
    setRole(member?.role ?? 'AGENT')
    setDraft({ fullName: member?.fullName ?? '', email: member?.email ?? '', employeeCode: member?.agent?.employeeCode ?? '', password: '' })
    setTouched({})
    setReactivate(false)
    setShowPassword(false)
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
      <Card className="gap-5" labelledBy={`${id}-list`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading id={`${id}-list`} size="lg">Daftar staf</Heading>
          <p className="text-[13px] leading-5 text-ink-soft tabular-nums" aria-live="polite">
            {staff.loading && data ? 'Memuat…' : data ? `${data.total.toLocaleString('id-ID')} staf${filtering ? ' ditemukan' : ''}` : ''}
          </p>
        </div>
        <StaffFilters
          query={query}
          onQueryChange={changeQuery}
          role={roleFilter}
          onRoleChange={(value) => url.update({ role: value === 'all' ? null : value, page: null })}
        />
        {/* After the first load a search or page change dims the list instead of replacing it. */}
        {(!data || Boolean(staff.error)) && <ResourceNotice resource={staff} what="daftar staf" />}
        {data && (
          <div aria-busy={staff.loading} className={`flex flex-col gap-5 transition-opacity ${staff.loading ? 'pointer-events-none opacity-50' : ''}`}>
            {data.items.length ? (
              <StaffList
                items={data.items}
                currentStaffId={currentStaffId}
                onEdit={(member) => open({ kind: 'edit', member })}
                onDeactivate={(member) => open({ kind: 'deactivate', member })}
                onForceOffline={(member) => open({ kind: 'offline', member })}
              />
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-4 py-10 text-center">
                <p className="max-w-full text-sm break-words text-ink-soft">
                  {data.total > 0
                    ? 'Halaman ini tidak berisi data.'
                    : search
                      ? `Tidak ada staf yang cocok dengan “${search}”${roleFilter === 'all' ? '' : ` pada peran ${STAFF_ROLE_LABEL[roleFilter]}`}.`
                      : roleFilter === 'all' ? 'Belum ada data staf.' : `Belum ada staf dengan peran ${STAFF_ROLE_LABEL[roleFilter]}.`}
                </p>
                {data.total > 0
                  ? <Button size="sm" onClick={() => setPage(1)}>Ke halaman pertama</Button>
                  : filtering && <Button size="sm" onClick={resetFilters}>Hapus filter</Button>}
              </div>
            )}
            {totalPages > 1 && (
              <nav aria-label="Pagination staf" className="flex flex-wrap items-center justify-center gap-3 border-t border-hairline pt-4">
                <Button size="sm" disabled={staff.loading || page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
                <span className="text-sm text-ink-soft tabular-nums">Halaman {page} dari {totalPages}</span>
                <Button size="sm" disabled={staff.loading || page >= totalPages} onClick={() => setPage(page + 1)}>Berikutnya</Button>
              </nav>
            )}
          </div>
        )}
      </Card>
      <Toast message={notice || null} />
      <Modal open={Boolean(action)} onClose={close} labelledBy="staff-action-title" className="max-w-xl">
        <form className="flex flex-col gap-5 p-5 sm:p-7" onSubmit={submit}>
          <Heading id="staff-action-title" size="xl">
            {action?.kind === 'create' ? 'Tambah akun staf' : action?.kind === 'edit' ? 'Edit akun staf' :
              action?.kind === 'offline' ? 'Paksa agent offline' : 'Nonaktifkan akun staf'}
          </Heading>
          {isProfile ? (
            <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Nama lengkap" htmlFor={`${id}-fullName`} error={fieldError('fullName')}><TextInput {...fieldProps('fullName')} required maxLength={100} /></Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Email staf" htmlFor={`${id}-email`} error={fieldError('email')}><TextInput {...fieldProps('email')} type="email" required maxLength={150} /></Field>
              </div>
              <Field label="Peran" htmlFor={`${id}-role`}>
                <Select id={`${id}-role`} value={role} disabled={action?.kind === 'edit'} title={action?.kind === 'edit' ? 'Peran tidak dapat diubah setelah akun dibuat' : undefined} onChange={(event) => setRole(event.target.value as ApiStaffRole)} className="h-12 disabled:cursor-not-allowed disabled:bg-field">
                  {roles.map((value) => <option key={value} value={value}>{STAFF_ROLE_LABEL[value]}</option>)}
                </Select>
              </Field>
              {role === 'AGENT' && <Field label="Kode agent" htmlFor={`${id}-employeeCode`} error={fieldError('employeeCode')}><TextInput {...fieldProps('employeeCode')} required maxLength={20} /></Field>}
              <div className="sm:col-span-2">
                <Field label={action?.kind === 'create' ? 'Password' : 'Password baru (opsional)'} htmlFor={`${id}-password`} error={fieldError('password')}>
                  <div className="relative">
                    <TextInput {...fieldProps('password')} type={showPassword ? 'text' : 'password'} autoComplete="new-password" required={action?.kind === 'create'} minLength={8} maxLength={72} className="pr-28" />
                    <button type="button" aria-pressed={showPassword} aria-label="Tampilkan password" onClick={() => setShowPassword((shown) => !shown)} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full px-3 py-1.5 text-xs font-bold text-[#c2540a] hover:bg-surface focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
                      {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                </Field>
              </div>
              {member && !member.isActive && <label className="flex items-center gap-2.5 rounded-2xl bg-surface px-4 py-3 text-sm font-medium sm:col-span-2"><input type="checkbox" name="reactivate" checked={reactivate} onChange={(event) => setReactivate(event.target.checked)} className="size-4 accent-orange" /> Aktifkan kembali akun</label>}
            </fieldset>
          ) : member && (
            <p className="rounded-2xl bg-[#fde8e8] px-4 py-3 text-sm leading-5.5">
              {action?.kind === 'deactivate'
                ? `${member.fullName} akan kehilangan akses masuk sampai akun diaktifkan kembali.`
                : member.agent?.availability === 'BUSY'
                  ? `Panggilan aktif ${member.fullName} akan diakhiri dan agent dipaksa offline.`
                  : `${member.fullName} akan berhenti menerima panggilan baru.`}
            </p>
          )}
          {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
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
