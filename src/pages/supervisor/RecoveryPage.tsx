import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { useState } from 'react'
import { toRecoveryItem } from '../../api/mappers'
import { ResourceNotice } from '../../components/molecules'
import { RecoveryKpis, RecoveryQueueCard } from '../../components/organisms/recovery'
import { PageTemplate } from '../../components/templates'
import type { SupervisorLive } from '../../hooks/useSupervisorLive'
import { categoryLabel } from '../../utilities/labels'
import { recoveryOrder } from '../../lib/supervisor'
import type { RecoveryKind } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Recovery Queue".
// Data: GET /api/dashboard/callbacks (today, Asia/Jakarta). The backend has no
// callback-attempt or assignment endpoints yet, so the list is read-only.

export function RecoveryPage({ live }: { live: SupervisorLive }) {
  const url = useWorkspaceSearch()
  const kind = url.option<RecoveryKind>('kind', ['MISSED', 'FAILED'], 'MISSED')
  const setKind = (kind: RecoveryKind) => url.update({ kind })
  const [query, setQuery] = useState('')

  const recovery = (live.callbacks.data?.open.items ?? []).map(toRecoveryItem)
  const q = query.trim().toLowerCase()
  const items = recovery
    .filter((r) => r.kind === kind)
    .filter((r) => !q || `${r.caller} ${r.reference} ${categoryLabel(r.category)} ${r.reason}`.toLowerCase().includes(q))
    .sort(recoveryOrder)
  const counts = {
    MISSED: recovery.filter((r) => r.kind === 'MISSED').length,
    FAILED: recovery.filter((r) => r.kind === 'FAILED').length,
  }
  const today = live.snapshot.data?.snapshot.today

  return (
    <PageTemplate
      title="Recovery panggilan terlewat & terputus"
      description="Panggilan tidak terjawab dan gagal tersambung hari ini yang belum punya tiket · prioritaskan kategori darurat"
    >
      <ResourceNotice resource={live.callbacks} what="daftar recovery" />
      {live.callbacks.data && (
        <>
          <RecoveryKpis
            missed={today?.missed ?? counts.MISSED}
            failed={today?.failed ?? counts.FAILED}
            handled={live.callbacks.data.handledTotal}
          />
          <RecoveryQueueCard items={items} counts={counts} kind={kind} onKindChange={setKind} query={query} onQueryChange={setQuery} />
        </>
      )}
    </PageTemplate>
  )
}
