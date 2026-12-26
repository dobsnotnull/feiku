// Thin clients for the Bittensor subnets Feiku uses. Each returns plain data or throws.
// Keys come from the server environment only; nothing here runs in the browser.

const UA = 'feiku/0.1 (+https://github.com/dobsnotnull/feiku)'

export const keys = {
  chutes: () => process.env.CHUTES_API_KEY?.trim() || '',
  desearch: () => process.env.DESEARCH_API_KEY?.trim() || '',
  macrocosmos: () => process.env.MACROCOSMOS_API_KEY?.trim() || '',
  itsai: () => process.env.ITSAI_API_KEY?.trim() || '',
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 25_000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } finally {
    clearTimeout(t)
  }
}

async function failText(res: Response) {
  const body = await res.text().catch(() => '')
  return `${res.status} ${body.slice(0, 200)}`
}

/* ───────────────────────────── SN64 · Chutes (LLM inference) ───────────────────────────── */

const CHUTES = 'https://llm.chutes.ai/v1'

type ChutesModel = { id: string; input_modalities?: string[]; [k: string]: unknown }
let modelCache: { at: number; models: ChutesModel[] } | null = null

async function listModels(): Promise<ChutesModel[]> {
  if (modelCache && Date.now() - modelCache.at < 30 * 60_000) return modelCache.models
  const res = await fetchWithTimeout(`${CHUTES}/models`, {
    headers: { Authorization: `Bearer ${keys.chutes()}`, 'User-Agent': UA },
  })
  if (!res.ok) throw new Error(`Chutes models: ${await failText(res)}`)
  const json = (await res.json()) as { data?: ChutesModel[] }
  modelCache = { at: Date.now(), models: json.data ?? [] }
  return modelCache.models
}

// Preference order, matched case-insensitively against live model ids.
const TEXT_PREFS = [/deepseek-v3/i, /deepseek-r1/i, /qwen3.*235b/i, /glm-4/i, /kimi/i, /qwen3/i, /llama/i]
const VISION_PREFS = [/qwen.*vl/i, /llama-4/i, /gemma-3/i, /mistral-small-3/i, /vision/i, /-vl/i]

function supportsImages(m: ChutesModel) {
  const mods = m.input_modalities ?? (m as { architecture?: { input_modalities?: string[] } }).architecture?.input_modalities
  return Array.isArray(mods) && mods.includes('image')
}

async function pickModel(vision: boolean): Promise<string> {
  const pinned = vision ? process.env.CHUTES_VISION_MODEL : process.env.CHUTES_MODEL
  if (pinned?.trim()) return pinned.trim()
  const models = await listModels()
  if (!models.length) throw new Error('Chutes returned no models')
  const pool = vision ? models.filter(supportsImages) : models
  const prefs = vision ? VISION_PREFS : TEXT_PREFS
  for (const re of prefs) {
    const hit = (pool.length ? pool : models).find((m) => re.test(m.id))
    if (hit) return hit.id
  }
  if (vision && !pool.length) throw new Error('No vision model available on Chutes')
  return (pool[0] ?? models[0]).id
}

type ChatPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string | ChatPart[] }

