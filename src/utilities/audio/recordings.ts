import type { ApiRecording } from '../../api/types'

/** Only retained, unpurged recordings are available for playback. */
export function isRecordingAvailable(recording: Pick<ApiRecording, 'purgedAt' | 'retainUntil'>, now = Date.now()) {
  return !recording.purgedAt && Date.parse(recording.retainUntil) > now
}
