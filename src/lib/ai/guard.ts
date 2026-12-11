const WINDOW_MS = 10 * 60 * 1000;
const LIVE_LIMIT = 12;
const DEDUPE_MS = 60 * 1000;

const buckets = new Map<string, number[]>();
const seen = new Map<string, number>();

export function resetGuards(): void {
  buckets.clear();
  seen.clear();
}

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first && first.length <= 80) return first;
  return "local";
}

/** In-memory limit for this local prototype. It is not a substitute for authentication. */
export function claimRequest(
  clientId: string,
  requestId: string,
  mode: "live" | "demo",
  now = Date.now(),
): "ok" | "duplicate" | "rate_limited" {
  for (const [id, at] of seen) {
    if (now - at > DEDUPE_MS) seen.delete(id);
  }
  if (seen.has(requestId)) return "duplicate";

  if (mode === "live") {
    const recent = (buckets.get(clientId) ?? []).filter((at) => now - at < WINDOW_MS);
    if (recent.length >= LIVE_LIMIT) {
      buckets.set(clientId, recent);
      return "rate_limited";
    }
    recent.push(now);
    buckets.set(clientId, recent);
  }

  seen.set(requestId, now);
  return "ok";
}
