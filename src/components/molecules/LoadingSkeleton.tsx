export type SkeletonLayout = 'rows' | 'cards' | 'chart' | 'compact'

/** Accessible placeholder for asynchronous content using the workspace's existing neutral colors. */
export function LoadingSkeleton({ message, layout = 'rows', className = '' }: {
  message: string
  layout?: SkeletonLayout
  className?: string
}) {
  const line = 'rounded-md bg-hairline'
  return (
    <div role="status" aria-busy="true" className={`rounded-xl text-sm leading-5 text-ink-soft ${className}`}>
      <p className="mb-2 font-medium">{message}</p>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {layout === 'compact' ? <div className={`h-2 w-32 ${line}`} /> : layout === 'cards' ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {['a', 'b', 'c', 'd'].map((key) => <div key={key} className="space-y-3 rounded-xl border border-hairline p-4"><div className={`h-3 w-3/4 ${line}`} /><div className={`h-7 w-1/2 ${line}`} /></div>)}
          </div>
        ) : layout === 'chart' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {['a', 'b'].map((key) => <div key={key} className="rounded-xl border border-hairline p-4"><div className={`mb-4 h-3 w-1/2 ${line}`} /><div className="flex h-36 items-end justify-around gap-3">{[35, 65, 45, 90, 55].map((height) => <span key={height} className={`w-1/6 ${line}`} style={{ height: `${height}%` }} />)}</div></div>)}
          </div>
        ) : (
          <div className="space-y-2">
            {['a', 'b', 'c'].map((key) => <div key={key} className="flex items-center gap-3 rounded-xl bg-surface p-3"><div className={`size-8 shrink-0 ${line}`} /><div className="flex-1 space-y-2"><div className={`h-3 w-2/5 ${line}`} /><div className={`h-2 w-3/5 ${line}`} /></div><div className={`h-3 w-12 ${line}`} /></div>)}
          </div>
        )}
      </div>
    </div>
  )
}
