import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CheckEvent, CheckInput, CheckResult, Source } from '../shared/types'

const sn13 = vi.hoisted(() => ({ onDemandData: vi.fn() }))
vi.mock('macrocosmos', () => ({
  Sn13Client: class {
    onDemandData = sn13.onDemandData
  },
}))

import { orderSources, runCheck, validate } from '../server/pipeline'
import { parseJSON } from '../server/subnets'

/* A stand-in for the three HTTP subnets. `down` makes a host answer 503; `verdict` is what the judge model says. */
let down: Set<string>
let verdict: Record<string, unknown>
let webRows: { title: string; link: string; snippet: string }[]
let judgeCalls: { messages: { content: unknown }[] }[]

const chat = (o: unknown) => Response.json({ choices: [{ message: { content: `<think>hm {</think>\n\`\`\`json\n${JSON.stringify(o)}\n\`\`\`` } }] })
const tweet = { id: '1', text: 'It is happening', url: 'https://x.com/a/status/1', user: { username: 'a', followers_count: 5 } }

beforeEach(() => {
  down = new Set()
  judgeCalls = []
  webRows = [1, 2, 3].map((n) => ({ title: `Web ${n}`, link: `https://site${n}.com/a`, snippet: 's' }))
  verdict = { verdict: 'fake', confidence: 90, headline: 'Debunked', summary: 'See [3].', reasons: ['Debunked by [3]', 'Also [1, 3]'], cited: [3] }
  sn13.onDemandData.mockReset().mockResolvedValue({ data: [{ datetime: '2026-12-30T00:00:00Z', user: { username: 'a', followers_count: 5 } }] })
  for (const k of ['CHUTES_API_KEY', 'DESEARCH_API_KEY', 'MACROCOSMOS_API_KEY', 'ITSAI_API_KEY']) vi.stubEnv(k, 'key')
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const url = new URL(input)
    if (down.has(url.host)) return new Response('down', { status: 503 })
    if (url.pathname.endsWith('/models')) return Response.json({ data: [{ id: 'Qwen/Qwen2.5-VL', input_modalities: ['text', 'image'] }, { id: 'deepseek-ai/DeepSeek-V3' }] })
    if (url.pathname.endsWith('/chat/completions')) {
      const body = JSON.parse(init!.body as string)
      const system = String(body.messages[0].content)
      if (system.startsWith('You prepare')) return chat({ claim: 'It is happening', web_query: 'happening', x_query: 'happening', keywords: ['happening'] })
      if (system.startsWith('You inspect')) return chat({ description: 'A flooded street', claim: 'Flood today', text_in_image: '', place_time_clues: '', ai_generated_signs: [], ai_likelihood: 8 })
      judgeCalls.push(body)
      return chat(verdict)
    }
    if (url.pathname === '/web') return Response.json({ data: webRows })
    if (url.pathname === '/web/extract') return new Response('An article. '.repeat(40))
    if (url.pathname === '/twitter') return Response.json([tweet])
    if (url.pathname === '/twitter/post') return Response.json(tweet)
    if (url.host === 'api.its-ai.org') return Response.json({ ai_percentage: 0.2, score: 0.2, verdict: 'Human' })
    throw new Error(`unexpected ${input}`)
  })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function check(input: CheckInput) {
  const events: CheckEvent[] = []
  await runCheck(input, (e) => events.push(e))
  const result = events.flatMap((e) => (e.type === 'result' ? [e.result] : []))[0] as CheckResult
  const last = (id: string) => events.filter((e) => e.type === 'step' && e.id === id).at(-1) as Extract<CheckEvent, { type: 'step' }>
  return { result, last }
}

const img = 'data:image/jpeg;base64,AAAA'
const inputs: Record<string, CheckInput> = {
  text: { kind: 'text', text: 'It is happening right now' },
  link: { kind: 'link', url: 'https://news.com/story' },
  tweet: { kind: 'tweet', url: 'https://x.com/a/status/1' },
  image: { kind: 'image', image: img },
  'video file': { kind: 'video', frames: [img], caption: 'Flood yesterday' },
  'video on X': { kind: 'video', url: 'https://x.com/a/status/1' },
  'video on YouTube': { kind: 'video', url: 'https://youtube.com/watch?v=1' },
}

describe('runCheck', () => {
  it.each(Object.entries(inputs))('reaches a verdict for %s', async (_, input) => {
    expect(validate(input)).toBeNull()
    const { result } = await check(input)
    expect(result).toMatchObject({ verdict: 'fake', demo: false })
    expect(result.subnetsUsed).toEqual(expect.arrayContaining(['sn64', 'sn22', 'sn13']))
  })

  it('citations match the order the sources are shown in', async () => {
    const { result } = await check(inputs.text)
    expect(result.sources[0].title).toBe('Web 3')
    expect(result.reasons).toEqual(['Debunked by [1]', 'Also [2][1]'])
    expect(result.summary).toBe('See [1].')
  })

  it('does not ask for a verdict when every search is down', async () => {
    down.add('api.desearch.ai')
    const { result, last } = await check(inputs.text)
    expect(result.verdict).toBe('unverified')
    expect(result.confidence).toBe(0)
    expect(judgeCalls).toHaveLength(0)
    expect(last('web').status).toBe('error')
  })

  it('still works when the spread and AI-text subnets are down', async () => {
    down.add('api.its-ai.org')
    sn13.onDemandData.mockRejectedValue(new Error('grpc down'))
    const { result, last } = await check(inputs.link)
    expect(result.verdict).toBe('fake')
    expect(last('spread').status).toBe('error')
    expect(last('aitext').status).toBe('error')
    expect(result.subnetsUsed).not.toContain('sn13')
  })

  it('treats an unknown verdict from the model as unverified and clamps confidence', async () => {
    verdict = { verdict: 'probably', confidence: 900 }
    expect((await check(inputs.text)).result).toMatchObject({ verdict: 'unverified', confidence: 100, reasons: [] })
  })

  it('stops with the reason when the link cannot be read', async () => {
    down.add('api.desearch.ai')
    await expect(check(inputs.link)).rejects.toThrow(/Desearch extract: 503/)
  })
})

describe('helpers', () => {
  it('drops citations to sources that are not shown', () => {
    const src = (n: number): Source => ({ type: 'web', title: String(n), url: `https://${n}.com` })
    const { sources, renumber } = orderSources([src(1), src(2), src(3)], [2], 2)
    expect(sources.map((s) => s.title)).toEqual(['2', '1'])
    expect(renumber('A [2], B [1, 3], C [3] and D [9].')).toBe('A [1], B [2], C and D.')
  })

  it('parseJSON handles thinking and fences, and rejects prose', () => {
    expect(parseJSON('<think>{"a":0}</think>```json\n{"a":1}\n```')).toEqual({ a: 1 })
    expect(() => parseJSON('Sorry, no.')).toThrow()
  })

  it('validate rejects bad input', () => {
    for (const bad of [null, {}, { kind: 'text', text: ' ' }, { kind: 'link', url: 'javascript:alert(1)' }, { kind: 'tweet', url: 'https://x.com/a' }, { kind: 'image', image: 'http://x' }])
      expect(validate(bad as CheckInput)).toBeTruthy()
  })
})
