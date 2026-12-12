import { Button } from '../../atoms'

/** Reminder shown on other pages while a call or wrap-up is running. */
export function CallBanner({ message, onReturn }: { message: string; onReturn: () => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-orange px-5 py-3 shadow-card" role="status">
      <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-[#e5484d]" />
      <p className="text-sm font-bold">{message}</p>
      <Button variant="dark" size="sm" className="ml-auto" onClick={onReturn}>
        Kembali ke panggilan
      </Button>
    </div>
  )
}
