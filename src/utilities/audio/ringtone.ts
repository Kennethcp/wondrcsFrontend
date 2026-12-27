// The ringtone of an incoming call, generated like the hold melody so there is no audio file to download.

/** One ring: two short two-tone bursts, then silence up to 3 s. */
const RING_SECONDS = 3
const BURSTS = [0, 0.6]
const BURST_SECONDS = 0.45

export function createRingtoneBuffer(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * RING_SECONDS), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (const start of BURSTS) {
    const first = Math.round(start * context.sampleRate)
    for (let i = 0; i < BURST_SECONDS * context.sampleRate; i++) {
      const time = i / context.sampleRate
      const envelope = Math.max(0, Math.min(time / 0.02, (BURST_SECONDS - time) / 0.08, 1))
      samples[first + i] = 0.14 * envelope * (Math.sin(2 * Math.PI * 659.25 * time) + Math.sin(2 * Math.PI * 830.61 * time))
    }
  }
  return buffer
}

/** Rings on the default speaker until the returned function is called. The buffer loops by itself, so it needs no timer. */
export function playRingtone(): () => void {
  if (typeof AudioContext === 'undefined') return () => {}
  const context = new AudioContext()
  const source = context.createBufferSource()
  source.buffer = createRingtoneBuffer(context)
  source.loop = true
  source.connect(context.destination)
  source.start()
  // A browser keeps a page silent until its first click or key press, e.g. right after a reload.
  const resume = () => void context.resume().catch(() => undefined)
  resume()
  window.addEventListener('pointerdown', resume)
  window.addEventListener('keydown', resume)
  return () => {
    window.removeEventListener('pointerdown', resume)
    window.removeEventListener('keydown', resume)
    source.stop()
    void context.close().catch(() => undefined)
  }
}
