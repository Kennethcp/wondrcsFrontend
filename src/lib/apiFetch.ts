// JSON REST client for the backend. Kept apart from lib/backend.ts so the sign-in page
// does not pull in mediasoup-client and socket.io-client.

export async function apiFetch<T>(
  url: string,
  opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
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
