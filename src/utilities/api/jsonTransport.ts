type JsonRequest = {
  method?: string
  token?: string | null
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  onFetchError?: (error: unknown) => never
}

/** Send JSON and renew an expired authenticated request at most once. */
export async function fetchJsonResponse(
  url: string | URL,
  options: JsonRequest,
  refreshToken: () => Promise<string | null>,
): Promise<Response> {
  const send = async (token: string | null | undefined) => {
    options.signal?.throwIfAborted()
    const headers = new Headers(options.headers)
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (options.body !== undefined) headers.set('Content-Type', 'application/json')
    try {
      return await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal,
      })
    } catch (error) {
      if (options.onFetchError) return options.onFetchError(error)
      throw error
    }
  }

  const response = await send(options.token)
  if (response.status !== 401 || !options.token) return response
  const fresh = await refreshToken()
  return fresh ? send(fresh) : response
}
