// The melody of the Beranda speaker test.

const NOTES = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66]
const NOTE_SECONDS = 0.5
export const HOLD_MUSIC_SECONDS = NOTES.length * NOTE_SECONDS

/** One pass of the melody (4 s), soft attack and release on each note. */
export function createHoldMusicBuffer(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * HOLD_MUSIC_SECONDS), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const time = i / context.sampleRate
    const note = Math.min(NOTES.length - 1, Math.floor(time / NOTE_SECONDS))
    const elapsed = time - note * NOTE_SECONDS
    const envelope = Math.max(0, Math.min(elapsed / 0.03, (NOTE_SECONDS - elapsed) / 0.14, 1))
    samples[i] = 0.12 * envelope * Math.sin(2 * Math.PI * NOTES[note]! * elapsed)
  }
  return buffer
}
