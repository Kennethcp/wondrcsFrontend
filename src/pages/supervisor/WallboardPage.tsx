import { useState } from 'react'
import { forceAgentOffline } from '../../api/endpoints'
import { errorMessage } from '../../api/http'
import { toFloorAgent } from '../../api/mappers'
import { ResourceNotice } from '../../components/molecules'
import { LivePill } from '../../components/organisms/supervisor'
import { AgentStatusGrid, FloorKpis, ForceOfflineModal, QueueOverview, SlaBreachCard } from '../../components/organisms/wallboard'
import { PageTemplate, WallboardTemplate } from '../../components/templates'
import { SNAPSHOT_POLL_MS, type SupervisorLive } from '../../hooks/useSupervisorLive'
import { floorView, slaBreaches } from '../../lib/supervisor'
import { longDate, timeOfDay } from '../../lib/time'
import type { QueuedCall } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Live Floor Wallboard".
// Data: the SSE stream (GET /api/dashboard/stream), or GET /api/dashboard/snapshot polled while it is down.

export function WallboardPage({
  live,
  queue,
  now,
  notify,
}: {
  live: SupervisorLive
  queue: QueuedCall[]
  now: number
  notify: (message: string) => void
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const snap = live.snapshot.data?.snapshot
  const views = (snap?.agents.roster ?? []).map((r) => floorView(toFloorAgent(r), now))
  const confirming = views.find((v) => v.agent.id === confirmId) ?? null

  const forceOffline = async () => {
    if (!confirming) return
    setBusy(true)
    try {
      // The backend refuses (409) to take an agent on a call offline unless the call is ended too.
      await forceAgentOffline(Number(confirming.agent.id), confirming.status === 'BUSY')
      notify(`${confirming.agent.name} dipaksa offline`)
      setConfirmId(null)
      live.snapshot.reload()
    } catch (e) {
      notify(`Gagal memaksa offline: ${errorMessage(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageTemplate
      title="Live floor wallboard"
      description={`Read-only · ${live.streaming ? 'real-time (SSE)' : `diperbarui tiap ${SNAPSHOT_POLL_MS / 1000} detik`} · ${longDate(now)} ${timeOfDay(now)}`}
      actions={<LivePill via={live.streaming ? 'SSE' : `${SNAPSHOT_POLL_MS / 1000} dtk`} />}
    >
      <ResourceNotice resource={live.snapshot} what="data wallboard" />
      {snap && (
        <WallboardTemplate
          queues={<QueueOverview calls={queue} now={now} />}
          alerts={<SlaBreachCard breaches={slaBreaches(queue, now)} />}
          kpis={<FloorKpis views={views} today={snap.today} activeCalls={snap.activeCalls} />}
          agents={<AgentStatusGrid views={views} onForceOffline={setConfirmId} />}
        />
      )}
      <ForceOfflineModal view={confirming} pending={busy} onClose={() => setConfirmId(null)} onConfirm={forceOffline} />
    </PageTemplate>
  )
}
