// JSON REST client for the backend. Kept apart from the WebRTC voice engine so the sign-in page
// does not pull in mediasoup-client and socket.io-client.

import { currentAuthToken, notifyUnauthorized, refreshAuthToken } from "../../api/http";
import { fetchJsonResponse } from "./jsonTransport";

export async function apiFetch<T>(
  url: string,
  opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<T> {
  // A signed-in call uses the newest access token; login and refresh remain unauthenticated.
  const token = opts.token && (currentAuthToken() ?? opts.token);
  const res = await fetchJsonResponse(url, { ...opts, token }, refreshAuthToken);
  if (res.status === 401 && opts.token) notifyUnauthorized();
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
