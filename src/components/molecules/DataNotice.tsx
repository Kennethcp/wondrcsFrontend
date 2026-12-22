import { Button } from '../atoms'
import { LoadingSkeleton, type SkeletonLayout } from './LoadingSkeleton'

/**
 * Loading or load-failure line for data from the backend, with a retry.
 * Renders nothing once loaded.
 */
export function DataNotice({
  loading,
  error,
  onRetry,
  what,
  layout = 'rows',
}: {
  loading: boolean
  error: string | null
  onRetry: () => void
  /** e.g. "riwayat panggilan" */
  what: string
  layout?: SkeletonLayout
}) {
  if (loading) {
    return <LoadingSkeleton message={`Memuat ${what}…`} layout={layout} className="rounded-2xl bg-white px-5 py-3.5 shadow-card" />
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
