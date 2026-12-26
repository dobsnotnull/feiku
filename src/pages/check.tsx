import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  AtSign,
  Check,
  CircleDashed,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  MinusCircle,
  RotateCcw,
  TriangleAlert,
  Upload,
  Video,
  X as XIcon,
} from 'lucide-react'
import type { CheckInput, CheckKind, CheckResult, Source } from '@shared/types'
import { cn } from '@/lib/utils'
import { ease } from '@/lib/motion'
import { STEPS, SUBNETS } from '@/lib/subnets'
import { BorderBeam } from '@/components/ui/border-beam'
import { fileToDataUrl, videoToSheet, useCheck, type CheckState, type HistoryItem, type StepState } from '@/features/check/use-check'
import { VERDICT_META, VerdictMark, VerdictPill, toneColor } from '@/features/check/verdict-mark'

const TABS: { id: CheckKind; label: string; icon: typeof FileText; placeholder: string }[] = [
  { id: 'text', label: 'Claim', icon: FileText, placeholder: 'Paste the claim, message or headline you want checked…' },
  { id: 'link', label: 'Article', icon: Link2, placeholder: 'https://news-site.com/the-story' },
  { id: 'tweet', label: 'Post on X', icon: AtSign, placeholder: 'https://x.com/user/status/1234567890' },
  { id: 'image', label: 'Screenshot', icon: ImageIcon, placeholder: '' },
  { id: 'video', label: 'Video', icon: Video, placeholder: 'https://youtube.com/watch?v=… or x.com/…/status/…' },
]

const VIDEO_HOST_RE = /^(https?:\/\/)?([a-z0-9-]+\.)*(youtube\.com|youtu\.be|tiktok\.com|instagram\.com\/reel|facebook\.com\/watch|vimeo\.com)/i

export default function CheckPage() {
  const { state, run, reset, history, show, clearHistory } = useCheck()
  const busy = state.phase === 'running'

  return (
    <main className="relative min-h-svh px-4 pt-28 pb-24 sm:px-6">
      <div aria-hidden className="grid-bg pointer-events-none fixed inset-0 [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,black,transparent)]" />
      <VerdictFlash state={state} />

      <div className="relative mx-auto max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.9, ease }}>
          <p className="label-tactical">Checker</p>
          <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-semibold tracking-[-0.045em]">
            What do you want <span className="text-muted-foreground">checked?</span>
          </h1>
        </motion.div>

        <AnimatePresence mode="wait">
          {state.phase === 'idle' && (
            <motion.div key="form" exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.35, ease }}>
              <CheckForm onSubmit={run} disabled={busy} />
              <History items={history} onOpen={show} onClear={clearHistory} />
            </motion.div>
          )}
          {state.phase !== 'idle' && (
            <motion.div key="run" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }}>
              <InputEcho state={state} />
              {state.phase === 'done' ? (
                <ResultCard result={state.result} steps={state.steps} />
              ) : (
                <Progress state={state} />
              )}
              <div className="mt-6 flex justify-center">
                <button
                  onClick={reset}
                  className="inline-flex h-10 items-center gap-2 rounded-full border bg-background/60 px-5 text-sm font-medium transition-all hover:bg-muted active:scale-[0.97]"
                >
                  <RotateCcw className="size-4" />
                  {busy ? 'Cancel' : 'Check something else'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}

/* ─────────────────────────────── Input form ─────────────────────────────── */

