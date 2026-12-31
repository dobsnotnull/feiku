// Shareable result links without a database: the result itself travels in the link, compressed and signed by the
// server. Nobody can edit a link to make Feiku "say" something it did not, and nothing about a check is stored.
//
// token = <22-char signature><base64url(deflate(result JSON))>

import { createHmac, timingSafeEqual } from 'node:crypto'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import type { CheckResult } from '../shared/types.js'

const SIG_LEN = 22
const MAX_TOKEN = 8000

// Strings most results share, so they cost almost nothing in the link. Changing this breaks every existing link.
const DICTIONARY = Buffer.from(
  '"topAccounts":[{"username":"","followers":,"verified":true}],"windowDays":7,"earliestAuthor":"@","earliestUrl":"https://www.reddit.com/r/' +
    '"aiText":{"aiShare":0.,"verdict":""},"imageNotes":"Visual AI-likelihood estimate: % (a model\'s estimate, not a forensic test)."' +
    '"spread":{"xPosts":,"redditPosts":,"earliest":"202"subnetsUsed":["sn22","sn64","sn13","sn32"],"demo":false,"checkedAt":"202"ms":' +
    '{"type":"x","title":"","url":"https://x.com//status/","author":"@","date":"202{"type":"web","title":"","url":"https://www..com/news/' +
    '{"verdict":"unverified","verdict":"misleading","verdict":"real","verdict":"fake","confidence":,"headline":"","summary":"","reasons":[""],"claim":"","sources":[',
)

/**
 * The signing key. Set FEIKU_SHARE_SECRET, or it is derived from the Chutes key, which every live server has.
 * With neither, the key is public, so links from such a server are only ever accepted as demo results.
 */
function signingKey(): { key: string; demoOnly: boolean } {
  const own = process.env.FEIKU_SHARE_SECRET?.trim()
  if (own) return { key: own, demoOnly: false }
  const chutes = process.env.CHUTES_API_KEY?.trim()
  if (chutes) return { key: `feiku-share:${chutes}`, demoOnly: false }
  return { key: 'feiku-demo', demoOnly: true }
}

function sign(body: string, key: string) {
  return createHmac('sha256', key).update(body).digest('base64url').slice(0, SIG_LEN)
}

const cut = (s: string | undefined, n: number) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s)

/** Keep what a reader needs and drop the bulk (snippets, extra sources), so links stay a sane length. */
function slim(r: CheckResult): CheckResult {
  return {
    verdict: r.verdict,
    confidence: r.confidence,
    headline: cut(r.headline, 160)!,
    summary: cut(r.summary, 500)!,
    reasons: r.reasons.map((x) => cut(x, 220)!),
    claim: cut(r.claim, 280)!,
    // Trim each source rather than dropping any: numbering must keep matching the [n] in the reasons.
    sources: r.sources.slice(0, 10).map((s) => ({ type: s.type, title: cut(s.title, 90)!, url: s.url, author: s.author, date: s.date })),
    spread: r.spread,
    aiText: r.aiText,
    imageNotes: cut(r.imageNotes, 400),
    subnetsUsed: r.subnetsUsed,
    demo: r.demo,
    checkedAt: r.checkedAt,
    ms: r.ms,
  }
}

/** Token for a result, or undefined when it would be too long to be a usable link. */
export function packResult(result: CheckResult): string | undefined {
  const { key } = signingKey()
  const body = deflateRawSync(JSON.stringify(slim(result)), { level: 9, dictionary: DICTIONARY }).toString('base64url')
  const token = sign(body, key) + body
  return token.length > MAX_TOKEN ? undefined : token
}

/** The result inside a token, or null if the token was changed, cut short or signed by someone else. */
export function unpackResult(token: string): CheckResult | null {
  if (token.length <= SIG_LEN || token.length > MAX_TOKEN || !/^[\w-]+$/.test(token)) return null
  const { key, demoOnly } = signingKey()
  const body = token.slice(SIG_LEN)
  if (!timingSafeEqual(Buffer.from(token.slice(0, SIG_LEN)), Buffer.from(sign(body, key)))) return null
  try {
    const json = inflateRawSync(Buffer.from(body, 'base64url'), { dictionary: DICTIONARY, maxOutputLength: 64_000 }).toString()
    const result = JSON.parse(json) as CheckResult
    return demoOnly ? { ...result, demo: true } : result
  } catch {
    return null
  }
}
