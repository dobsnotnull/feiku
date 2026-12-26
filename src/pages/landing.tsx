import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { ArrowRight, AtSign, Clapperboard, FileText, Image as ImageIcon, Link2, ScanSearch, ShieldCheck, Sparkles } from 'lucide-react'
import type { Verdict } from '@shared/types'
import { ease } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { SUBNETS } from '@/lib/subnets'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import { BorderBeam } from '@/components/ui/border-beam'
import { MagicCard } from '@/components/ui/magic-card'
import { LogoMark } from '@/components/logo'
import { Footer } from '@/components/footer'
import { VerdictMark, VerdictPill } from '@/features/check/verdict-mark'

const NetworkGlobe = lazy(() => import('./network-globe'))

export function Landing() {
  return (
    <main className="overflow-x-clip">
      <Hero />
      <Ticker />
      <HowItWorks />
      <Subnets />
      <Network />
      <NameOrigin />
      <FinalCta />
      <Footer />
    </main>
  )
}

/* ─────────────────────────────── Hero ─────────────────────────────── */

const headline = ['Is', 'this', 'real?']

function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -80])
  const opacity = useTransform(scrollYProgress, [0, 0.75], [1, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.96])

  return (
    <section ref={ref} className="relative flex min-h-svh items-center px-6 pt-28 pb-16">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 left-1/2 size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-crimson opacity-[0.07] blur-[120px]"
      />
      {/* discreet katakana watermark */}
      <span
        aria-hidden
        className="font-jp pointer-events-none absolute right-[-2vw] bottom-[6vh] text-[18vw] leading-none font-bold text-foreground/[0.025] select-none"
      >
        フェイク
      </span>

      <motion.div style={{ y, opacity, scale }} className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9, ease, delay: 0.15 }}
            className="glass inline-flex items-center gap-2 rounded-full border px-3 py-1.5"
          >
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-crimson opacity-70" />
              <span className="relative inline-flex size-1.5 rounded-full bg-crimson" />
            </span>
            <span className="label-tactical !text-[10.5px]">Fact-checking on Bittensor · 4 subnets</span>
          </motion.div>

          <h1 className="mt-7 font-mono text-[clamp(3rem,9vw,7.25rem)] leading-[0.95] font-semibold tracking-[-0.065em]">
            {headline.map((word, i) => (
              <span key={word} className="inline-block overflow-hidden pr-[0.2em] pb-[0.08em] align-bottom">
                <motion.span
                  className={cn('inline-block', i < 2 ? 'text-muted-foreground' : 'relative')}
                  initial={{ y: '105%', opacity: 0, filter: 'blur(10px)' }}
                  animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 1.1, ease, delay: 0.25 + i * 0.1 }}
                >
                  {word}
                  {i === 2 && <ScanUnderline />}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1, ease, delay: 0.75 }}
            className="mt-7 max-w-xl text-[clamp(1rem,1.6vw,1.15rem)] leading-relaxed text-muted-foreground"
          >
            Paste a claim, a news link, a post, a screenshot or a video. Feiku checks it against the open web, X and Reddit through{' '}
            <span className="text-foreground">four Bittensor subnets</span>, then shows you the verdict and the receipts.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 0.95 }}
            className="mt-10 flex flex-wrap gap-3"
          >
            <Link
              to="/check"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-crimson px-7 text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_var(--crimson)] transition-all duration-300 hover:brightness-110 active:scale-[0.97]"
            >
              Check something
              <ArrowRight className="size-4 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how"
              className="inline-flex h-12 items-center gap-2 rounded-full border bg-background/50 px-7 text-[15px] font-medium transition-all duration-300 hover:bg-muted active:scale-[0.97]"
            >
              How it works
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.2 }}
            className="mt-10 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[12px] text-muted-foreground"
          >
            {[
              [FileText, 'Claims'],
              [Link2, 'Articles'],
              [AtSign, 'Posts on X'],
              [ImageIcon, 'Screenshots'],
              [Clapperboard, 'Videos'],
            ].map(([Icon, label]) => {
              const I = Icon as typeof FileText
              return (
                <span key={label as string} className="inline-flex items-center gap-1.5">
                  <I className="size-3.5" /> {label as string}
                </span>
              )
            })}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.3, ease, delay: 0.5 }}
        >
          <HeroDemo />
        </motion.div>
      </motion.div>
    </section>
  )
}