function CheckForm({ onSubmit, disabled }: { onSubmit: (i: CheckInput) => void; disabled: boolean }) {
  const [kind, setKind] = useState<CheckKind>('text')
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [sheet, setSheet] = useState<{ src: string; name: string; duration: number } | null>(null)
  const [caption, setCaption] = useState('')
  const [reading, setReading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLInputElement>(null)
  const tab = TABS.find((t) => t.id === kind)!

  // Pasting a link into the claim box switches to the right tab.
  useEffect(() => {
    const t = text.trim()
    if (kind === 'text' && /^https?:\/\/\S+$/.test(t)) {
      setUrl(t)
      setText('')
      setKind(VIDEO_HOST_RE.test(t) ? 'video' : /^(https?:\/\/)?(www\.|mobile\.)?(x|twitter)\.com\/[^/]+\/status/i.test(t) ? 'tweet' : 'link')
    }
  }, [text, kind])

  // Paste an image from the clipboard anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (file) {
        setKind('image')
        void pick(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  async function pick(file: File) {
    if (!file.type.startsWith('image/')) return setErr('That file is not an image.')
    setErr(null)
    try {
      setImage(await fileToDataUrl(file))
    } catch {
      setErr('Could not read that image. Try a PNG or JPG.')
    }
  }

  async function pickVideo(file: File) {
    if (!file.type.startsWith('video/')) return setErr('That file is not a video.')
    setErr(null)
    setReading(true)
    try {
      const { sheet: src, duration } = await videoToSheet(file)
      setSheet({ src, name: file.name, duration })
      setUrl('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not read that video.')
    } finally {
      setReading(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    if (kind === 'text') {
      if (text.trim().length < 8) return setErr('Add a bit more detail so there is something to check.')
      return onSubmit({ kind, text: text.trim() })
    }
    if (kind === 'image') {
      if (!image) return setErr('Add a screenshot first.')
      return onSubmit({ kind, image })
    }
    if (kind === 'video') {
      const cap = caption.trim() || undefined
      if (sheet) return onSubmit({ kind, frames: [sheet.src], caption: cap })
      if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) return setErr('Upload a video or paste a full link starting with https://')
      return onSubmit({ kind, url: url.trim(), caption: cap })
    }
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) return setErr('Paste a full link starting with https://')
    onSubmit({ kind, url: url.trim() })
  }

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease, delay: 0.1 }}
      className="relative mt-8 rounded-3xl border bg-card p-2 shadow-overlay"
    >
      <div role="tablist" aria-label="What are you checking?" className="flex gap-1 rounded-2xl bg-muted/60 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={kind === t.id}
            onClick={() => {
              setKind(t.id)
              setErr(null)
            }}
            className={cn(
              'relative flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-medium transition-colors',
              kind === t.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {kind === t.id && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-card shadow-raised" transition={{ type: 'spring', bounce: 0.18, duration: 0.5 }} />}
            <t.icon className="relative size-3.5" />
            <span className="relative hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="p-3 pt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={kind} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease }}>
            {kind === 'text' && (
              <textarea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
                }}
                rows={5}
                maxLength={8000}
                placeholder={tab.placeholder}
                className="w-full resize-none bg-transparent px-1 text-[16px] leading-relaxed outline-none placeholder:text-muted-foreground/70"
              />
            )}
            {(kind === 'link' || kind === 'tweet') && (
              <div className="flex items-center gap-2 rounded-2xl border bg-background/60 px-3.5 focus-within:border-foreground/30">
                <tab.icon className="size-4 text-muted-foreground" />
                <input
                  autoFocus
                  inputMode="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={tab.placeholder}
                  className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
                />
              </div>
            )}
            {kind === 'image' && (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  const f = e.dataTransfer.files[0]
                  if (f) void pick(f)
                }}
                className={cn(
                  'relative grid min-h-48 place-items-center overflow-hidden rounded-2xl border border-dashed transition-colors',
                  dragging ? 'border-crimson bg-crimson-soft' : 'bg-background/60',
                )}
              >
                {image ? (
                  <div className="relative w-full p-3">
                    <img src={image} alt="Your screenshot" className="mx-auto max-h-72 rounded-xl object-contain" />
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      aria-label="Remove image"
                      className="glass absolute top-5 right-5 grid size-8 place-items-center rounded-full border"
                    >
                      <XIcon className="size-4" />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-3 p-8 text-center">
                    <span className="grid size-12 place-items-center rounded-2xl border bg-card">
                      <Upload className="size-5" />
                    </span>
                    <span className="text-[14px] font-medium">Drop a screenshot, click to upload, or paste it</span>
                    <span className="text-[12.5px] text-muted-foreground">PNG, JPG or WebP. We read the text and look for signs of editing.</span>
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
              </div>
            )}
            {kind === 'video' && (
              <div className="space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragging(false)
                    const f = e.dataTransfer.files[0]
                    if (f) void pickVideo(f)
                  }}
                  className={cn(
                    'relative grid min-h-40 place-items-center overflow-hidden rounded-2xl border border-dashed transition-colors',
                    dragging ? 'border-crimson bg-crimson-soft' : 'bg-background/60',
                  )}
                >
                  {sheet ? (
                    <div className="relative w-full p-3">
                      <img src={sheet.src} alt="Frames from your video" className="mx-auto max-h-64 rounded-xl object-contain" />
                      <p className="mt-2 text-center font-mono text-[11px] text-muted-foreground">
                        {sheet.name} · {Math.round(sheet.duration)}s · 6 frames
                      </p>
                      <button
                        type="button"
                        onClick={() => setSheet(null)}
                        aria-label="Remove video"
                        className="glass absolute top-5 right-5 grid size-8 place-items-center rounded-full border"
                      >
                        <XIcon className="size-4" />
                      </button>
                    </div>
                  ) : reading ? (
                    <div className="flex flex-col items-center gap-3 p-8 text-center">
                      <Loader2 className="size-5 animate-spin text-crimson" />
                      <span className="text-[13px] text-muted-foreground">Pulling frames from your video…</span>
                    </div>
                  ) : (
                    <button type="button" onClick={() => videoRef.current?.click()} className="flex flex-col items-center gap-3 p-7 text-center">
                      <span className="grid size-12 place-items-center rounded-2xl border bg-card">
                        <Video className="size-5" />
                      </span>
                      <span className="text-[14px] font-medium">Drop a video or click to upload</span>
                      <span className="text-[12.5px] text-muted-foreground">We take 6 frames on your device. The video itself isn’t uploaded.</span>
                    </button>
                  )}
                  <input ref={videoRef} type="file" accept="video/*" hidden onChange={(e) => e.target.files?.[0] && pickVideo(e.target.files[0])} />
                </div>
                {!sheet && (
                  <div className="flex items-center gap-2 rounded-2xl border bg-background/60 px-3.5 focus-within:border-foreground/30">
                    <Link2 className="size-4 text-muted-foreground" />
                    <input
                      inputMode="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder={`or paste a link: ${tab.placeholder}`}
                      className="h-11 w-full bg-transparent text-[14.5px] outline-none placeholder:text-muted-foreground/70"
                    />
                  </div>
                )}
                <input
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={1000}
                  placeholder="What is it supposed to show? e.g. “Flooding in Lagos yesterday” (optional, but helps)"
                  className="h-11 w-full rounded-2xl border bg-background/60 px-3.5 text-[14.5px] outline-none placeholder:text-muted-foreground/70 focus:border-foreground/30"
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className={cn('text-[12.5px]', err ? 'text-crimson' : 'text-muted-foreground')}>
            {err ?? (kind === 'text' ? 'Tip: paste a link and we’ll switch to the right mode.' : kind === 'video' ? 'Best for old footage passed off as new' : 'Free · no sign-up · ~20 seconds')}
          </p>
          <button
            type="submit"
            disabled={disabled || reading}
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-crimson px-6 text-[14.5px] font-medium text-white shadow-[0_10px_40px_-12px_var(--crimson)] transition-all duration-300 hover:brightness-110 active:scale-[0.97] disabled:opacity-60"
          >
            Feiku it
            <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </motion.form>
  )
}

