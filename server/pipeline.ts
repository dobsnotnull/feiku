// The Feiku check: read the input, pull out the claim, gather evidence from several Bittensor subnets in
// parallel, then ask an LLM on Chutes for a verdict grounded in that evidence. Progress is emitted step by step
// so the UI can show each subnet working.

import type { CheckEvent, CheckInput, CheckResult, Source, SpreadStats, StepId, SubnetId, Verdict } from '../shared/types.js'
import {
  chutesJSON,
  desearchExtract,
  desearchTweet,
  desearchWeb,
  desearchX,
  itsAiDetect,
  keys,
  sn13Search,
  type DesearchTweet,
  type SN13Post,
} from './subnets.js'
import { runDemo } from './demo.js'

type Emit = (e: CheckEvent) => void

const TWEET_RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[^/]+\/status(?:es)?\/(\d+)/i

export function validate(input: CheckInput): string | null {
  if (!input || typeof input !== 'object') return 'Send something to check.'
  switch (input.kind) {
    case 'text':
      if (!input.text?.trim()) return 'Type or paste the claim you want checked.'
      if (input.text.length > 8000) return 'That text is too long. Paste the key part (under 8,000 characters).'
      return null
    case 'link':
    case 'tweet': {
      const url = input.url?.trim() ?? ''
      let parsed: URL
      try {
        parsed = new URL(url)
      } catch {
        return 'That does not look like a link.'
      }
      if (!/^https?:$/.test(parsed.protocol)) return 'Links must start with http:// or https://'
      if (input.kind === 'tweet' && !TWEET_RE.test(url)) return 'Paste a link to a single post, like x.com/user/status/123…'
      return null
    }
    case 'image':
      if (!input.image?.startsWith('data:image/')) return 'Upload an image (PNG, JPG or WebP).'
      if (input.image.length > 4_200_000) return 'That image is too large. Try a smaller screenshot.'
      return null
    default:
      return 'Unknown check type.'
  }
}

