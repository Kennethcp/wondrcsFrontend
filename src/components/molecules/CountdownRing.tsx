const RADIUS = 47
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Circular countdown (seconds left of `total`). */
export function CountdownRing({ secondsLeft, total }: { secondsLeft: number; total: number }) {
  const progress = Math.max(0, Math.min(1, secondsLeft / total))
  return (
    <div className="relative grid size-26 shrink-0 place-items-center" role="timer" aria-label={`${secondsLeft} detik untuk menjawab`}>
      <svg viewBox="0 0 104 104" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="52" cy="52" r={RADIUS} fill="none" stroke="#ffb07a" strokeWidth="10" />
        <circle
          cx="52"
          cy="52"
          r={RADIUS}
          fill="none"
          stroke="#1c1c1c"
          strokeWidth="10"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <div className="text-center">
        <p className="text-[34px] leading-10 font-bold tabular-nums">{secondsLeft}</p>
        <p className="text-xs leading-4 font-medium">detik</p>
      </div>
    </div>
  )
}
