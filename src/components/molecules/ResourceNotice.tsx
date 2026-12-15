import { errorMessage } from '../../api/http'
import type { Resource } from '../../hooks/useResource'
import { DataNotice } from './DataNotice'

/** DataNotice for a useResource result. */
export function ResourceNotice({ resource, what }: { resource: Resource<unknown>; what: string }) {
  return (
    <DataNotice
      loading={resource.loading}
      error={resource.error ? errorMessage(resource.error) : null}
      onRetry={resource.reload}
      what={what}
    />
  )
}
