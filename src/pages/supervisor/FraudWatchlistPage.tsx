import { Card, Pill } from '../../components/atoms'
import { PageTemplate } from '../../components/templates'
import type { useDashboardAlerts } from '../../hooks/useDashboardAlerts'
import { ALERT_TYPE_LABEL, humanize } from '../../lib/labels'

export function FraudWatchlistPage({ stream }: { stream: ReturnType<typeof useDashboardAlerts> }) {
  return (
    <PageTemplate
      title="Security & fraud watchlist"
      description="Alert penipuan dan verifikasi gagal yang diterima sejak dashboard dibuka."
      actions={<Pill tone={stream.connected ? 'teal' : 'soft'}>{stream.connected ? 'Terhubung' : 'Menunggu koneksi'}</Pill>}
    >
      <Card>
        {stream.alerts.length === 0 ? <p>Belum ada alert yang diterima pada sesi ini.</p> : (
          <ul className="divide-y divide-hairline">
            {stream.alerts.map((alert) => (
              <li key={`${alert.callUuid}-${alert.kind}-${alert.at}`} className="flex flex-wrap items-center gap-3 py-3">
                <Pill tone="red">{ALERT_TYPE_LABEL[alert.kind] ?? humanize(alert.kind)}</Pill>
                <time dateTime={alert.at}>{new Date(alert.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</time>
                <span className="break-all">Panggilan {alert.callUuid}</span>
                {alert.agentId !== null && <span>Agent #{alert.agentId}</span>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </PageTemplate>
  )
}