/* ─────────────────────────────── Running ─────────────────────────────── */

function InputEcho({ state }: { state: Exclude<CheckState, { phase: 'idle' }> }) {
  const { input } = state
  const Icon = TABS.find((t) => t.id === input.kind)!.icon
  return (
    <div className="mt-8 flex items-start gap-3 rounded-2xl border bg-card/70 p-4">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted">
        <Icon className="size-4" />
      </span>
      {input.kind === 'image' && input.image ? (
        <img src={input.image} alt="Your screenshot" className="max-h-28 rounded-lg" />
      ) : input.kind === 'video' ? (
        <div className="min-w-0 space-y-2 pt-1">
          {input.frames?.[0] && <img src={input.frames[0]} alt="Frames from your video" className="max-h-28 rounded-lg" />}
          {input.url && <p className="truncate text-[14px]">{input.url}</p>}
          {input.caption && <p className="text-[13.5px] text-muted-foreground">Shared as: “{input.caption}”</p>}
        </div>
      ) : (
        <p className="line-clamp-3 pt-1 text-[14.5px] break-all sm:break-normal">{input.text ?? input.url}</p>
      )}
    </div>
  )
}

function StepIcon({ s }: { s?: StepState }) {
  if (!s || s.status === 'pending') return <CircleDashed className="size-4 text-muted-foreground/50" />
  if (s.status === 'running') return <Loader2 className="size-4 animate-spin text-crimson" />
  if (s.status === 'done')
    return (
      <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.45 }} className="grid size-4 place-items-center rounded-full bg-foreground text-background">
        <Check className="size-2.5" strokeWidth={3.5} />
      </motion.span>
    )
  if (s.status === 'skipped') return <MinusCircle className="size-4 text-muted-foreground/60" />
  return <TriangleAlert className="size-4 text-amber" />
}

