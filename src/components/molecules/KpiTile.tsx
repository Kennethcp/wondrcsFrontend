/** A figure with its label (render inside a <dl>). */
const VARIANTS = {
  /** Grey tile inside a card (Beranda › Hari ini). */
  inset: {
    box: 'flex flex-col gap-1 rounded-2xl bg-surface px-4 py-3',
    label: 'text-xs leading-4 text-ink-soft',
    value: 'text-[22px] leading-7.5 font-bold tabular-nums',
  },
  /** Stand-alone white card (Riwayat). */
  card: {
    box: 'rounded-[20px] bg-white px-6 py-5 shadow-card',
    label: 'text-[13px] leading-4.5 font-medium text-ink-soft',
    value: 'mt-2 text-[30px] leading-9.5 font-bold tabular-nums',
  },
  /** On the lime wrap-up summary. */
  onLime: {
    box: 'min-w-0',
    label: 'text-xs leading-4.5 font-medium text-[#4a4f12]',
    value: 'mt-1 truncate text-lg leading-6 font-bold tabular-nums',
  },
} as const

export function KpiTile({
  label,
  value,
  title,
  variant = 'inset',
}: {
  label: string
  value: string
  title?: string
  variant?: keyof typeof VARIANTS
}) {
  const v = VARIANTS[variant]
  return (
    <div className={v.box}>
      <dt className={v.label}>{label}</dt>
      <dd className={v.value} title={title}>
        {value}
      </dd>
    </div>
  )
}
