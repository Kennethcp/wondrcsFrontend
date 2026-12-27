import type { CallRecord } from '../../../types'
import { Card, Heading } from '../../atoms'
import { CallRow, LoadingSkeleton } from '../../molecules'

export function RecentCallsCard({ calls, loading = false, unavailable = false, onOpenCall, onOpenHistory }: { calls: CallRecord[]; loading?: boolean; unavailable?: boolean; onOpenCall: (id: string) => void; onOpenHistory: () => void }) {
  return (
    <Card className="h-full gap-2" labelledBy="home-history">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-3">
        <Heading id="home-history" size="lg">
          Riwayat panggilan hari ini
        </Heading>
        <button type="button" onClick={onOpenHistory} className="shrink-0 text-[13px] leading-4.5 font-bold text-[#c2540a] hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
          Lihat semua riwayat
        </button>
        {calls.length > 0 && <p className="basis-full text-[13px] leading-4.5 text-ink-soft">Tekan panggilan untuk melihat detailnya.</p>}
      </div>
      {loading && calls.length === 0 ? <LoadingSkeleton message="Memuat riwayat panggilan hari ini…" /> : unavailable && calls.length === 0 ? <p className="text-sm text-ink-soft">Riwayat belum dapat dimuat.</p> : calls.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-5 text-sm text-ink-soft">Belum ada panggilan hari ini.</p>
      ) : (
        <ul className="@container flex min-w-0 flex-col gap-2">
          {calls.map((call) => (
            <CallRow key={call.id} call={call} onOpen={() => onOpenCall(call.id)} />
          ))}
        </ul>
      )}
    </Card>
  )
}