function Progress({ state }: { state: Extract<CheckState, { phase: 'running' | 'error' }> }) {
  const error = state.phase === 'error'
  return (
    <div className="relative mt-4 overflow-hidden rounded-3xl border bg-card p-6 shadow-overlay">
      {!error && <BorderBeam size={160} duration={4} colorFrom="var(--crimson)" colorTo="transparent" borderWidth={1.5} />}
      {!error && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden opacity-60">
          <div className="animate-scan h-1/2 w-full bg-gradient-to-b from-transparent via-crimson/[0.07] to-transparent" />
        </div>
      )}
      <div className="relative flex items-center justify-between">
        <p className="label-tactical">{error ? 'Check stopped' : 'Checking across subnets'}</p>
        {!error && <span className="font-mono text-[11px] text-muted-foreground">live</span>}
      </div>
      <ol className="relative mt-5 space-y-1">
        {STEPS.map((step, i) => {
          const s = state.steps[step.id]
          const sub = s?.subnet ?? step.subnet
          return (
            <motion.li
              key={step.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: s ? 1 : 0.45, x: 0 }}
              transition={{ duration: 0.5, ease, delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl px-2 py-2.5"
            >
              <span className="mt-0.5">
                <StepIcon s={s} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className={cn('text-[14px]', s?.status === 'running' && 'font-medium')}>{step.label}</span>
                  {sub && (
                    <span className="rounded-md border px-1.5 py-px font-mono text-[10px] text-muted-foreground">
                      SN{SUBNETS[sub].netuid} {SUBNETS[sub].name}
                    </span>
                  )}
                </div>
                <AnimatePresence>
                  {s?.detail && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                      {s.detail}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.li>
          )
        })}
      </ol>
      {error && (
        <div className="relative mt-4 rounded-2xl border border-crimson/30 bg-crimson-soft p-4 text-[14px] text-crimson">{state.message}</div>
      )}
    </div>
  )
}

/* ─────────────────────────────── Result ─────────────────────────────── */

/** Full-page wash of colour when a verdict lands: green for real, crimson for anything that isn't legit. */
function VerdictFlash({ state }: { state: CheckState }) {
  if (state.phase !== 'done') return null
  const tone = VERDICT_META[state.result.verdict].tone
  if (tone === 'neutral') return null
  return (
    <motion.div
      key={state.result.checkedAt}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0.35] }}
      transition={{ duration: 1.6, ease, times: [0, 0.25, 1] }}
      style={{ background: `radial-gradient(ellipse 70% 55% at 50% 30%, color-mix(in oklch, ${toneColor[tone]} 16%, transparent), transparent 70%)` }}
    />
  )
}

