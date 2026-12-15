import { useState } from 'react'
import { getCall, getPlaybackUrl, getRecording, listRecordings } from '../../api/endpoints'
import { apiOrigin, errorMessage } from '../../api/http'
import { toRecording, toRecordingDetail } from '../../api/mappers'
import { DataNotice, SegmentedControl } from '../../components/molecules'
import { RecordingListCard, RecordingPlayerCard, VoipDiagnosticsCard } from '../../components/organisms/qa'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { useResource } from '../../hooks/useResource'

// Built from Dashboard - Copy.figcraft › "Supervisor – QA, Rekaman & Diagnostik VoIP".
// Data: GET /api/recordings, GET /api/calls/:uuid/recording (markers, consent proof),
// GET /api/calls/:uuid (ICE path) and GET /api/calls/:uuid/recording-url (audited playback).
// The low-rating inbox of the design is left out: the backend has no rating endpoint.

const RANGES = [
  { value: '1', label: 'Hari ini' },
  { value: '7', label: '7 hari' },
  { value: '30', label: '30 hari' },
] as const
type Range = (typeof RANGES)[number]['value']

export function QaRecordingPage({ notify }: { notify: (message: string) => void }) {
  const [range, setRange] = useState<Range>('7')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const recordings = useResource(`recordings:${range}`, async (signal) => {
    const from = new Date(new Date().setHours(0, 0, 0, 0) - (Number(range) - 1) * 86_400_000).toISOString()
    const page = await listRecordings({ from, pageSize: 50 }, signal)
    return { items: page.items.map(toRecording), total: page.total }
  })
  const items = recordings.data?.items ?? []
  const recording = items.find((r) => r.id === selectedId) ?? items[0] ?? null

  // Read the id outside the loader: the React Compiler memoizes on what the closure reads,
  // and `recording!.id` there would be evaluated on every render, also while nothing is loaded.
  const recordingId = recording?.id ?? null
  const detail = useResource(recordingId ? `recording:${recordingId}` : null, async (signal) => {
    const uuid = recordingId ?? ''
    const [d, call] = await Promise.all([getRecording(uuid, signal), getCall(uuid, signal).catch(() => null)])
    return toRecordingDetail(d, call)
  })

  const shown = items.length
  const total = recordings.data?.total ?? 0

  return (
    <PageTemplate
      title="QA, rekaman & diagnostik VoIP"
      description="Pemutaran rekaman yang disetujui nasabah · setiap akses diaudit"
      actions={<SegmentedControl options={RANGES} value={range} onChange={setRange} label="Rentang rekaman" size="lg" />}
    >
      <DataNotice
        loading={recordings.loading}
        error={recordings.error ? errorMessage(recordings.error) : null}
        onRetry={recordings.reload}
        what="daftar rekaman"
      />
      {recordings.data && (
        <SplitTemplate
          main={
            recording ? (
              <>
                <RecordingPlayerCard
                  key={recording.id}
                  recording={recording}
                  detail={detail.data}
                  onError={notify}
                  requestLink={async () => {
                    try {
                      const link = await getPlaybackUrl(recording.id)
                      return { src: `${apiOrigin()}${link.url}`, issuedAt: Date.now(), expiresAt: Date.parse(link.expiresAt) }
                    } catch (e) {
                      notify(`Rekaman tidak bisa diputar: ${errorMessage(e)}`)
                      return null
                    }
                  }}
                />
                {detail.error ? (
                  <DataNotice loading={false} error={errorMessage(detail.error)} onRetry={detail.reload} what="detail rekaman" />
                ) : (
                  <VoipDiagnosticsCard network={detail.data?.network} />
                )}
              </>
            ) : (
              <p className="rounded-[20px] bg-white px-6 py-12 text-center text-sm text-ink-soft shadow-card">
                Pilih rentang lain atau tunggu rekaman baru.
              </p>
            )
          }
          aside={
            <RecordingListCard
              recordings={items}
              selectedId={recording?.id ?? null}
              onSelect={setSelectedId}
              caption={total > shown ? `${shown} terbaru dari ${total} rekaman` : `${total} rekaman · terbaru di atas`}
            />
          }
        />
      )}
    </PageTemplate>
  )
}
