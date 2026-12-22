import { Link } from 'react-router'
import { DataNotice, LoadingSkeleton, ResourceNotice } from '../../components/molecules'
import { Button, Card, Pill, Select } from '../../components/atoms'
import { PageTemplate } from '../../components/templates'
import type { useDashboardAlerts } from '../../hooks/useDashboardAlerts'
import type { useFraudHistory } from '../../hooks/useFraudHistory'
import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { ALERT_TYPE_LABEL } from '../../utilities/labels'
import { alertKey, mergeFraudAlerts } from '../../utilities/fraudAlerts'
import { supervisorRoutes } from '../../utilities/routing/workspaceRoutes'

const DATE_OPTIONS = [{ value: 'all', label: 'Semua tanggal' }, { value: '1', label: 'Hari ini' }, { value: '7', label: '7 hari terakhir' }, { value: '30', label: '30 hari terakhir' }] as const
const TYPE_OPTIONS = [{ value: 'all', label: 'Semua jenis alert' }, { value: 'FRAUD_REPORTED', label: 'Laporan fraud' }, { value: 'VERIFICATION_FAILED', label: 'Verifikasi gagal' }] as const
const LIMIT_OPTIONS = ['15', '30', '50', '100'] as const
const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })

export function FraudWatchlistPage({ stream, history }: { stream: ReturnType<typeof useDashboardAlerts>; history: ReturnType<typeof useFraudHistory> }) {
  const url = useWorkspaceSearch()
  const range = url.option('range', DATE_OPTIONS.map((option) => option.value), 'all')
  const kind = url.option('kind', TYPE_OPTIONS.map((option) => option.value), 'all')
  const limit = url.option('limit', LIMIT_OPTIONS, '15')
  const beginning = new Date()
  beginning.setHours(0, 0, 0, 0)
  const since = range === 'all' ? -Infinity : beginning.setDate(beginning.getDate() - Number(range) + 1)
  const alerts = mergeFraudAlerts(history.archive, stream.alerts)
    .filter((alert) => (kind === 'all' || alert.kind === kind) && Date.parse(alert.at) >= since)
  const visible = alerts.slice(0, Number(limit))

  return (
    <PageTemplate
      title="Security & fraud watchlist"
      description="Riwayat laporan fraud dan verifikasi gagal, dilengkapi alert realtime."
      actions={<Pill tone={stream.connected ? 'teal' : 'soft'}>{stream.connected ? 'Realtime terhubung' : 'Menunggu koneksi realtime'}</Pill>}
    >
      <Card className="gap-4" labelledBy="fraud-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="fraud-list" className="text-lg font-bold">Daftar alert</h2>
          <Button size="sm" onClick={history.refresh} disabled={history.recent.loading}>Muat ulang</Button>
        </div>
        <div className="flex flex-wrap gap-3">
          <Select aria-label="Filter tanggal alert" value={range} onChange={(event) => url.update({ range: event.target.value === 'all' ? null : event.target.value })}>
            {DATE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
          <Select aria-label="Filter jenis alert" value={kind} onChange={(event) => url.update({ kind: event.target.value === 'all' ? null : event.target.value })}>
            {TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
          <Select aria-label="Jumlah tampilan alert" value={limit} onChange={(event) => url.update({ limit: event.target.value === '15' ? null : event.target.value })}>
            {LIMIT_OPTIONS.map((option) => <option key={option} value={option}>{option} alert</option>)}
          </Select>
        </div>
        {!stream.connected && (stream.error
          ? <DataNotice loading={false} error="Koneksi realtime terputus. Riwayat tersimpan tetap dapat dilihat." onRetry={stream.retry} what="alert realtime" />
          : <LoadingSkeleton message="Menyambungkan ke layanan alert fraud…" layout="compact" />)}
        <ResourceNotice resource={history.recent} what="riwayat alert" />
        <ResourceNotice resource={history.older} what="alert dari panggilan sebelumnya" />
        <p className="text-xs text-ink-soft" aria-live="polite">Menampilkan {visible.length} dari {alerts.length} alert yang sudah ditemukan. Riwayat diperiksa per 15 panggilan.</p>
        {visible.length === 0 ? (
          !history.recent.loading && <p className="rounded-2xl bg-surface p-6 text-center text-sm text-ink-soft">{history.hasMore ? 'Belum ada alert yang cocok pada panggilan yang sudah diperiksa. Muat panggilan sebelumnya untuk melihat lebih jauh.' : 'Belum ada alert yang cocok.'}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {visible.map((alert) => (
              <li key={alertKey(alert)}>
                <Link to={`${supervisorRoutes.Riwayat}/${encodeURIComponent(alert.callUuid)}`} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 transition hover:bg-[#fff1e6] focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
                  <div className="min-w-0 flex-1 basis-52">
                    <Pill tone={alert.kind === 'FRAUD_REPORTED' ? 'red' : 'orange'}>{ALERT_TYPE_LABEL[alert.kind]}</Pill>
                    <p className="mt-2 break-all font-mono text-xs font-medium text-ink-soft">{alert.callUuid}</p>
                    <p className="mt-1 text-xs text-ink-soft">{alert.agentId === null ? 'Belum ditugaskan' : `Agent #${alert.agentId}`} · <time dateTime={alert.at}>{dateTime.format(new Date(alert.at))}</time></p>
                  </div>
                  <span className="text-[13px] font-bold text-[#c2540a]">Lihat detail panggilan</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {history.hasMore && <div className="flex justify-center"><Button size="sm" disabled={history.older.loading || Boolean(history.older.error)} onClick={history.loadMore}>Muat panggilan sebelumnya</Button></div>}
      </Card>
    </PageTemplate>
  )
}