export async function runCheck(input: CheckInput, emit: Emit): Promise<void> {
  if (!keys.chutes()) return runDemo(input, emit)

  const started = Date.now()
  const used = new Set<SubnetId>()
  const step = (id: StepId, status: 'running' | 'done' | 'skipped' | 'error', detail?: string, subnet?: SubnetId) =>
    emit({ type: 'step', id, status, detail, subnet })

  /* 1 · Read the input into plain text */
  step('read', 'running')
  let content = ''
  let imageNotes: string | undefined
  let origin: Source | undefined
  const kind = input.kind === 'link' && TWEET_RE.test(input.url ?? '') ? 'tweet' : input.kind

  try {
    if (kind === 'text') {
      content = input.text!.trim()
      step('read', 'done', `${content.length.toLocaleString()} characters`)
    } else if (kind === 'link') {
      if (!keys.desearch()) throw new Error('Reading links needs Desearch (SN22).')
      const page = await desearchExtract(input.url!.trim())
      content = page.slice(0, 12_000)
      used.add('sn22')
      step('read', 'done', 'Article read by Desearch', 'sn22')
    } else if (kind === 'tweet') {
      if (!keys.desearch()) throw new Error('Reading posts needs Desearch (SN22).')
      const id = TWEET_RE.exec(input.url!.trim())![1]
      const t = await desearchTweet(id)
      used.add('sn22')
      const who = t.user?.username ? `@${t.user.username}` : 'unknown account'
      content = `Post by ${who} (${(t.user?.followers_count ?? 0).toLocaleString()} followers${t.user?.is_blue_verified ? ', blue check' : ''}) on ${t.created_at ?? 'unknown date'}:\n${t.text}`
      origin = { type: 'x', title: t.text.slice(0, 140), url: t.url ?? input.url!, author: who, date: t.created_at }
      step('read', 'done', `Post by ${who} read by Desearch`, 'sn22')
    } else {
      const seen = await chutesJSON<{
        text_in_image: string
        description: string
        claim: string
        ai_generated_signs: string[]
        ai_likelihood: number
      }>(
        [
          {
            role: 'system',
            content:
              'You inspect images people want fact-checked. Reply with JSON only: {"text_in_image": string (verbatim, "" if none), "description": string (one sentence), "claim": string (the main factual claim the image makes or implies, "" if none), "ai_generated_signs": string[] (concrete visual artefacts suggesting AI generation or editing, [] if none), "ai_likelihood": number 0-100}.',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Read this image for a fact-check.' },
              { type: 'image_url', image_url: { url: input.image! } },
            ],
          },
        ],
        { vision: true, maxTokens: 900 },
      )
      used.add('sn64')
      content = [seen.claim, seen.text_in_image, seen.description].filter(Boolean).join('\n')
      imageNotes =
        `${seen.description}` +
        (seen.ai_generated_signs?.length ? ` Possible AI/editing signs: ${seen.ai_generated_signs.join('; ')}.` : '') +
        ` Visual AI-likelihood estimate: ${Math.round(seen.ai_likelihood ?? 0)}%.`
      step('read', 'done', 'Image read by a vision model on Chutes', 'sn64')
    }
  } catch (err) {
    step('read', 'error', message(err))
    throw err
  }
  if (!content.trim()) throw new Error('Could not find anything to check in that input.')

  /* 2 · Pull out the claim and search terms */
  step('claim', 'running', undefined, 'sn64')
  const plan = await chutesJSON<{ claim: string; web_query: string; x_query: string; keywords: string[] }>([
    {
      role: 'system',
      content:
        'You prepare fact-checks. From the content, state the single most important checkable claim in one plain sentence, then search terms. Reply with JSON only: {"claim": string, "web_query": string (news-style search), "x_query": string (2-6 words people would post), "keywords": string[] (2-3 short distinctive words or names, no common words)}.',
    },
    { role: 'user', content: content.slice(0, 8000) },
  ])
  used.add('sn64')
  const claim = (plan.claim || content).slice(0, 400)
  step('claim', 'done', `“${truncate(claim, 90)}”`, 'sn64')

  /* 3 · Evidence, in parallel */
  const web = (async (): Promise<Source[]> => {
    if (!keys.desearch()) { step('web', 'skipped', 'Desearch key not set'); return [] }
    step('web', 'running', undefined, 'sn22')
    const rows = await desearchWeb(plan.web_query || claim)
    used.add('sn22')
    const sources = rows.slice(0, 8).map<Source>((r) => ({ type: 'web', title: r.title, url: r.link, snippet: r.snippet }))
    step('web', 'done', `${sources.length} web sources`, 'sn22')
    return sources
  })()

  const x = (async (): Promise<Source[]> => {
    if (!keys.desearch()) { step('x', 'skipped', 'Desearch key not set'); return [] }
    step('x', 'running', undefined, 'sn22')
    const posts = await desearchX(plan.x_query || claim, 'Top')
    used.add('sn22')
    const sources = posts.slice(0, 6).map(tweetSource)
    step('x', 'done', `${sources.length} posts on X`, 'sn22')
    return sources
  })()

  const spread = (async (): Promise<SpreadStats | undefined> => {
    if (!keys.macrocosmos()) { step('spread', 'skipped', 'Data Universe key not set'); return undefined }
    step('spread', 'running', undefined, 'sn13')
    const kw = (plan.keywords?.length ? plan.keywords : plan.x_query.split(/\s+/)).filter(Boolean).slice(0, 3)
    const [xs, rs] = await Promise.allSettled([sn13Search('X', kw, 7), sn13Search('Reddit', kw, 7, 50)])
    if (xs.status === 'rejected' && rs.status === 'rejected') throw xs.reason
    used.add('sn13')
    const stats = spreadStats(xs.status === 'fulfilled' ? xs.value : [], rs.status === 'fulfilled' ? rs.value : [], 7)
    step('spread', 'done', `${stats.xPosts} on X · ${stats.redditPosts} on Reddit this week`, 'sn13')
    return stats
  })()

  const aiText = (async () => {
    if (!keys.itsai()) { step('aitext', 'skipped', "It's AI key not set"); return undefined }
    if (content.length < 200) { step('aitext', 'skipped', 'Too short to test (needs 200+ characters)'); return undefined }
    step('aitext', 'running', undefined, 'sn32')
    const r = await itsAiDetect(content)
    used.add('sn32')
    const share = Math.max(0, Math.min(1, r.ai_percentage ?? r.score ?? 0))
    step('aitext', 'done', `${Math.round(share * 100)}% reads as AI-written`, 'sn32')
    return { aiShare: share, verdict: r.verdict }
  })()

  const settle = async <T,>(id: StepId, p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p
    } catch (err) {
      step(id, 'error', message(err))
      return fallback
    }
  }
  const [webSources, xSources, spreadData, aiData] = await Promise.all([
    settle('web', web, []),
    settle('x', x, []),
    settle('spread', spread, undefined),
    settle('aitext', aiText, undefined),
  ])

  /* 4 · Verdict */
  step('verdict', 'running', undefined, 'sn64')
  const evidence = [...(origin ? [origin] : []), ...webSources, ...xSources]
  const brief = {
    claim,
    original_content: content.slice(0, 3000),
    image_notes: imageNotes,
    sources: evidence.map((s, i) => ({ n: i + 1, type: s.type, title: s.title, url: s.url, snippet: s.snippet, author: s.author, date: s.date })),
    social_spread: spreadData,
    ai_text_detection: aiData,
    today: new Date().toISOString().slice(0, 10),
  }
  const out = await chutesJSON<{
    verdict: Verdict
    confidence: number
    headline: string
    summary: string
    reasons: string[]
    cited: number[]
  }>(
    [
      {
        role: 'system',
        content: [
          'You are Feiku, a careful, neutral fact-checker. Judge the claim ONLY from the evidence provided, not from memory.',
          'Verdicts: "real" = credible independent sources confirm it; "fake" = credible sources debunk it, or it is fabricated/AI-generated with no credible support;',
          '"misleading" = partly true, exaggerated, outdated or out of context; "unverified" = not enough evidence either way.',
          'Social posts and virality are NOT confirmation. A single anonymous account is weak evidence. Prefer established outlets, official bodies and primary sources.',
          'If the AI-text score is high, mention it but do not call something fake for that alone.',
          'Reply with JSON only: {"verdict": "real"|"fake"|"misleading"|"unverified", "confidence": 0-100, "headline": string (max 90 chars, plain), "summary": string (2-3 sentences), "reasons": string[] (2-4 short bullets, cite sources like [3]), "cited": number[] (source numbers you relied on)}.',
        ].join(' '),
      },
      { role: 'user', content: JSON.stringify(brief) },
    ],
    { maxTokens: 1200 },
  )
  used.add('sn64')
  const verdict: Verdict = ['real', 'fake', 'misleading', 'unverified'].includes(out.verdict) ? out.verdict : 'unverified'
  step('verdict', 'done', labelFor(verdict), 'sn64')

  const cited = new Set((out.cited ?? []).map(Number))
  const ordered = [...evidence.filter((_, i) => cited.has(i + 1)), ...evidence.filter((_, i) => !cited.has(i + 1))]

  const result: CheckResult = {
    verdict,
    confidence: clamp(Math.round(Number(out.confidence) || 50), 0, 100),
    headline: out.headline || labelFor(verdict),
    summary: out.summary || '',
    reasons: (out.reasons ?? []).slice(0, 4),
    claim,
    sources: ordered.slice(0, 10),
    spread: spreadData,
    aiText: aiData,
    imageNotes,
    subnetsUsed: [...used],
    demo: false,
    checkedAt: new Date().toISOString(),
    ms: Date.now() - started,
  }
  emit({ type: 'result', result })
}