function ScanUnderline() {
  const reduce = useReducedMotion()
  return (
    <motion.span
      aria-hidden
      className="absolute -bottom-1 left-0 h-[0.07em] rounded-full bg-crimson"
      initial={{ width: 0 }}
      animate={{ width: reduce ? '88%' : ['0%', '88%'] }}
      transition={{ duration: 0.9, ease, delay: 1.1 }}
    />
  )
}

// Real, documented cases (each links to the fact-check or official source in the marquee).
const DEMOS: { kind: string; text: string; verdict: Verdict; why: string }[] = [
  { kind: 'Post on X', text: '“The SEC grants approval for #Bitcoin ETFs.” (posted from @SECGov, Jan 9 2024)', verdict: 'fake', why: 'Account was hacked · SEC Chair denied it within the hour' },
  { kind: 'Claim', text: 'NASA has confirmed water ice at the Moon’s poles.', verdict: 'real', why: 'NASA / JPL release, Aug 2018' },
  { kind: 'Screenshot', text: 'Photo of Pope Francis in a white designer puffer jacket.', verdict: 'fake', why: 'Made with Midjourney · first posted on Reddit' },
  { kind: 'Video', text: '“CCTV of the February 2023 earthquake in Turkey.”', verdict: 'misleading', why: 'Real Turkey quake, but the footage is from 2020' },
]

