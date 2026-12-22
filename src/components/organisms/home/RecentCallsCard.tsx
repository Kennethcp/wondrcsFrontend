import type { CallRecord } from '../../../types'
import { Card, Heading } from '../../atoms'
import { CallRow, LoadingSkeleton } from '../../molecules'

export function RecentCallsCard({ calls, loading = false, unavailable = false, onOpenHistory }: { calls: CallRecord[]; loading?: boolean; unavailable?: boolean; onOpenHistory: () => void }) {
  return (
    <Card className="h-full gap-2" labelledBy="home-history">
      <div className="flex items-center justify-between gap-2 pb-3">
        <Heading id="home-history" size="lg">
          Riwayat panggilan hari ini
        </Heading>
        <button type="button" onClick={onOpenHistory} className="text-[13px] leading-4.5 font-bold text-[#c2540a] hover:underline">
          Lihat semua riwayat
        </button>
      </div>
      {loading && calls.length === 0 ? <LoadingSkeleton message="Memuat riwayat panggilan hari ini…" /> : unavailable && calls.length === 0 ? <p className="text-sm text-ink-soft">Riwayat belum dapat dimuat.</p> : calls.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-5 text-sm text-ink-soft">Belum ada panggilan hari ini.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {calls.map((call) => (
            <CallRow key={call.id} call={call} />
          ))}
        </ul>
      )}
    </Card>
  )
}