/** Ask a Chutes model for a JSON object. Retries once without response_format for models that reject it. */
export async function chutesJSON<T>(messages: ChatMessage[], opts: { vision?: boolean; maxTokens?: number } = {}): Promise<T> {
  const model = await pickModel(Boolean(opts.vision))
  const call = async (jsonMode: boolean) => {
    const res = await fetchWithTimeout(
      `${CHUTES}/chat/completions`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${keys.chutes()}`, 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          max_tokens: opts.maxTokens ?? 1200,
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      },
      55_000,
    )
    return res
  }
  let res = await call(true)
  if (res.status === 400 || res.status === 422) res = await call(false)
  if (!res.ok) throw new Error(`Chutes: ${await failText(res)}`)
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const text = json.choices?.[0]?.message?.content ?? ''
  return parseJSON<T>(text)
}

/** Pull the first JSON object out of a model reply (handles ```json fences and <think> blocks). */
export function parseJSON<T>(text: string): T {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end <= start) throw new Error('Model did not return JSON')
  return JSON.parse(cleaned.slice(start, end + 1)) as T
}

/* ───────────────────────────── SN22 · Desearch (search + extraction) ───────────────────────────── */

const DESEARCH = 'https://api.desearch.ai'

function desearchHeaders() {
  return { Authorization: keys.desearch(), 'Content-Type': 'application/json', 'User-Agent': UA }
}

export interface DesearchTweet {
  id: string
  text: string
  url?: string
  created_at?: string
  like_count?: number
  retweet_count?: number
  reply_count?: number
  view_count?: number
  media?: { media_url_https?: string; url?: string; type?: string }[]
  user?: { username?: string; name?: string; followers_count?: number; is_blue_verified?: boolean; verified?: boolean }
}

export async function desearchWeb(query: string): Promise<{ title: string; link: string; snippet: string }[]> {
  const res = await fetchWithTimeout(`${DESEARCH}/web?query=${encodeURIComponent(query.slice(0, 400))}`, {
    headers: desearchHeaders(),
  })
  if (!res.ok) throw new Error(`Desearch web: ${await failText(res)}`)
  const json = (await res.json()) as { data?: { title: string; link: string; snippet: string }[] }
  return json.data ?? []
}

export async function desearchX(query: string, sort: 'Top' | 'Latest' = 'Top'): Promise<DesearchTweet[]> {
  const params = new URLSearchParams({ query: query.slice(0, 500), sort })
  const res = await fetchWithTimeout(`${DESEARCH}/twitter?${params}`, { headers: desearchHeaders() })
  if (!res.ok) throw new Error(`Desearch X: ${await failText(res)}`)
  const json = (await res.json()) as DesearchTweet[] | { data?: DesearchTweet[] }
  return Array.isArray(json) ? json : (json.data ?? [])
}

export async function desearchTweet(id: string): Promise<DesearchTweet> {
  const res = await fetchWithTimeout(`${DESEARCH}/twitter/post?id=${encodeURIComponent(id)}`, { headers: desearchHeaders() })
  if (!res.ok) throw new Error(`Desearch tweet: ${await failText(res)}`)
  return (await res.json()) as DesearchTweet
}

/** Readable text of a web page (Desearch Extract returns text/markdown, not JSON). */
export async function desearchExtract(url: string): Promise<string> {
  const params = new URLSearchParams({ url, format: 'markdown' })
  const res = await fetchWithTimeout(`${DESEARCH}/web/extract?${params}`, { headers: desearchHeaders() }, 35_000)
  if (!res.ok) throw new Error(`Desearch extract: ${await failText(res)}`)
  return await res.text()
}

/* ───────────────────────────── SN13 · Data Universe (social spread) ───────────────────────────── */

export interface SN13Post {
  content?: string
  datetime?: string
  uri?: string
  source?: string
  user?: { username?: string; display_name?: string; followers_count?: number; verified?: boolean }
}

type Sn13Like = { onDemandData: (p: Record<string, unknown>) => Promise<{ status?: string; data?: SN13Post[] }> }
let sn13: Sn13Like | null = null

async function sn13Client(): Promise<Sn13Like> {
  if (sn13) return sn13
  // The SDK is CommonJS and speaks gRPC; load it only when a key is set.
  const mod = (await import('macrocosmos')) as unknown as {
    Sn13Client?: new (o: object) => Sn13Like
    default?: { Sn13Client: new (o: object) => Sn13Like }
  }
  const Ctor = mod.Sn13Client ?? mod.default?.Sn13Client
  if (!Ctor) throw new Error('Macrocosmos SDK not found')
  sn13 = new Ctor({ apiKey: keys.macrocosmos(), appName: 'feiku' })
  return sn13
}

export async function sn13Search(source: 'X' | 'Reddit', keywords: string[], days: number, limit = 100): Promise<SN13Post[]> {
  const client = await sn13Client()
  const end = new Date()
  const start = new Date(end.getTime() - days * 86_400_000)
  const res = await Promise.race([
    client.onDemandData({
      source,
      usernames: [],
      keywords: source === 'Reddit' ? ['r/all', ...keywords.slice(0, 4)] : keywords.slice(0, 5),
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      limit,
      keywordMode: 'all',
    }),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Data Universe timed out')), 30_000)),
  ])
  return res.data ?? []
}

/** Best effort: SN13 can return YouTube data for a video URL (transcript text when available). */
export async function sn13YouTube(url: string): Promise<string> {
  const client = await sn13Client()
  const res = await Promise.race([
    client.onDemandData({ source: 'YouTube', usernames: [], keywords: [], url, limit: 1 }),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Data Universe timed out')), 30_000)),
  ])
  const row = (res.data ?? [])[0] as (SN13Post & { transcript?: unknown; title?: string; description?: string }) | undefined
  if (!row) return ''
  const t = row.transcript
  const transcript = Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : (x as { text?: string }).text ?? '')).join(' ') : typeof t === 'string' ? t : ''
  return [row.title, row.description, transcript || row.content].filter(Boolean).join('\n')
}

/* ───────────────────────────── SN32 · It's AI (AI-written text detection) ───────────────────────────── */

export async function itsAiDetect(text: string): Promise<{ ai_percentage: number; score: number; verdict: string }> {
  const res = await fetchWithTimeout(
    'https://api.its-ai.org/api/v2/text',
    {
      method: 'POST',
      headers: { Authorization: `APIKey ${keys.itsai()}`, 'Content-Type': 'application/json', 'User-Agent': UA },
      body: JSON.stringify({ text: text.slice(0, 20_000) }),
    },
    40_000,
  )
  if (!res.ok) throw new Error(`It's AI: ${await failText(res)}`)
  return (await res.json()) as { ai_percentage: number; score: number; verdict: string }
}
