const SEGMENTS = 20
/** Segments from here up light red: the voice is loud enough to clip. */
const LOUD_FROM = 17

/**
 * One labelled level bar: on the orange Panggilan Aktif card, or (`surface="white"`) on the Beranda audio check.
 * `level` is 0–100; `status` is the short state shown on the right ("Bicara", "Dibisukan"…).
 */
export function AudioLevelMeter({
  label,
  level,
  status,
  dimmed = false,
  surface = 'orange',
}: {
  label: string
  level: number
  status: string
  /** Muted, on hold or not connected: the bar still moves but greys out. */
  dimmed?: boolean
  /** Background it sits on: the orange call card or a white card. */
  surface?: 'orange' | 'white'
}) {
  const off = surface === 'white' ? 'bg-[#e6e6e6]' : 'bg-white/45'
  const lit = Math.round((Math.max(0, Math.min(100, level)) / 100) * SEGMENTS)
  return (
    <div className="grid min-w-0 grid-cols-[3.25rem_minmax(0,1fr)_5.5rem] items-center gap-1.5 sm:grid-cols-[3.75rem_minmax(0,1fr)_5.5rem] sm:gap-2">
      <span className="text-xs leading-4 font-bold">{label}</span>
      <div
        role="meter"
        aria-label={`Level suara ${label.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(level)}
        aria-valuetext={status}
        className={`flex min-w-0 h-3 gap-[1px] sm:gap-0.5 transition-opacity ${dimmed ? 'opacity-40' : ''}`}
      >
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`min-w-0 flex-1 rounded-[3px] transition-colors duration-75 ${
              i < lit ? (i >= LOUD_FROM ? 'bg-[#e5484d]' : surface === 'white' ? 'bg-teal' : 'bg-ink') : off
            }`}
          />
        ))}
      </div>
      <span className="truncate text-right text-[11px] leading-4 font-semibold">{status}</span>
    </div>
  )
}
