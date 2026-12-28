import { useState } from 'react'
import { forceAgentOffline } from '../../api/endpoints'
import { Button, Card } from '../../components/atoms'
import { Modal } from '../../components/molecules'
import { api, errorMessage } from '../../api/http'
import { toFloorAgent } from '../../api/mappers'
import { ResourceNotice } from '../../components/molecules'
import { LivePill } from '../../components/organisms/supervisor'
import { AgentStatusGrid, FloorKpis, ForceOfflineModal, QueueOverview, SlaBreachCard } from '../../components/organisms/wallboard'
import { PageTemplate, WallboardTemplate } from '../../components/templates'
import { SNAPSHOT_POLL_MS, type SupervisorLive } from '../../hooks/useSupervisorLive'
import { categoryLabel } from '../../utilities/labels'
import { floorView, slaBreaches } from '../../utilities/supervisor'
import { timeOfDay } from '../../utilities/time'
import { longDate } from '../../utilities/date'
import type { QueuedCall } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Live Floor Wallboard".
// Data: GET /api/dashboard/snapshot, polled (the SSE stream comes in a later step).

export function WallboardPage({
  live,
  canCancel,
  queue,
  now,
  notify,
}: {
  live: SupervisorLive
  canCancel: boolean
  queue: QueuedCall[]
  now: number
  notify: (message: string) => void
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] = useState<QueuedCall | null>(null)
  const [cancelling, setCancelling] = useState(false)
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

  async function cancelQueued() {
    if (!cancelTarget || cancelling) return
    setCancelling(true)
    try {
      await api('/api/calls/:uuid/cancel-queued', { method: 'POST', params: { uuid: cancelTarget.id } })
      setCancelTarget(null)
      live.snapshot.reload()
      notify('Panggilan dibatalkan dari antrean.')
    } catch (error) {
      notify(errorMessage(error))
    } finally {
      setCancelling(false)
    }
  }

  return (
    <PageTemplate
      title="Live floor wallboard"
      description={`Read-only · diperbarui tiap ${SNAPSHOT_POLL_MS / 1000} detik · ${longDate(now)} ${timeOfDay(now)}`}
      actions={<LivePill via={`${SNAPSHOT_POLL_MS / 1000} dtk`} />}
    >
      <ResourceNotice resource={live.snapshot} what="data wallboard" layout="cards" />
      {snap && (
        <WallboardTemplate
          queues={<QueueOverview calls={queue} now={now} />}
          alerts={<SlaBreachCard breaches={slaBreaches(queue, now)} />}
          kpis={<FloorKpis views={views} today={snap.today} activeCalls={snap.activeCalls} />}
          agents={<AgentStatusGrid views={views} onForceOffline={setConfirmId} />}
        />
      )}
      {canCancel && queue.length > 0 && (
        <Card className="gap-3">
          <h2 className="font-semibold">Panggilan dalam antrean</h2>
          {queue.map((call) => (
            <div key={call.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{call.caller} · {categoryLabel(call.category)}</span>
              <Button variant="outline" onClick={() => setCancelTarget(call)}>Batalkan antrean</Button>
            </div>
          ))}
        </Card>
      )}
      <Modal open={Boolean(cancelTarget)} labelledBy="cancel-queue-title" onClose={() => { if (!cancelling) setCancelTarget(null) }}>
        <div className="flex flex-col gap-4 p-6">
          <h2 id="cancel-queue-title" className="text-xl font-semibold">Batalkan panggilan dalam antrean?</h2>
          <p>{cancelTarget?.caller} akan dikeluarkan dari antrean.</p>
          <div className="flex gap-3">
            <Button variant="outline" disabled={cancelling} onClick={() => setCancelTarget(null)}>Kembali</Button>
            <Button variant="danger" disabled={cancelling} onClick={() => void cancelQueued()}>{cancelling ? 'Membatalkan panggilan…' : 'Batalkan panggilan'}</Button>
          </div>
        </div>
      </Modal>
      <ForceOfflineModal view={confirming} pending={busy} onClose={() => setConfirmId(null)} onConfirm={forceOffline} />
    </PageTemplate>
  )
}
