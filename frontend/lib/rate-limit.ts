const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

/**
 * Says whether a sender has used up their requests for now. Best effort: each
 * server instance counts on its own, so this slows a repeat sender down but is
 * not a hard limit.
 */
export function rateLimiter() {
  const recent = new Map<string, number[]>();
  return (req: Request) => {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const now = Date.now();
    recent.forEach((times, key) => {
      if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
    });
    const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    if (times.length >= MAX_PER_WINDOW) return true;
    recent.set(ip, [...times, now]);
    return false;
  };
}
