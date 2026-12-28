import { formatPercent } from '../../../utilities/format'
import { StatCard } from '../../molecules'

/** Today's MISSED/FAILED counts and how many already have a follow-up ticket. */
export function RecoveryKpis({ missed, failed, handled }: { missed: number; failed: number; handled: number }) {
  const total = missed + failed
  return (
    <dl aria-label="Ringkasan recovery hari ini" className="grid gap-4 sm:grid-cols-3">
      <StatCard tone="orange" label="Tidak terjawab hari ini" value={missed} caption="Timeout antrean / ditolak" />
      <StatCard tone="red" alert={failed > 0} label="Gagal tersambung hari ini" value={failed} caption="Koneksi audio gagal tersambung" />
      <StatCard
        tone="teal"
        label="Sudah ditindaklanjuti"
        value={handled}
        caption={total ? `${formatPercent(Math.min(1, handled / total))} dari ${total} panggilan · sudah ada tiket` : 'Belum ada panggilan terlewat'}
      />
    </dl>
  )
}
