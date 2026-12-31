import { motion } from 'motion/react'
import { useState } from 'react'
import { ArrowUpRight, Check, Share2 } from 'lucide-react'
import type { CheckResult, Source } from '@shared/types'
import { ease } from '@/lib/motion'
import { SUBNETS } from '@/lib/subnets'
import { VERDICT_META, VerdictMark, VerdictPill, toneColor } from './verdict-mark'

/** Full-page wash of colour when a verdict lands: green for real, crimson for anything that isn't legit. */
export function VerdictFlash({ result }: { result: CheckResult }) {
  const tone = VERDICT_META[result.verdict].tone
  if (tone === 'neutral') return null
  return (
    <motion.div
      key={result.checkedAt}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0.35] }}
      transition={{ duration: 1.6, ease, times: [0, 0.25, 1] }}
      style={{ background: `radial-gradient(ellipse 70% 55% at 50% 30%, color-mix(in oklch, ${toneColor[tone]} 16%, transparent), transparent 70%)` }}
    />
  )
}

export function ResultCard({ result }: { result: CheckResult }) {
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
                  <span className="text-muted-foreground">What the picture shows</span>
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
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-muted-foreground">{(result.ms / 1000).toFixed(1)}s</span>
          {result.share && <ShareButton token={result.share} result={result} />}
        </div>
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

/** Shares the result link: the system share sheet on phones, copy to clipboard elsewhere. */
function ShareButton({ token, result }: { token: string; result: CheckResult }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function share() {
    const url = `${location.origin}/r/${token}`
    const touch = window.matchMedia('(pointer: coarse)').matches
    if (touch && navigator.share) {
      try {
        await navigator.share({ title: `${VERDICT_META[result.verdict].label}: ${result.headline}`, url })
        return
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2200)
  }
  return (
    <button
      onClick={share}
      className="inline-flex h-9 items-center gap-2 rounded-full border bg-background/60 px-4 text-[13px] font-medium transition-all hover:bg-muted active:scale-[0.97]"
    >
      {state === 'copied' ? <Check className="size-3.5 text-real" /> : <Share2 className="size-3.5" />}
      <span aria-live="polite">{state === 'copied' ? 'Link copied' : state === 'failed' ? 'Couldn’t copy' : 'Share result'}</span>
    </button>
  )
}
