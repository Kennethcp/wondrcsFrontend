import { useState } from 'react'
import { DataNotice } from '../../components/molecules'
import { AlertDetailCard, AlertListCard, FraudKpis, type AlertFilter } from '../../components/organisms/fraud'
import { LivePill } from '../../components/organisms/supervisor'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { errorMessage } from '../../api/http'
import { useFraudWatchlist } from '../../hooks/useFraudWatchlist'
import type { SupervisorLive } from '../../hooks/useSupervisorLive'

// Built from Dashboard - Copy.figcraft › "Supervisor – Security & Fraud Watchlist".
// Live alerts come on the SSE stream; today's earlier alerts are rebuilt from the
// calls' event trails. The backend keeps no review state for alerts, so there are
// no "reviewed/closed" actions.

export function FraudWatchlistPage({ live, now }: { live: SupervisorLive; now: number }) {
  const { alerts, totals, scan, partial } = useFraudWatchlist(live, now)
  const [filter, setFilter] = useState<AlertFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const shown = alerts.filter((a) => filter === 'all' || a.type === filter)
  const selected = alerts.find((a) => a.id === selectedId) ?? shown[0] ?? null

  return (
    <PageTemplate
      title="Security & fraud watchlist"
      description="Alert real-time untuk VERIFICATION_FAILED (3x gagal) dan FRAUD_REPORTED"
      actions={<LivePill via={live.streaming ? 'SSE' : 'menyambung…'} />}
    >
      <DataNotice
        loading={scan.loading}
        error={scan.error ? errorMessage(scan.error) : null}
        onRetry={scan.reload}
        what="riwayat alert hari ini"
      />
      {partial && (
        <p role="status" className="rounded-2xl bg-[#fff4e5] px-4 py-3 text-[13px] leading-5 text-[#8a3d0f]">
          Volume panggilan hari ini besar: hanya panggilan terbaru yang dipindai. Alert baru tetap masuk lewat stream.
        </p>
      )}
      <FraudKpis totals={totals} streaming={live.streaming} />
      <SplitTemplate
        stickyAside
        main={
          <AlertListCard alerts={shown} filter={filter} onFilterChange={setFilter} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
        }
        aside={<AlertDetailCard alert={selected} />}
      />
    </PageTemplate>
  )
}
