// Loudness profile of a recording for the waveform scrubber, computed in the browser
// from the downloaded audio (the backend serves only the Ogg/Opus file).

/** Speech has no content above 4 kHz worth drawing, so decode at 8 kHz to keep memory low. */
const DECODE_RATE = 8_000

/** RMS loudness of `samples` in `buckets` equal slices, scaled so the loudest slice is 1. */
export function loudness(samples: Float32Array, buckets: number): number[] {
  const levels: number[] = []
  for (let b = 0; b < buckets; b++) {
    const start = Math.floor((b * samples.length) / buckets)
    const end = Math.max(start + 1, Math.floor(((b + 1) * samples.length) / buckets))
    let sum = 0
    for (let i = start; i < end && i < samples.length; i++) sum += samples[i] * samples[i]
    levels.push(Math.sqrt(sum / (end - start)))
  }
  const loudest = Math.max(...levels)
  return loudest > 0 ? levels.map((l) => l / loudest) : levels
}

/** Resamples `levels` to `count` bars, keeping the loudest slice under each bar. */
export function toBars(levels: readonly number[], count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const start = Math.floor((i * levels.length) / count)
    const end = Math.max(start + 1, Math.floor(((i + 1) * levels.length) / count))
    return Math.max(...levels.slice(start, end))
  })
}

/** Decodes compressed audio (a copy of `data` is decoded; `data` stays usable) into its loudness profile. */
export async function decodeLoudness(data: ArrayBuffer, buckets = 480): Promise<number[]> {
  const context = new OfflineAudioContext(1, 1, DECODE_RATE)
  const audio = await context.decodeAudioData(data.slice(0))
  return loudness(audio.getChannelData(0), buckets)
}