function tweetSource(t: DesearchTweet): Source {
  const who = t.user?.username ? `@${t.user.username}` : undefined
  return {
    type: 'x',
    title: truncate(t.text ?? '', 160),
    url: t.url ?? (who ? `https://x.com/${t.user!.username}/status/${t.id}` : `https://x.com/i/status/${t.id}`),
    author: who,
    date: t.created_at,
  }
}

function spreadStats(x: SN13Post[], reddit: SN13Post[], days: number): SpreadStats {
  const all = [...x, ...reddit].filter((p) => p.datetime)
  all.sort((a, b) => Date.parse(a.datetime!) - Date.parse(b.datetime!))
  const first = all[0]
  const accounts = new Map<string, { username: string; followers: number; verified: boolean }>()
  for (const p of x) {
    const u = p.user?.username
    if (!u) continue
    accounts.set(u, { username: u, followers: p.user?.followers_count ?? 0, verified: Boolean(p.user?.verified) })
  }
  return {
    xPosts: x.length,
    redditPosts: reddit.length,
    earliest: first?.datetime,
    earliestUrl: first?.uri,
    earliestAuthor: first?.user?.username ? `@${first.user.username}` : undefined,
    topAccounts: [...accounts.values()].sort((a, b) => b.followers - a.followers).slice(0, 3),
    windowDays: days,
  }
}

export function labelFor(v: Verdict) {
  return { real: 'Looks real', fake: 'Fake', misleading: 'Misleading', unverified: 'Can’t verify' }[v]
}

function truncate(s: string, n: number) {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
function message(err: unknown) {
  return err instanceof Error ? err.message.slice(0, 160) : 'Something went wrong'
}
