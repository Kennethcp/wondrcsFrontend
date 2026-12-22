import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { formatClock } from '../../utilities/time'
import { toBars } from '../../utilities/audio/waveform'

/** Bar width and pitch (px) and the inset of the first/last bar, as in the design. */
const BAR = 4
const PITCH = 8.5
const INSET = 20

const barsFor = (width: number) => Math.max(16, Math.floor((width - 2 * INSET + (PITCH - BAR)) / PITCH))

/**
 * Sound-wave scrubber: one bar per slice of the recording, the played part in orange,
 * a playhead, the time under the pointer and a range input for keyboard/screen readers.
 * Without `levels` (audio not loaded yet) it shows flat bars and `status`.
 */
export function Waveform({
  levels,
  position,
  duration,
  onSeek,
  status,
}: {
  /** Loudness 0–1 per slice, or null while the audio is not decoded. */
  levels: readonly number[] | null
  position: number
  duration: number
  onSeek: (second: number) => void
  status: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(96)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setCount(barsFor(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const total = duration || 1
  const progress = Math.min(1, position / total)
  const bars = levels ? toBars(levels, count) : null
  const at = (fraction: number) => `calc(${INSET}px + (100% - ${2 * INSET}px) * ${fraction})`
  /** Fraction of the recording under the pointer (the bars are inset from the box edges). */
  const fractionAt = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - rect.left - INSET) / (rect.width - 2 * INSET)))
  }

  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        onSeek(Math.round(fractionAt(e) * duration))
      }}
      onPointerMove={(e) => {
        const fraction = fractionAt(e)
        setHover(fraction)
        if (e.buttons & 1) onSeek(Math.round(fraction * duration))
      }}
      onPointerLeave={() => setHover(null)}
      className="relative h-37.5 cursor-pointer touch-none rounded-[18px] bg-surface select-none has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-ink/20"
    >
      <div aria-hidden="true" className="absolute inset-x-5 inset-y-3 flex items-center justify-between">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={`w-1 shrink-0 rounded-full ${(i + 0.5) / count <= progress ? 'bg-orange' : bars ? 'bg-[#d9d9d9]' : 'bg-hairline'}`}
            style={{ height: bars ? `${8 + Math.pow(bars[i], 0.7) * 88}px` : '8px' }}
          />
        ))}
      </div>

      {!bars && (
        <p className="pointer-events-none absolute inset-x-0 top-[calc(50%+16px)] text-center text-xs leading-4.5 font-medium text-ink-soft">
          {status}
        </p>
      )}

      {hover !== null && (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute top-3 bottom-3 w-px bg-ink/30" style={{ left: at(hover) }} />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 text-[11px] leading-4 font-semibold text-white tabular-nums"
            style={{ left: at(hover) }}
          >
            {formatClock(hover * duration)}
          </span>
        </>
      )}

      <span aria-hidden="true" className="pointer-events-none absolute top-3 bottom-3 w-0.5 -translate-x-1/2 rounded-full bg-ink" style={{ left: at(progress) }} />

      <input
        type="range"
        min={0}
        max={duration}
        step={1}
        value={Math.round(position)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Posisi pemutaran"
        aria-valuetext={`${formatClock(position)} dari ${formatClock(duration)}`}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  )
}
