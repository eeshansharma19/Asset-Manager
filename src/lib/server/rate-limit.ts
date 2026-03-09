const WINDOW_MS = 60_000;
const MAX_REQUESTS = 24;

const hits = new Map<string, number[]>();

export function checkRateLimit(key: string) {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const requests = (hits.get(key) ?? []).filter((timestamp) => timestamp > windowStart);

  if (requests.length >= MAX_REQUESTS) {
    return { ok: false, retryAfterMs: requests[0] + WINDOW_MS - now };
  }

  requests.push(now);
  hits.set(key, requests);
  return { ok: true, retryAfterMs: 0 };
}
