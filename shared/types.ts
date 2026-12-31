// Types shared by the browser app and the /api/check function.

export type CheckKind = 'text' | 'link' | 'tweet' | 'image' | 'video'

export interface CheckInput {
  kind: CheckKind
  /** text claims */
  text?: string
  /** article or tweet link */
  url?: string
  /** image as a data: URL (JPEG/PNG/WebP), already downscaled in the browser */
  image?: string
  /** video: still frames pulled from an uploaded file in the browser (JPEG data: URLs, in time order) */
  frames?: string[]
  /** video: what the person was told the video shows (optional, helps catch old footage reused) */
  caption?: string
}

export type Verdict = 'real' | 'fake' | 'misleading' | 'unverified'

/** The Bittensor subnets (and step ids) a check runs through. */
export type SubnetId = 'sn22' | 'sn13' | 'sn64' | 'sn32'

export type StepId = 'read' | 'claim' | 'web' | 'x' | 'spread' | 'aitext' | 'verdict'

export type StepStatus = 'pending' | 'running' | 'done' | 'skipped' | 'error'

export interface Source {
  title: string
  url: string
  snippet?: string
  /** 'web' result from Desearch, or an X post */
  type: 'web' | 'x' | 'reddit'
  author?: string
  date?: string
}

export interface SpreadStats {
  /** posts found on X in the window */
  xPosts: number
  /** posts found on Reddit in the window */
  redditPosts: number
  /** ISO time of the earliest post we saw */
  earliest?: string
  earliestUrl?: string
  earliestAuthor?: string
  /** biggest accounts pushing it */
  topAccounts: { username: string; followers: number; verified: boolean }[]
  windowDays: number
}

export interface AiTextStats {
  /** 0..1, share of the text that reads as AI-written */
  aiShare: number
  verdict: string
}

export interface StepEvent {
  type: 'step'
  id: StepId
  status: StepStatus
  /** short human line shown under the step, e.g. "Found 8 sources" */
  detail?: string
  subnet?: SubnetId
}

export interface CheckResult {
  verdict: Verdict
  /** 0..100 */
  confidence: number
  /** one-line answer, e.g. "No credible outlet reports this." */
  headline: string
  summary: string
  reasons: string[]
  /** the claim we actually checked */
  claim: string
  sources: Source[]
  spread?: SpreadStats
  aiText?: AiTextStats
  /** what the screenshot/image/video frames looked like to the vision model */
  imageNotes?: string
  /** subnets that answered during this check */
  subnetsUsed: SubnetId[]
  /** true when the server ran without API keys and returned sample data */
  demo: boolean
  checkedAt: string
  ms: number
  /** signed token for a shareable link (/r/<token>) */
  share?: string
}

export type CheckEvent =
  | StepEvent
  | { type: 'result'; result: CheckResult }
  | { type: 'error'; message: string }
