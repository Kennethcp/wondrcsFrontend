import { Button } from '../atoms'

/**
 * Loading or load-failure line for data from the backend, with a retry.
 * Renders nothing once loaded.
 */
export function DataNotice({
  loading,
  error,
  onRetry,
  what,
}: {
  loading: boolean
  error: string | null
  onRetry: () => void
  /** e.g. "riwayat panggilan" */
  what: string
}) {
  if (loading) {
    return (
      <p role="status" className="flex items-center gap-2.5 rounded-2xl bg-white px-5 py-3.5 text-sm leading-5 text-ink-soft shadow-card">
        <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-hairline border-t-orange" />
        Memuat {what}…
      </p>
    )
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#fde8e8] px-5 py-3.5">
        <p className="text-sm leading-5 font-medium text-[#b4262b]">
          Gagal memuat {what}. {error}
        </p>
        <Button size="sm" variant="dangerOutline" onClick={onRetry}>
          Coba lagi
        </Button>
      </div>
    )
  }
  return null
}
