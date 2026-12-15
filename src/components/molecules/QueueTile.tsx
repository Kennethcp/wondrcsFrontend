import { Pill } from '../atoms'

const TONES = {
  orange: {
    box: 'bg-orange',
    shapes: ['-top-27.5 -right-22.5 size-60 bg-[#fea86b]', '-top-37.5 -right-40 size-60 bg-[#ff8836]'],
  },
  teal: {
    box: 'bg-[#72dcd3]',
    shapes: ['-top-27.5 -right-22.5 size-60 bg-[#99e4dd]', 'top-22.5 -right-30 size-50 bg-[#c2f0ed]'],
  },
} as const

/** Big queue-depth tile ("Antrean darurat", "Antrean standar"). */
export function QueueTile({
  title,
  categories,
  waiting,
  longest,
  sla,
  breached,
  tone,
}: {
  title: string
  categories: string
  waiting: number
  longest: string
  sla: string
  breached: boolean
  tone: keyof typeof TONES
}) {
  const t = TONES[tone]
  return (
    <section aria-label={title} className={`relative flex min-h-50 flex-col overflow-hidden rounded-3xl p-6 shadow-card ${t.box}`}>
      {t.shapes.map((shape) => (
        <span key={shape} aria-hidden="true" className={`absolute rounded-full ${shape}`} />
      ))}
      <div className="relative">
        <h2 className="text-[15px] leading-5.5 font-bold">{title}</h2>
        <p className="text-xs leading-4.5 font-medium">{categories}</p>
      </div>
      <p className="relative mt-2 flex items-baseline gap-2.5">
        <span className="text-[64px] leading-18 font-bold tabular-nums">{waiting}</span>
        <span className="text-sm leading-5 font-medium">menunggu</span>
      </p>
      <div className="relative mt-auto flex flex-wrap gap-1.5">
        <Pill tone={breached ? 'danger' : 'dark'} size="md">
          Terlama {longest}
        </Pill>
        <Pill tone="white" size="md">
          SLA {sla}
        </Pill>
      </div>
    </section>
  )
}
