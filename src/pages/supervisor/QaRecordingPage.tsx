import { useState } from 'react'
import { Pill } from '../../components/atoms'
import { LowRatingInbox, RecordingPlayerCard, VoipDiagnosticsCard, type RecordingAudit } from '../../components/organisms/qa'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { RECORDINGS, SUPERVISOR, teamAgent } from '../../data/supervisorSample'
import type { SupervisorActions, SupervisorState } from '../../hooks/useSupervisorDashboard'

// Built from Dashboard - Copy.figcraft › "Supervisor – QA, Rekaman & Diagnostik VoIP".

export function QaRecordingPage({
  state,
  actions,
  notify,
}: {
  state: SupervisorState
  actions: SupervisorActions
  notify: (message: string) => void
}) {
  const [recordingId, setRecordingId] = useState(RECORDINGS[0].id)
  // Every time a recording is opened it is logged as RECORDING_ACCESSED.
  const [audit, setAudit] = useState<RecordingAudit>(() => ({
    by: SUPERVISOR.shortName,
    at: Date.now(),
    reason: 'QA sampling',
  }))
  const recording = RECORDINGS.find((r) => r.id === recordingId) ?? RECORDINGS[0]

  return (
    <PageTemplate
      title="QA, rekaman & diagnostik VoIP"
      description="Pemutaran rekaman yang disetujui nasabah · setiap akses diaudit"
      actions={
        <Pill tone="purple" size="md">
          Phase 2
        </Pill>
      }
    >
      <SplitTemplate
        main={
          <>
            <RecordingPlayerCard key={recording.id} recording={recording} agentName={teamAgent(recording.agentId).name} audit={audit} />
            <VoipDiagnosticsCard network={recording.network} />
          </>
        }
        aside={
          <LowRatingInbox
            ratings={state.ratings}
            playingRecordingId={recording.id}
            onPlay={(rating) => {
              if (!rating.recordingId) return
              setRecordingId(rating.recordingId)
              setAudit({
                by: SUPERVISOR.shortName,
                at: Date.now(),
                reason: 'Tindak lanjut rating rendah',
              })
            }}
            onContact={(rating) => {
              actions.contactRating(rating.id)
              notify(`Tindak lanjut ${rating.customer} dicatat · nasabah akan dihubungi`)
            }}
          />
        }
      />
    </PageTemplate>
  )
}
