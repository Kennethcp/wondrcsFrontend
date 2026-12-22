import { errorMessage } from '../../api/http'
import type { Resource } from '../../hooks/useResource'
import type { SkeletonLayout } from './LoadingSkeleton'
import { DataNotice } from './DataNotice'

/** DataNotice for a useResource result. */
export function ResourceNotice({ resource, what, layout = 'rows' }: { resource: Resource<unknown>; what: string; layout?: SkeletonLayout }) {
  return (
    <DataNotice
      loading={resource.loading}
      error={resource.error ? errorMessage(resource.error) : null}
      onRetry={resource.reload}
      what={what}
      layout={resource.data === undefined ? layout : 'compact'}
    />
  )
}
