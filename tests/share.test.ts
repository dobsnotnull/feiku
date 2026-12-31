import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../api/share'
import { packResult, unpackResult } from '../server/share'
import type { CheckResult } from '../shared/types'

const result: CheckResult = {
  verdict: 'fake',
  confidence: 91,
  headline: 'No outlet reports this & the "account" is <new>',
  summary: 'The claim came from a new account. '.repeat(8),
  reasons: ['No outlet reports it [1][2]', 'Same wording was flagged as a scam last month [3]', 'The account is two days old'],
  claim: 'A celebrity is giving away crypto to followers',
  sources: Array.from({ length: 10 }, (_, i) => ({
    type: 'web' as const,
    title: `Fact-check number ${i}: giveaway posts impersonating public figures are scams`,
    url: `https://www.outlet-${i}.com/news/2026/12/${i}-celebrity-crypto-giveaway-scam-explained`,
    snippet: 'x'.repeat(300),
  })),
  spread: { xPosts: 412, redditPosts: 37, earliest: '2026-12-29T10:00:00Z', earliestAuthor: '@someone', topAccounts: [], windowDays: 7 },
  aiText: { aiShare: 0.81, verdict: 'AI' },
  subnetsUsed: ['sn64', 'sn22', 'sn13', 'sn32'],
  demo: false,
  checkedAt: '2026-12-31T10:00:00Z',
  ms: 18_000,
}

const get = (q: string) => GET(new Request(`https://feiku.test/api/share?${q}`))

beforeEach(() => {
  vi.stubEnv('FEIKU_SHARE_SECRET', 'secret')
  vi.stubEnv('CHUTES_API_KEY', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('share tokens', () => {
  it('round-trips a result, keeps every source and stays link-sized', () => {
    const token = packResult(result)!
    const back = unpackResult(token)!
    expect(back).toMatchObject({ verdict: 'fake', claim: result.claim, reasons: result.reasons, demo: false })
    expect(back.sources.map((s) => s.url)).toEqual(result.sources.map((s) => s.url))
    expect(token.length).toBeLessThan(2000)
  })

  it('rejects changed, cut and junk tokens', () => {
    const token = packResult(result)!
    const swapped = token.slice(0, -5) + (token.at(-5) === 'A' ? 'B' : 'A') + token.slice(-4)
    for (const bad of [swapped, token.slice(0, -10), '', 'x', 'é'.repeat(60), 'a'.repeat(9000)]) expect(unpackResult(bad)).toBeNull()
  })

  it('rejects a token signed with another secret', () => {
    const token = packResult(result)!
    vi.stubEnv('FEIKU_SHARE_SECRET', 'other')
    expect(unpackResult(token)).toBeNull()
  })

  it('a server with no secret can only ever show demo results, and a live server rejects its links', () => {
    vi.stubEnv('FEIKU_SHARE_SECRET', '')
    const token = packResult(result)!
    expect(unpackResult(token)!.demo).toBe(true)
    vi.stubEnv('CHUTES_API_KEY', 'cpk_live')
    expect(unpackResult(token)).toBeNull()
  })
})

describe('GET /api/share', () => {
  it('returns JSON, or 404 for a bad link', async () => {
    const ok = await get(`t=${packResult(result)}`)
    expect(((await ok.json()) as { result: CheckResult }).result.verdict).toBe('fake')
    expect((await get('t=nope')).status).toBe(404)
    expect((await get('')).status).toBe(404)
  })

  it('escapes the result in the preview card and points at the verdict image', async () => {
    const html = await (await get(`card=1&t=${packResult(result)}`)).text()
    expect(html).toContain('Fake: No outlet reports this &amp; the &quot;account&quot; is &lt;new&gt;')
    expect(html).not.toContain('<new>')
    expect(html).toContain('https://feiku.test/og-fake.png')
  })

  it('never shows a verdict in the card of a demo result', async () => {
    const html = await (await get(`card=1&t=${packResult({ ...result, demo: true })}`)).text()
    expect(html).toContain('Demo result')
    expect(html).not.toContain('No outlet')
    expect(html).not.toContain('og-fake')
  })
})