/** Hero visual: a check card that cycles through example inputs, scanning then stamping each verdict. */
function HeroDemo() {
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'scan' | 'done'>('scan')
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return setPhase('done')
    setPhase('scan')
    const t1 = setTimeout(() => setPhase('done'), 2100)
    const t2 = setTimeout(() => setI((n) => (n + 1) % DEMOS.length), 5600)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [i, reduce])

  const d = DEMOS[i]
  const scanning = phase === 'scan'
  const tone = d.verdict === 'real' ? 'var(--real)' : 'var(--crimson)'

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="relative overflow-hidden rounded-3xl border bg-card p-5 shadow-overlay">
        {scanning ? (
          <BorderBeam size={120} duration={3} colorFrom="var(--crimson)" colorTo="transparent" borderWidth={1.5} />
        ) : (
          <motion.div
            key={`glow-${i}`}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.6] }}
            transition={{ duration: 1.2 }}
            style={{ boxShadow: `inset 0 0 0 1.5px ${tone}, inset 0 0 60px -20px ${tone}` }}
          />
        )}

        <div className="flex items-center justify-between">
          <span className="label-tactical">{d.kind}</span>
          <span className="font-mono text-[11px] text-muted-foreground">{scanning ? 'checking…' : 'checked'}</span>
        </div>

        <div className="relative mt-4 overflow-hidden rounded-2xl border bg-background/60 p-4">
          <motion.p key={d.text} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="text-[15px] leading-snug">
            {d.text}
          </motion.p>
          {scanning && (
            <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="animate-scan h-full w-full bg-gradient-to-b from-transparent via-crimson/15 to-transparent" />
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {(['sn22', 'sn13', 'sn32', 'sn64'] as const).map((id, k) => (
            <motion.div
              key={id}
              className="rounded-lg border px-2 py-1.5 text-center"
              animate={scanning ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
              transition={scanning ? { duration: 1.4, repeat: Infinity, delay: k * 0.2 } : { duration: 0.3 }}
            >
              <div className="font-mono text-[10px] text-muted-foreground">SN{SUBNETS[id].netuid}</div>
              <div className="truncate text-[11px] font-medium">{SUBNETS[id].name}</div>
            </motion.div>
          ))}
        </div>

        <div className="mt-5 flex min-h-[88px] items-center gap-4">
          {scanning ? (
            <div className="flex w-full flex-col gap-2">
              <div className="h-3 w-2/3 animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--muted),color-mix(in_oklch,var(--muted),var(--foreground)_12%),var(--muted))] bg-[length:200%_100%]" />
              <div className="h-3 w-1/2 animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--muted),color-mix(in_oklch,var(--muted),var(--foreground)_12%),var(--muted))] bg-[length:200%_100%]" />
            </div>
          ) : (
            <>
              <VerdictMark key={`m-${i}`} verdict={d.verdict} size={76} />
              <motion.div key={`t-${i}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease, delay: 0.5 }}>
                <VerdictPill verdict={d.verdict} />
                <p className="mt-2 text-[13px] text-muted-foreground">{d.why}</p>
              </motion.div>
            </>
          )}
        </div>
      </div>
      {/* stacked cards behind for depth */}
      <div aria-hidden className="absolute inset-x-6 -bottom-3 -z-10 h-full rounded-3xl border bg-card/60" />
      <div aria-hidden className="absolute inset-x-12 -bottom-6 -z-20 h-full rounded-3xl border bg-card/30" />
    </div>
  )
}

/* ─────────────────────────────── Ticker ─────────────────────────────── */

// Real headlines and viral posts, with the source that settled them.
const TICKER: { t: string; v: Verdict; kind: string; source: string; url: string }[] = [
  { t: 'SEC’s X account announces Bitcoin ETF approval', v: 'fake', kind: 'Post on X', source: 'TechCrunch', url: 'https://techcrunch.com/2024/01/09/sec-account-hacked-sharing-unauthorized-tweet-regarding-bitcoin-spot-etf/' },
  { t: 'SEC approves 11 spot Bitcoin ETFs', v: 'real', kind: 'Article', source: 'Axios', url: 'https://www.axios.com/2024/01/10/sec-approves-spot-bitcoin-etfs-after-much-hype' },
  { t: 'Photo of an explosion near the Pentagon', v: 'fake', kind: 'Image', source: 'NPR', url: 'https://www.npr.org/2023/05/22/1177590231/fake-viral-images-of-an-explosion-at-the-pentagon-were-probably-created-by-ai' },
  { t: 'NASA confirms water ice at the Moon’s poles', v: 'real', kind: 'Article', source: 'NASA JPL', url: 'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles' },
  { t: 'Pope Francis in a white puffer jacket', v: 'fake', kind: 'Image', source: 'Full Fact', url: 'https://fullfact.org/news/puffer-coat-pope-ai-generated/' },
  { t: '“WhatsApp will start charging, forward this”', v: 'fake', kind: 'Message', source: 'WhatsApp', url: 'https://blog.whatsapp.com/it-is-a-hoax-really-it-is' },
  { t: 'James Webb Space Telescope launches on Christmas Day', v: 'real', kind: 'Article', source: 'NASA', url: 'https://science.nasa.gov/missions/webb/nasas-webb-telescope-launches-to-see-first-galaxies-distant-worlds/' },
  { t: 'Video of a tsunami in Turkey after the 2023 quake', v: 'fake', kind: 'Video', source: 'Full Fact', url: 'https://fullfact.org/online/turkey-earthquake-2023-tsunami-durban/' },
  { t: 'CCTV of the February 2023 Turkey earthquake', v: 'misleading', kind: 'Video', source: 'Full Fact', url: 'https://fullfact.org/online/old-video-turkey-earthquake-izmir/' },
  { t: 'The Great Wall is visible from space with the naked eye', v: 'fake', kind: 'Claim', source: 'Scientific American', url: 'https://www.scientificamerican.com/article/is-chinas-great-wall-visible-from-space/' },
]

function Ticker() {
  const row = [...TICKER, ...TICKER]
  return (
    <section aria-label="Real examples" className="group/ticker relative border-y py-5 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <div className="flex w-max animate-[ticker_70s_linear_infinite] gap-3 group-hover/ticker:[animation-play-state:paused]">
        {row.map((item, i) => (
          <a
            key={i}
            href={item.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-hidden={i >= TICKER.length}
            tabIndex={i >= TICKER.length ? -1 : 0}
            className="flex shrink-0 items-center gap-3 rounded-full border bg-card py-2 pr-4 pl-2 transition-colors hover:bg-muted"
          >
            <VerdictPill verdict={item.v} className="!px-2 !py-0.5 !text-[10px]" />
            <span className="text-[13px] whitespace-nowrap">{item.t}</span>
            <span className="font-mono text-[10.5px] whitespace-nowrap text-muted-foreground">
              {item.kind} · {item.source} ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────────────── How it works ─────────────────────────────── */

function SectionHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 1, ease }}
      className="max-w-2xl"
    >
      <p className="label-tactical">{eyebrow}</p>
      <h2 className="mt-4 text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.04em]">{title}</h2>
      {children && <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">{children}</p>}
    </motion.div>
  )
}

function Node({ nodeRef, children, className, label }: { nodeRef: RefObject<HTMLDivElement | null>; children: ReactNode; className?: string; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={nodeRef} className={cn('z-10 grid size-14 place-items-center rounded-2xl border bg-card shadow-raised', className)}>
        {children}
      </div>
      {label && <span className="font-mono text-[10.5px] whitespace-nowrap text-muted-foreground">{label}</span>}
    </div>
  )
}

function HowItWorks() {
  const box = useRef<HTMLDivElement>(null)
  const ins = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const core = useRef<HTMLDivElement>(null)
  const subs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const out = useRef<HTMLDivElement>(null)
  const inputIcons = [FileText, Link2, AtSign, ImageIcon]
  const inputLabels = ['Claim', 'Article', 'Post', 'Screenshot']
  const subIds = ['sn22', 'sn13', 'sn32', 'sn64'] as const

  return (
    <section id="how" className="scroll-mt-24 px-6 py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow="How it works" title={<>One question in. <span className="text-muted-foreground">Receipts out.</span></>}>
          Feiku splits every check across specialised subnets on Bittensor, so no single company decides what&rsquo;s true. Each one does
          one job, and you see what each one found.
        </SectionHead>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-10% 0px' }}
          transition={{ duration: 1.1, ease }}
          className="relative mt-14 overflow-hidden rounded-3xl border bg-card/50 p-6 sm:p-10"
        >
          <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
          <div ref={box} className="relative flex items-center justify-between gap-4">
            <div className="flex flex-col gap-5">
              {ins.map((r, i) => {
                const I = inputIcons[i]
                return (
                  <Node key={i} nodeRef={r} label={inputLabels[i]} className="size-11 rounded-xl">
                    <I className="size-4 text-muted-foreground" />
                  </Node>
                )
              })}
            </div>
            <Node nodeRef={core} className="size-20 rounded-3xl border-crimson/40 shadow-[0_0_60px_-12px_var(--crimson)]" label="Feiku">
              <LogoMark className="size-12" />
            </Node>
            <div className="flex flex-col gap-5">
              {subs.map((r, i) => (
                <Node key={i} nodeRef={r} label={`SN${SUBNETS[subIds[i]].netuid} · ${SUBNETS[subIds[i]].name}`} className="size-11 rounded-xl">
                  <span className="font-mono text-[11px] font-semibold">{SUBNETS[subIds[i]].netuid}</span>
                </Node>
              ))}
            </div>
            <Node nodeRef={out} className="size-16 rounded-2xl" label="Verdict">
              <ShieldCheck className="size-6 text-real" />
            </Node>

            {ins.map((r, i) => (
              <AnimatedBeam key={`in-${i}`} containerRef={box} fromRef={r} toRef={core} curvature={(i - 1.5) * -18} duration={4} delay={i * 0.3} pathColor="var(--foreground)" gradientStartColor="var(--crimson)" gradientStopColor="var(--crimson)" />
            ))}
            {subs.map((r, i) => (
              <AnimatedBeam key={`sub-${i}`} containerRef={box} fromRef={core} toRef={r} curvature={(i - 1.5) * 18} duration={4} delay={1 + i * 0.3} pathColor="var(--foreground)" gradientStartColor="var(--crimson)" gradientStopColor="var(--crimson)" />
            ))}
            {subs.map((r, i) => (
              <AnimatedBeam key={`out-${i}`} containerRef={box} fromRef={r} toRef={out} curvature={(i - 1.5) * -14} duration={4} delay={2 + i * 0.3} pathColor="var(--foreground)" gradientStartColor="var(--real)" gradientStopColor="var(--real)" />
            ))}
          </div>
        </motion.div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { n: '01', icon: ScanSearch, t: 'Read', d: 'We read what you sent: the article behind a link, the post behind a tweet, the text inside a screenshot, the frames of a video.' },
            { n: '02', icon: Sparkles, t: 'Gather evidence', d: 'Subnets search the web and X, trace how it spread across X and Reddit, and test the text for AI writing. All at once.' },
            { n: '03', icon: ShieldCheck, t: 'Verdict + receipts', d: 'An open model on Chutes weighs only that evidence. You get a verdict, the reasons, and every source to check yourself.' },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-10% 0px' }}
              transition={{ duration: 0.9, ease, delay: i * 0.08 }}
            >
              <MagicCard className="h-full p-6" border="color-mix(in oklch, var(--crimson) 70%, transparent)" spotlight="color-mix(in oklch, var(--crimson) 8%, transparent)">
                <div className="flex items-center justify-between">
                  <s.icon className="size-5" />
                  <span className="font-mono text-[11px] text-muted-foreground">{s.n}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold tracking-tight">{s.t}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{s.d}</p>
              </MagicCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────── Subnets ─────────────────────────────── */

function Subnets() {
  return (
    <section id="subnets" className="scroll-mt-24 px-6 py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow="Powered by Bittensor" title={<>Four subnets. <span className="text-muted-foreground">One answer.</span></>}>
          A subnet is an open competition on Bittensor where miners race to do one job best and validators score them. Feiku plugs into
          four of them.
        </SectionHead>
        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {(['sn22', 'sn13', 'sn32', 'sn64'] as const).map((id, i) => {
            const s = SUBNETS[id]
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-10% 0px' }}
                transition={{ duration: 0.9, ease, delay: (i % 2) * 0.08 }}
              >
                <MagicCard className="h-full p-7">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="label-tactical">Subnet {s.netuid}</p>
                      <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{s.name}</h3>
                      <p className="mt-1 text-[13px] text-muted-foreground">by {s.team}</p>
                    </div>
                    <span className="font-mono text-[42px] leading-none font-semibold tracking-tighter text-foreground/10">{s.netuid}</span>
                  </div>
                  <div className="mt-6 inline-flex rounded-full bg-crimson-soft px-2.5 py-1 font-mono text-[11px] text-crimson">{s.role}</div>
                  <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">{s.does}</p>
                </MagicCard>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────── Network globe ─────────────────────────────── */

function Network() {
  return (
    <section className="relative px-6 py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
        <SectionHead eyebrow="Decentralized" title={<>Checked by a network, <span className="text-muted-foreground">not a company.</span></>}>
          The models, searches and scrapers behind every check run on miners all over the world, scored by validators for quality. No
          editorial team, no single server, no one to lean on.
        </SectionHead>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
          whileInView={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          viewport={{ once: true, margin: '-10% 0px' }}
          transition={{ duration: 1.4, ease }}
          className="relative"
        >
          <div aria-hidden className="absolute inset-[20%] rounded-full bg-crimson opacity-10 blur-[90px]" />
          <Suspense fallback={<div className="aspect-square w-full" />}>
            <NetworkGlobe />
          </Suspense>
        </motion.div>
      </div>
    </section>
  )
}

/* ─────────────────────────────── Name origin (discreet) ─────────────────────────────── */

function NameOrigin() {
  return (
    <section className="px-6 py-20">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 1, ease }}
        className="mx-auto flex max-w-3xl flex-col items-center text-center"
      >
        <span className="font-jp text-[clamp(2.5rem,6vw,4rem)] leading-none font-semibold tracking-wider">フェイク</span>
        <span className="mt-3 font-mono text-[12px] tracking-[0.3em] text-muted-foreground">FEIKU · /fe̞ːkɯ̟ᵝ/</span>
        <p className="mt-6 max-w-xl text-[14.5px] leading-relaxed text-muted-foreground">
          <span className="text-foreground">フェイク</span> is how Japanese says &ldquo;fake&rdquo;. It&rsquo;s a loanword: the English word, written in{' '}
          <span className="text-foreground">katakana</span>, the script Japan uses for words borrowed from other languages. We named a fake-detector
          after the word itself, spelled the way it travelled.
        </p>
      </motion.div>
    </section>
  )
}

/* ─────────────────────────────── Final CTA ─────────────────────────────── */

function FinalCta() {
  const verdicts = useMemo<Verdict[]>(() => ['real', 'fake'], [])
  return (
    <section className="px-6 pt-10 pb-28">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 1.1, ease }}
        className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border bg-card px-6 py-16 text-center sm:px-16"
      >
        <BorderBeam size={220} duration={9} colorFrom="var(--crimson)" colorTo="transparent" borderWidth={1.5} />
        <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="relative flex justify-center gap-6">
          {verdicts.map((v, i) => (
            <VerdictMark key={v} verdict={v} size={64} delay={i * 0.4} />
          ))}
        </div>
        <h2 className="relative mt-8 text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.045em]">
          Before you forward it, check if it&rsquo;s <span className="text-crimson">Feiku.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-md text-muted-foreground">Free, no sign-up. Takes about twenty seconds.</p>
        <Link
          to="/check"
          className="group relative mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-crimson px-8 text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_var(--crimson)] transition-all duration-300 hover:brightness-110 active:scale-[0.97]"
        >
          Open the checker
          <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5" />
        </Link>
      </motion.div>
    </section>
  )
}
