import type { FraudTotals } from '../../../hooks/useFraudWatchlist'
import { StatCard } from '../../molecules'

/** Today's security figures, counted from the calls' events and the live stream. */
export function FraudKpis({ totals, streaming }: { totals: FraudTotals; streaming: boolean }) {
  return (
    <dl aria-label="Ringkasan keamanan hari ini" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard tone="purple" label="VERIFICATION_FAILED hari ini" value={totals.verificationFailed} caption="Tamu gagal 3x verifikasi" />
      <StatCard
        tone="red"
        alert={totals.fraudReported > 0}
        label="FRAUD_REPORTED hari ini"
        value={totals.fraudReported}
        caption="Dilaporkan agent saat panggilan"
      />
      <StatCard tone="orange" label="Kartu diblokir hari ini" value={totals.cardsBlocked} caption="Blokir instan via Core Banking" />
      <StatCard
        tone="teal"
        label="Alert live sesi ini"
        value={totals.live}
        caption={streaming ? 'Stream SSE tersambung' : 'Stream terputus · menyambung ulang'}
      />
    </dl>
  )
}
