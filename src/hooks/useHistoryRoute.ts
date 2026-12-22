import { useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { DEFAULT_HISTORY_QUERY, type HistoryQuery } from '../utilities/agentHistory'
import { CALL_CATEGORY_LABEL } from '../utilities/labels'
import { CALL_OUTCOME } from '../utilities/tones'

/** Search text may include a customer's name or phone number, so only structured filters belong in the URL. */
export function useHistoryRoute(basePath: string, allowAgent = false) {
  const [params, setParams] = useSearchParams()
  const { uuid } = useParams<'uuid'>()
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const outcome = params.get('outcome') ?? ''
  const category = params.get('category') ?? ''
  const month = params.get('month') ?? ''
  const agent = params.get('agent') ?? ''
  const limit = params.get('limit') ?? ''
  const filters: HistoryQuery = {
    ...DEFAULT_HISTORY_QUERY,
    query,
    outcome: Object.hasOwn(CALL_OUTCOME, outcome) || (allowAgent && outcome === 'ISSUES') ? outcome as HistoryQuery['outcome'] : 'all',
    category: Object.hasOwn(CALL_CATEGORY_LABEL, category) ? category as HistoryQuery['category'] : 'all',
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : '',
    agent: allowAgent && /^(unassigned|[1-9]\d*)$/.test(agent) ? agent : '',
    limit: ['15', '30', '50', '100', 'all'].includes(limit) ? limit as HistoryQuery['limit'] : '15',
  }
  const hasFilters = Object.keys(filters).some((key) => filters[key as keyof HistoryQuery] !== DEFAULT_HISTORY_QUERY[key as keyof HistoryQuery])

  function setFilters(next: HistoryQuery) {
    setQuery(next.query)
    const updated = new URLSearchParams(params)
    for (const key of ['outcome', 'category', 'month', 'agent', 'limit'] as const) {
      if (next[key] === DEFAULT_HISTORY_QUERY[key]) updated.delete(key)
      else updated.set(key, next[key])
    }
    if (updated.toString() !== params.toString()) setParams(updated, { replace: true })
  }

  return {
    filters, hasFilters, setFilters, selectedId: uuid ?? null,
    openDetail: (id: string) => void navigate({ pathname: `${basePath}/${encodeURIComponent(id)}`, search }, { state: { historyList: basePath } }),
    closeDetail: () => {
      if (state?.historyList === basePath) void navigate(-1)
      else void navigate({ pathname: basePath, search }, { replace: true })
    },
  }
}
