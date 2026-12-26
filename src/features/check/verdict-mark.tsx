import { motion, useReducedMotion } from 'motion/react'
import type { Verdict } from '@shared/types'
import { cn } from '@/lib/utils'
import { ease } from '@/lib/motion'

export const VERDICT_META: Record<Verdict, { label: string; tone: 'real' | 'crimson' | 'neutral'; blurb: string }> = {
  real: { label: 'Looks real', tone: 'real', blurb: 'Credible sources back this up.' },
  fake: { label: 'Fake', tone: 'crimson', blurb: 'The evidence says this isn’t true.' },
  misleading: { label: 'Misleading', tone: 'crimson', blurb: 'Part true, but twisted or out of context.' },
  unverified: { label: 'Can’t verify', tone: 'neutral', blurb: 'Not enough evidence either way yet.' },
}

export const toneColor = { real: 'var(--real)', crimson: 'var(--crimson)', neutral: 'var(--muted-foreground)' } as const

/**
 * The animated verdict seal. Real: a clean green ring draws itself, then a tick, with a soft ripple.
 * Fake / misleading: a crimson ring, a cross struck in two beats and a short shake. Unverified: a calm grey "?".
 */
export function VerdictMark({ verdict, size = 112, delay = 0 }: { verdict: Verdict; size?: number; delay?: number }) {
  const reduce = useReducedMotion()
  const { tone } = VERDICT_META[verdict]
  const color = toneColor[tone]
  const draw = (d: number, dur = 0.55) => ({
    initial: { pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: reduce ? 0 : dur, ease, delay: delay + d },
  })

  return (
    <motion.div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      initial={false}
      animate={tone === 'crimson' && !reduce ? { x: [0, -7, 7, -5, 5, -2, 0] } : {}}
      transition={{ duration: 0.5, delay: delay + 0.95, ease: 'easeInOut' }}
    >
      {/* ripples */}
      {!reduce &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full"
            style={{ boxShadow: `0 0 0 1.5px ${color}` }}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: [0.85, 1.9], opacity: [0.55, 0] }}
            transition={{ duration: 1.6, ease: 'easeOut', delay: delay + 0.7 + i * 0.28 }}
          />
        ))}
      {/* glow */}
      <motion.span
        className="absolute inset-[12%] rounded-full blur-2xl"
        style={{ background: color }}
        initial={{ opacity: 0 }}
        animate={{ opacity: tone === 'neutral' ? 0.12 : 0.32 }}
        transition={{ duration: 0.8, delay: delay + 0.5 }}
      />
      <svg viewBox="0 0 100 100" className="relative size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <motion.circle
          cx="50"
          cy="50"
          r="44"
          stroke={color}
          strokeWidth="4"
          style={{ rotate: -90, transformOrigin: '50% 50%' }}
          {...draw(0, 0.7)}
        />
        <motion.circle
          cx="50"
          cy="50"
          r="36"
          fill={color}
          initial={{ scale: reduce ? 1 : 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.12 }}
          style={{ transformOrigin: '50% 50%' }}
          transition={{ duration: 0.6, ease, delay: delay + 0.45 }}
        />
        {tone === 'real' && <motion.path d="M31 51.5 44.5 64 70 37" stroke={color} strokeWidth="7" {...draw(0.6, 0.5)} />}
        {tone === 'crimson' && (
          <>
            <motion.path d="M35 35 65 65" stroke={color} strokeWidth="7" {...draw(0.6, 0.28)} />
            <motion.path d="M65 35 35 65" stroke={color} strokeWidth="7" {...draw(0.82, 0.28)} />
          </>
        )}
        {tone === 'neutral' && (
          <>
            <motion.path d="M39 40a11 11 0 1 1 15.5 10c-3 1.5-4.5 3.5-4.5 6.5v2" stroke={color} strokeWidth="6.5" {...draw(0.6, 0.6)} />
            <motion.circle cx="50" cy="70" r="3.6" fill={color} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + 1.1 }} />
          </>
        )}
      </svg>
    </motion.div>
  )
}

export function VerdictPill({ verdict, className }: { verdict: Verdict; className?: string }) {
  const { label, tone } = VERDICT_META[verdict]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium tracking-wide uppercase',
        tone === 'real' && 'bg-real-soft text-real',
        tone === 'crimson' && 'bg-crimson-soft text-crimson',
        tone === 'neutral' && 'bg-muted text-muted-foreground',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}
