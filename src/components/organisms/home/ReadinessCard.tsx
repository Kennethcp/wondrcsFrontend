import { Card, Divider, Heading } from '../../atoms'
import { ChecklistItem } from '../../molecules'

export type Announcement = { title: string; body: string; highlight: boolean }

/** "Kesiapan perangkat" checks plus Supervisor announcements. */
export function ReadinessCard({ checks, announcements }: { checks: string[]; announcements: Announcement[] }) {
  return (
    <Card className="h-full gap-3" labelledBy="home-readiness">
      <Heading id="home-readiness">Kesiapan perangkat</Heading>
      <ul className="flex flex-col gap-3">
        {checks.map((check) => (
          <ChecklistItem key={check} state="done" size="compact" soft>
            {check}
          </ChecklistItem>
        ))}
      </ul>

      <Divider />

      <div className="flex items-center justify-between gap-2">
        <Heading>Pengumuman</Heading>
        <span className="text-xs leading-4 text-ink-soft">dari Supervisor</span>
      </div>
      {announcements.map((item) => (
        <article key={item.title} className={`flex flex-col gap-1 rounded-2xl p-4 ${item.highlight ? 'bg-[#f4f8cf]' : 'bg-surface'}`}>
          <h3 className="text-[13px] leading-4.5 font-bold">{item.title}</h3>
          <p className={`text-xs leading-4.5 ${item.highlight ? '' : 'text-ink-soft'}`}>{item.body}</p>
        </article>
      ))}
    </Card>
  )
}