function ResultCard({ result }: { result: CheckResult; steps: Partial<Record<string, StepState>> }) {
  const meta = VERDICT_META[result.verdict]
  const color = toneColor[meta.tone]
  return (
    <motion.section
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, ease }}
      className="relative mt-4 overflow-hidden rounded-3xl border bg-card shadow-overlay"
      style={{ borderColor: `color-mix(in oklch, ${color} 45%, transparent)` }}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-56"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.3 }}
        style={{ background: `linear-gradient(to bottom, color-mix(in oklch, ${color} 13%, transparent), transparent)` }}
      />

      {result.demo && (
        <div className="relative border-b border-amber/30 bg-amber/10 px-6 py-2.5 text-[12.5px] text-amber">
          Demo result: the server has no API keys yet, so this is sample data, not a real check.
        </div>
      )}

      <div className="relative flex flex-col items-center gap-5 px-6 pt-10 pb-8 text-center sm:flex-row sm:items-center sm:gap-7 sm:text-left">
        <VerdictMark verdict={result.verdict} size={120} delay={0.15} />
        <div className="min-w-0">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.75 }} className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <VerdictPill verdict={result.verdict} />
            <span className="font-mono text-[11px] text-muted-foreground">{result.confidence}% confidence</span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, ease, delay: 0.85 }}
            className="mt-3 text-[clamp(1.4rem,3.2vw,1.9rem)] leading-tight font-semibold tracking-[-0.03em]"
          >
            {result.headline}
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1 }} className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
            {result.summary}
          </motion.p>
        </div>
      </div>

      <ConfidenceBar value={result.confidence} color={color} />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease, delay: 1.15 }}
        className="relative grid gap-px border-t bg-border sm:grid-cols-2"
      >
        <Panel title="Why">
          <ul className="space-y-2.5">
            {result.reasons.map((r) => (
              <li key={r} className="flex gap-2.5 text-[13.5px] leading-snug">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: color }} />
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-5 label-tactical">Claim checked</p>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">“{result.claim}”</p>
        </Panel>

        <Panel title="Signals">
          <div className="space-y-4">
            {result.spread && (
              <div>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">Spread, last {result.spread.windowDays} days</span>
                  <span className="font-mono">SN13</span>
                </div>
                <div className="mt-1.5 flex gap-4 text-[14px]">
                  <span>
                    <b className="font-semibold tabular-nums">{result.spread.xPosts.toLocaleString()}</b> <span className="text-muted-foreground">on X</span>
                  </span>
                  <span>
                    <b className="font-semibold tabular-nums">{result.spread.redditPosts.toLocaleString()}</b> <span className="text-muted-foreground">on Reddit</span>
                  </span>
                </div>
                {result.spread.earliestAuthor && (
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Earliest seen: {result.spread.earliestAuthor}
                    {result.spread.earliest && ` · ${new Date(result.spread.earliest).toLocaleDateString()}`}
                  </p>
                )}
              </div>
            )}
            {result.aiText && (
              <div>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">Reads as AI-written</span>
                  <span className="font-mono">SN32</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: result.aiText.aiShare > 0.5 ? 'var(--crimson)' : 'var(--foreground)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round(result.aiText.aiShare * 100)}%` }}
                    transition={{ duration: 1.1, ease, delay: 1.4 }}
                  />
                </div>
                <p className="mt-1 font-mono text-[12px] text-muted-foreground">{Math.round(result.aiText.aiShare * 100)}%</p>
              </div>
            )}
            {result.imageNotes && (
              <div>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">What the frames show</span>
                  <span className="font-mono">SN64</span>
                </div>
                <p className="mt-1.5 text-[13px] leading-snug">{result.imageNotes}</p>
              </div>
            )}
            {!result.spread && !result.aiText && !result.imageNotes && <p className="text-[13px] text-muted-foreground">No extra signals for this check.</p>}
          </div>
        </Panel>
      </motion.div>

      {result.sources.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.3 }} className="relative border-t p-6">
          <p className="label-tactical">Receipts · {result.sources.length} sources</p>
          <ol className="mt-4 space-y-2">
            {result.sources.map((s, i) => (
              <SourceRow key={`${s.url}-${i}`} s={s} n={i + 1} />
            ))}
          </ol>
        </motion.div>
      )}

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4">
        <div className="flex flex-wrap gap-1.5">
          {result.subnetsUsed.map((id) => (
            <span key={id} className="rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
              SN{SUBNETS[id].netuid} {SUBNETS[id].name}
            </span>
          ))}
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">{(result.ms / 1000).toFixed(1)}s</span>
      </div>
    </motion.section>
  )
}

function ConfidenceBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="relative mx-6 mb-6 h-1 overflow-hidden rounded-full bg-muted">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 1.2, ease, delay: 0.9 }} />
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card p-6">
      <p className="label-tactical mb-4">{title}</p>
      {children}
    </div>
  )
}

function SourceRow({ s, n }: { s: Source; n: number }) {
  let host = ''
  try {
    host = new URL(s.url).hostname.replace(/^www\./, '')
  } catch {
    /* keep empty */
  }
  return (
    <li>
      <a href={s.url} target="_blank" rel="noreferrer noopener" className="group flex gap-3 rounded-xl border bg-background/40 p-3 transition-colors hover:bg-muted/60">
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{String(n).padStart(2, '0')}</span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[13.5px] leading-snug font-medium">{s.title || host}</p>
          {s.snippet && <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">{s.snippet}</p>}
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {s.type === 'x' ? `X · ${s.author ?? ''}` : host}
            {s.date && ` · ${new Date(s.date).toLocaleDateString()}`}
          </p>
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>
    </li>
  )
}

/* ─────────────────────────────── History ─────────────────────────────── */

function History({ items, onOpen, onClear }: { items: HistoryItem[]; onOpen: (i: HistoryItem) => void; onClear: () => void }) {
  if (!items.length) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-12">
      <div className="flex items-center justify-between">
        <p className="label-tactical">Your recent checks</p>
        <button onClick={onClear} className="font-mono text-[11px] text-muted-foreground hover:text-foreground">
          Clear
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((h) => (
          <li key={h.id}>
            <button onClick={() => onOpen(h)} className="flex w-full items-center gap-3 rounded-2xl border bg-card/70 p-3 text-left transition-colors hover:bg-muted/60">
              <VerdictPill verdict={h.result.verdict} className="shrink-0" />
              <span className="truncate text-[13.5px]">{h.input.preview}</span>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">{new Date(h.result.checkedAt).toLocaleDateString()}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] text-muted-foreground">Saved only in this browser.</p>
    </motion.div>
  )
}
