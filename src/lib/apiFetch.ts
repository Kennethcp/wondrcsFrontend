// JSON REST client for the backend. Kept apart from lib/backend.ts so the sign-in page
// does not pull in mediasoup-client and socket.io-client.

import { currentAuthToken, notifyUnauthorized, refreshAuthToken } from "../api/http";

export async function apiFetch<T>(
  url: string,
  opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<T> {
  const send = (token: string | undefined) => {
    opts.signal?.throwIfAborted()
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (token) headers.authorization = `Bearer ${token}`;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    return fetch(url, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  };
  // A signed-in call uses the newest access token: the one passed in may already have been rotated.
  let res = await send(opts.token && (currentAuthToken() ?? opts.token));
  if (res.status === 401 && opts.token) {
    // Renew an expired access token once and retry; end the session when it cannot be renewed.
    const fresh = await refreshAuthToken();
    if (fresh) res = await send(fresh);
    if (res.status === 401) notifyUnauthorized();
  }
  const text = await res.text();
  let parsed: { error?: { code?: string; message?: string; details?: unknown }; message?: string } | null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  if (!res.ok) {
    const code = parsed?.error?.code ?? `HTTP_${res.status}`;
    const msg = parsed?.error?.message ?? parsed?.message ?? `Request failed (${res.status})`;
    const details = parsed?.error?.details;
    const err = Object.assign(new Error(`${code}: ${msg}`), { status: res.status, code, details });
    throw err;
  }
  return parsed as T;
}
