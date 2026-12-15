import { WATCHLIST_TOTALS } from '../../../data/supervisorSample'
import type { WatchAlert } from '../../../types'
import { StatCard } from '../../molecules'

export function FraudKpis({ alerts }: { alerts: WatchAlert[] }) {
  const unreviewed = alerts.filter((a) => a.type === 'FRAUD_REPORTED' && a.status === 'NEW').length
  return (
    <dl aria-label="Ringkasan keamanan hari ini" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        tone="purple"
        label="VERIFICATION_FAILED hari ini"
        value={WATCHLIST_TOTALS.verificationFailed}
        caption="Tamu gagal 3x verifikasi"
      />
      <StatCard
        tone="red"
        alert
        label="FRAUD_REPORTED hari ini"
        value={WATCHLIST_TOTALS.fraudReported}
        caption={unreviewed ? `${unreviewed} belum ditinjau` : 'Semua sudah ditinjau'}
      />
      <StatCard tone="orange" label="Kartu diblokir" value={WATCHLIST_TOTALS.cardsBlocked} caption={WATCHLIST_TOTALS.cardsBlockedDetail} />
      <StatCard
        tone="teal"
        label="Rata-rata respons alert"
        value={WATCHLIST_TOTALS.avgResponse}
        caption={WATCHLIST_TOTALS.responseTarget}
      />
    </dl>
  )
}
