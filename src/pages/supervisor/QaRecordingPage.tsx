import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getCall, getCallEvents, getPlaybackUrl, getRecording, listRecordings } from '../../api/endpoints'
import { apiOrigin, errorMessage, UserFacingError } from '../../api/http'
import { toCallTimelineEvent, toRecording, toRecordingDetail } from '../../api/mappers'
import { DataNotice, SegmentedControl } from '../../components/molecules'
import { RecordingListCard, RecordingPlayerCard, RecordingTimelineCard, VoipDiagnosticsCard, type RecordingPlayerHandle } from '../../components/organisms/qa'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { useResource } from '../../hooks/useResource'
import { isRecordingAvailable } from '../../utilities/audio/recordings'
import { Button } from '../../components/atoms'
import type { QaRecording } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – QA, Rekaman & Diagnostik VoIP".
// Data: GET /api/recordings, GET /api/calls/:uuid/recording (markers, consent proof),
// GET /api/calls/:uuid (ICE path), GET /api/calls/:uuid/events (event timeline), and
// GET /api/calls/:uuid/recording-url (audited playback).
// The low-rating inbox of the design is left out: the backend has no rating endpoint.

const RANGES = [
  { value: '1', label: 'Hari ini' },
  { value: '7', label: '7 hari' },
  { value: '30', label: '30 hari' },
] as const
type Range = (typeof RANGES)[number]['value']
const PAGE_SIZE = 10

