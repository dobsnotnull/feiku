// Best-effort daily limit per IP. It lives in memory, so each serverless instance counts on its own: enough to stop
// casual abuse of the API budget, not a hard guarantee.

const LIMIT = Number(process.env.DAILY_CHECKS_PER_IP ?? 25)
const hits = new Map<string, { day: string; n: number }>()

export function allow(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10)
  const cur = hits.get(ip)
  if (!cur || cur.day !== day) {
    hits.set(ip, { day, n: 1 })
    if (hits.size > 10_000) hits.clear()
    return true
  }
  cur.n += 1
  return cur.n <= LIMIT
}
