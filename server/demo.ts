// Demo mode: used when the server has no Chutes key. It plays the same step sequence with sample evidence so the
// interface can be explored, and every result is flagged `demo: true` (the UI labels it clearly).

import type { CheckEvent, CheckInput, CheckResult, StepId, SubnetId, Verdict } from '../shared/types.js'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const SUSPICIOUS = /\b(breaking|shocking|leaked|secret|giveaway|free money|double your|aliens?|cure[sd]?|banned|they don'?t want|100%|urgent|dead at|arrested)\b/i

export async function runDemo(input: CheckInput, emit: (e: CheckEvent) => void) {
  const started = Date.now()
  const raw = input.text ?? input.url ?? 'Uploaded image'
  const verdict: Verdict = input.kind === 'image' || SUSPICIOUS.test(raw) ? 'fake' : 'real'
  const claim = input.kind === 'image' ? 'Screenshot claims a celebrity is giving away crypto to followers' : raw.slice(0, 160)

  const go = async (id: StepId, subnet: SubnetId | undefined, ms: number, detail: string) => {
    emit({ type: 'step', id, status: 'running', subnet })
    await wait(ms)
    emit({ type: 'step', id, status: 'done', subnet, detail })
  }

  await go('read', input.kind === 'text' ? undefined : input.kind === 'image' ? 'sn64' : 'sn22', 700, input.kind === 'image' ? 'Image read by a vision model on Chutes' : 'Input read')
  await go('claim', 'sn64', 900, `“${claim.slice(0, 88)}”`)
  await Promise.all([
    go('web', 'sn22', 1500, '8 web sources'),
    go('x', 'sn22', 1800, '6 posts on X'),
    go('spread', 'sn13', 2300, verdict === 'fake' ? '412 on X · 37 on Reddit this week' : '1,284 on X · 96 on Reddit this week'),
    go('aitext', 'sn32', 1300, verdict === 'fake' ? '81% reads as AI-written' : '6% reads as AI-written'),
  ])
  await go('verdict', 'sn64', 1100, verdict === 'fake' ? 'Fake' : 'Looks real')

  const result: CheckResult =
    verdict === 'fake'
      ? {
          verdict,
          confidence: 91,
          headline: 'No credible outlet reports this. The original account is two days old.',
          summary:
            'The claim first appeared from a newly created account and spread through reposts, not reporting. None of the web sources confirm it, and two fact-checkers have flagged near-identical posts as a scam.',
          reasons: [
            'No established outlet or official account reports it [1][2]',
            'Earliest post came from an account created 2 days earlier',
            'Same wording was flagged as a crypto giveaway scam last month [3]',
            'Text reads as 81% AI-written',
          ],
          claim,
          sources: sampleSources(true),
          spread: {
            xPosts: 412,
            redditPosts: 37,
            earliest: new Date(Date.now() - 2 * 86_400_000).toISOString(),
            earliestAuthor: '@giveaway_officiaI',
            topAccounts: [{ username: 'cryptowhale_alerts', followers: 48_200, verified: true }],
            windowDays: 7,
          },
          aiText: { aiShare: 0.81, verdict: 'AI-generated' },
          imageNotes: input.kind === 'image' ? 'Screenshot of a social post with a logo and a wallet address. Possible AI/editing signs: mismatched font weights; blurred edges around the profile picture. Visual AI-likelihood estimate: 74%.' : undefined,
          subnetsUsed: ['sn64', 'sn22', 'sn13', 'sn32'],
          demo: true,
          checkedAt: new Date().toISOString(),
          ms: Date.now() - started,
        }
      : {
          verdict,
          confidence: 88,
          headline: 'Several established outlets report the same facts independently.',
          summary:
            'The claim matches reporting from multiple independent news organisations and an official statement. Dates and figures line up across sources.',
          reasons: [
            'Confirmed by two established outlets [1][2]',
            'Matches an official statement [3]',
            'Spread started from news accounts, not anonymous ones',
          ],
          claim,
          sources: sampleSources(false),
          spread: {
            xPosts: 1284,
            redditPosts: 96,
            earliest: new Date(Date.now() - 86_400_000).toISOString(),
            earliestAuthor: '@Reuters',
            topAccounts: [{ username: 'Reuters', followers: 25_000_000, verified: true }],
            windowDays: 7,
          },
          aiText: { aiShare: 0.06, verdict: 'Human' },
          subnetsUsed: ['sn64', 'sn22', 'sn13', 'sn32'],
          demo: true,
          checkedAt: new Date().toISOString(),
          ms: Date.now() - started,
        }
  emit({ type: 'result', result })
}

function sampleSources(fake: boolean) {
  return fake
    ? [
        { type: 'web' as const, title: 'Sample: Fact-check — celebrity crypto giveaway posts are scams', url: 'https://example.com/fact-check', snippet: 'Accounts impersonating public figures promise to double crypto sent to a wallet…' },
        { type: 'web' as const, title: 'Sample: How to spot fake giveaway screenshots', url: 'https://example.com/guide', snippet: 'Look for lookalike handles, new accounts and urgency…' },
        { type: 'x' as const, title: 'Sample: This is a scam, do not send anything', url: 'https://x.com', author: '@sample_factcheck' },
      ]
    : [
        { type: 'web' as const, title: 'Sample: Established outlet report', url: 'https://example.com/report', snippet: 'Officials confirmed on Tuesday that…' },
        { type: 'web' as const, title: 'Sample: Second independent report', url: 'https://example.com/report-2', snippet: 'According to a statement released…' },
        { type: 'web' as const, title: 'Sample: Official statement', url: 'https://example.com/statement', snippet: 'Today we announced…' },
      ]
}