export function QaRecordingPage({ notify }: { notify: (message: string) => void }) {
  const url = useWorkspaceSearch()
  const [searchParams] = useSearchParams()
  const linkedId = searchParams.get('callUuid') || null
  const range = url.option<Range>('range', RANGES.map((item) => item.value), '7')
  const page = url.page()
  // Keep the recording in the player while the list changes page or range.
  const [selected, setSelected] = useState<QaRecording | null>(null)
  const [playback, setPlayback] = useState<{ recordingId: string; position: number } | null>(null)
  const player = useRef<RecordingPlayerHandle>(null)

  const recordings = useResource(`recordings:${range}:${page}`, async (signal) => {
    const from = new Date(new Date().setHours(0, 0, 0, 0) - (Number(range) - 1) * 86_400_000).toISOString()
    const result = await listRecordings({ from, page, pageSize: PAGE_SIZE }, signal)
    return { ...result, items: result.items.map(toRecording) }
    // Keep the current page on screen while the next one loads: only the list shows it is loading.
  }, { keepPrevious: true })
  const items = recordings.data?.items ?? []
  // A history link can select a recording outside the current date range or list page.
  const listedRecording = linkedId ? items.find((item) => item.id === linkedId) ?? null : selected ?? items[0] ?? null
  const recordingId = linkedId ?? listedRecording?.id ?? null
  const detail = useResource(recordingId ? `recording:${recordingId}` : null, async (signal) => {
    const uuid = recordingId ?? ''
    const [d, call] = await Promise.all([getRecording(uuid, signal), getCall(uuid, signal).catch(() => null)])
    if (d.recording.callUuid !== uuid) throw new UserFacingError('Rekaman tidak cocok dengan panggilan ini.')
    return { detail: toRecordingDetail(d, call), recording: toRecording(d.recording), available: isRecordingAvailable(d.recording) }
  })
  const linkedRecording = detail.data?.available && !detail.error ? detail.data.recording : null
  const recording = linkedId ? linkedRecording : listedRecording
  const eventId = recording?.id ?? null
  const events = useResource(eventId ? `recording-events:${eventId}` : null, async (signal) => {
    const result = await getCallEvents(eventId ?? '', signal)
    return result.map(toCallTimelineEvent).sort((a, b) => a.at - b.at)
  })

  const total = recordings.data?.total ?? 0
  // The page asked for while it loads; the page the backend returned once it has.
  const currentPage = recordings.loading ? page : (recordings.data?.page ?? page)
  const pageSize = recordings.data?.pageSize ?? PAGE_SIZE
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const first = ((recordings.data?.page ?? page) - 1) * pageSize + 1
  const last = first + items.length - 1
  const caption = recordings.loading
    ? 'Memuat daftar rekaman…'
    : items.length ? `Menampilkan ${first}–${last} dari ${total} rekaman` : `${total} rekaman`

  function changePage(next: number) {
    // Keep playback, details and timeline on the current recording.
    if (!selected && recording) setSelected(recording)
    url.update({ page: next })
  }

  function changeRange(next: Range) {
    if (next === range) return
    if (!selected && recording) setSelected(recording)
    url.update({ range: next, page: null })
  }

  function selectRecording(next: string) {
    if (next === recordingId) return
    setPlayback(null)
    setSelected(items.find((r) => r.id === next) ?? null)
    if (linkedId) url.update({ callUuid: null })
  }

  function clearLinkedRecording() {
    setSelected(null)
    setPlayback(null)
    url.update({ callUuid: null })
  }

  return (
    <PageTemplate
      title="QA, rekaman & diagnostik VoIP"
      description="Pemutaran rekaman yang disetujui nasabah · setiap akses diaudit"
      actions={<SegmentedControl options={RANGES} value={range} onChange={changeRange} label="Rentang rekaman" size="lg" />}
    >
      <DataNotice
        loading={recordings.loading && !recordings.data}
        error={recordings.error ? errorMessage(recordings.error) : null}
        onRetry={recordings.reload}
        what="daftar rekaman"
      />
      {(recordings.data || linkedId) && (
        <SplitTemplate
          asideFirstOnMobile
          main={
            recording ? (
              <>
                {linkedId && recordings.data && !listedRecording && <p role="status" className="text-xs text-ink-soft">Rekaman terkait berada di luar halaman atau rentang daftar saat ini.</p>}
                <RecordingPlayerCard
                  key={recording.id}
                  ref={player}
                  recording={recording}
                  detail={detail.data?.detail}
                  onError={notify}
                  onPlaybackPositionChange={(position) => setPlayback({ recordingId: recording.id, position })}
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
                <RecordingTimelineCard
                  events={events}
                  startedAt={recording.at}
                  durationSeconds={recording.durationSeconds}
                  verified={recording.verification === 'VERIFIED'}
                  playbackPosition={playback?.recordingId === recording.id ? playback.position : null}
                  onSeek={(second) => player.current?.seek(second)}
                />
                {detail.loading || detail.error ? (
                  <DataNotice loading={detail.loading} error={detail.error ? errorMessage(detail.error) : null} onRetry={detail.reload} what="detail rekaman" />
                ) : (
                  <VoipDiagnosticsCard network={detail.data?.detail.network} />
                )}
              </>
            ) : linkedId ? (
              <div className="flex flex-col gap-3">
                <DataNotice loading={detail.loading} error={detail.error ? errorMessage(detail.error) : null} onRetry={detail.reload} what="rekaman terkait" />
                {detail.data?.available === false && <p className="rounded-[20px] bg-white px-6 py-8 text-center text-sm text-ink-soft shadow-card">Rekaman panggilan ini sudah tidak tersedia.</p>}
                {!detail.loading && <div className="flex justify-center"><Button size="sm" onClick={clearLinkedRecording}>Kembali ke daftar rekaman</Button></div>}
              </div>
            ) : (
              <p className="rounded-[20px] bg-white px-6 py-12 text-center text-sm text-ink-soft shadow-card">
                Pilih rentang lain atau tunggu rekaman baru.
              </p>
            )
          }
          aside={recordings.data && (
            <RecordingListCard
              recordings={items}
              selectedId={recording?.id ?? null}
              onSelect={selectRecording}
              caption={caption}
              page={currentPage}
              totalPages={totalPages}
              loading={recordings.loading}
              onPageChange={changePage}
            />
          )}
        />
      )}
    </PageTemplate>
  )
}
