import { BadgeCheck, CornerUpRight, Play, Quote } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Example } from '@/lib/examples'
import { cn } from '@/lib/utils'

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
}

/** Highlight #hashtags, @mentions and $cashtags like X does. */
function richText(text: string) {
  return text.split(/(\s+)/).map((part, i) =>
    /^[#@$][\w]+/.test(part) ? (
      <span key={i} className="text-sky-500">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

/** The example itself, drawn the way it looked where it spread. */
export function ExampleBody({ ex, size = 'sm' }: { ex: Example; size?: 'sm' | 'lg' }) {
  const lg = size === 'lg'
  switch (ex.type) {
    case 'x':
      return (
        <div>
          <div className="flex items-start gap-2.5">
            <span className={cn('grid shrink-0 place-items-center rounded-full bg-muted font-semibold text-muted-foreground', lg ? 'size-10 text-[13px]' : 'size-8 text-[11px]')}>
              {initials(ex.name)}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1">
                <span className={cn('truncate font-semibold', lg ? 'text-[14.5px]' : 'text-[13px]')}>{ex.name}</span>
                <BadgeCheck className={cn('shrink-0', lg ? 'size-4' : 'size-3.5', ex.badge === 'gov' ? 'fill-zinc-400 text-card' : 'fill-sky-500 text-card')} />
              </div>
              <span className={cn('text-muted-foreground', lg ? 'text-[13px]' : 'text-[12px]')}>
                @{ex.handle} · {ex.date}
              </span>
            </div>
            <XLogo className={cn('shrink-0 text-foreground/70', lg ? 'size-4' : 'size-3.5')} />
          </div>
          <p className={cn('mt-2.5 leading-snug', lg ? 'text-[15px]' : 'line-clamp-3 text-[13px]')}>{richText(ex.text)}</p>
        </div>
      )
    case 'article':
      return (
        <div>
          <div className="flex items-center gap-2">
            <span className={cn('grid shrink-0 place-items-center rounded-md bg-foreground font-bold text-background', lg ? 'size-6 text-[11px]' : 'size-5 text-[9.5px]')}>
              {ex.outlet[0]}
            </span>
            <span className={cn('font-semibold', lg ? 'text-[13px]' : 'text-[12px]')}>{ex.outlet}</span>
            <span className={cn('text-muted-foreground', lg ? 'text-[12.5px]' : 'text-[11.5px]')}>· {ex.date}</span>
          </div>
          {ex.photo && (
            <div className={cn('relative mt-2.5 overflow-hidden rounded-xl border bg-muted', lg ? 'aspect-[16/6]' : 'aspect-[16/6]')}>
              <img src={ex.photo} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            </div>
          )}
          <h4 className={cn('mt-2.5 font-semibold tracking-[-0.01em]', lg ? 'text-[19px] leading-snug' : 'line-clamp-2 text-[14.5px] leading-snug')}>{ex.headline}</h4>
          {(lg || !ex.photo) && (
            <p className={cn('mt-1.5 text-muted-foreground', lg ? 'line-clamp-2 text-[14px] leading-relaxed' : 'line-clamp-2 text-[12.5px] leading-snug')}>{ex.dek}</p>
          )}
          {!ex.photo && (
            <div className="mt-3 space-y-1.5" aria-hidden>
              <div className="h-1.5 w-full rounded-full bg-muted" />
              <div className="h-1.5 w-3/5 rounded-full bg-muted" />
            </div>
          )}
        </div>
      )
    case 'image':
      return (
        <div>
          <div className={cn('relative overflow-hidden rounded-xl border', lg ? 'aspect-[2/1]' : 'aspect-[16/7]')}>
            {ex.photo ? <FakePhoto src={ex.photo} lg={lg} /> : <ImageMotif motif={ex.motif} />}
            <span className="absolute top-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider text-white/90 backdrop-blur">
              {ex.photo ? 'AI-GENERATED' : 'IMAGE'}
            </span>
          </div>
          <p className={cn('mt-2.5 font-medium leading-snug', lg ? 'text-[15px]' : 'line-clamp-1 text-[13px]')}>“{ex.caption}”</p>
          <p className={cn('mt-0.5 text-muted-foreground', lg ? 'text-[12.5px]' : 'text-[11.5px]')}>
            {ex.where} · {ex.date}
          </p>
        </div>
      )
    case 'video':
      return (
        <div>
          <div className={cn('relative overflow-hidden rounded-xl border bg-[radial-gradient(ellipse_at_30%_30%,#3a3a3f,#0e0e10)]', lg ? 'aspect-[2/1]' : 'aspect-[16/7]')}>
            <div aria-hidden className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(0deg,transparent_0_3px,rgba(255,255,255,.06)_3px_4px)]" />
            <span className="absolute top-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider text-white/90">VIDEO</span>
            <span className="absolute inset-0 grid place-items-center">
              <span className={cn('grid place-items-center rounded-full bg-white/90 text-black shadow-lg', lg ? 'size-12' : 'size-9')}>
                <Play className={cn('translate-x-px fill-current', lg ? 'size-5' : 'size-4')} />
              </span>
            </span>
            <div className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/25">
              <div className="h-full w-1/3 rounded-full bg-white/90" />
            </div>
          </div>
          <p className={cn('mt-2.5 font-medium leading-snug', lg ? 'text-[15px]' : 'line-clamp-1 text-[13px]')}>“{ex.caption}”</p>
          <p className={cn('mt-0.5 text-muted-foreground', lg ? 'text-[12.5px]' : 'text-[11.5px]')}>
            {ex.where} · {ex.date}
          </p>
        </div>
      )
    case 'message':
      return (
        <div className="rounded-xl bg-[#0b141a]/90 p-2.5 dark:bg-[#0b141a]">
          <div className={cn('max-w-[95%] rounded-lg rounded-tl-none bg-[#202c33] px-2.5 py-2 text-[#e9edef] shadow', lg ? 'text-[14.5px]' : 'text-[12.5px]')}>
            <p className="mb-1 flex items-center gap-1 text-[10.5px] text-[#8696a0] italic">
              <CornerUpRight className="size-3" /> Forwarded many times
            </p>
            <p className={cn('leading-snug', !lg && 'line-clamp-3')}>{ex.text}</p>
            <p className="mt-1 text-right text-[10px] text-[#8696a0]">{ex.app}</p>
          </div>
        </div>
      )
    case 'claim':
      return (
        <div className="relative">
          <Quote className={cn('text-crimson/60', lg ? 'size-6' : 'size-5')} />
          <p className={cn('mt-2 font-medium leading-snug', lg ? 'text-[17px]' : 'line-clamp-3 text-[14px]')}>{ex.text}</p>
          <p className={cn('mt-1.5 text-muted-foreground', lg ? 'text-[12.5px]' : 'text-[11.5px]')}>Popular claim</p>
        </div>
      )
  }
}

/** A real viral fake, blurred and stamped so the page never spreads it clean. */
function FakePhoto({ src, lg }: { src: string; lg: boolean }) {
  return (
    <>
      <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full scale-110 object-cover object-[50%_22%] blur-[3px] saturate-[.85]" />
      <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_14px,color-mix(in_oklab,var(--crimson)_14%,transparent)_14px_16px)]" />
      <span className="absolute inset-0 grid place-items-center">
        <span
          className={cn(
            '-rotate-12 rounded-md border-2 border-crimson bg-black/35 font-mono font-bold tracking-[0.2em] text-crimson shadow-[0_0_24px_color-mix(in_oklab,var(--crimson)_45%,transparent)] backdrop-blur-[2px]',
            lg ? 'px-4 py-1.5 text-[22px]' : 'px-3 py-1 text-[15px]',
          )}
        >
          FAKE
        </span>
      </span>
    </>
  )
}

/** Abstract stand-ins for viral images (we don't reproduce the real photos). */
function ImageMotif({ motif }: { motif: 'smoke' | 'portrait' }) {
  if (motif === 'smoke')
    return (
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,#8a9099,#c9c4bb_60%,#6f6a5f)]">
        <div className="absolute bottom-[18%] left-[38%] size-[46%] rounded-full bg-[#2b2b2d] opacity-80 blur-xl" />
        <div className="absolute bottom-[30%] left-[30%] size-[34%] rounded-full bg-[#3d3d40] opacity-70 blur-lg" />
        <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[#4a4740]" />
        <div className="absolute bottom-[16%] left-[8%] h-[10%] w-[60%] bg-[#d9d4c9]" />
      </div>
    )
  return (
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#d7dbe2,#7f8894_75%)]">
      <div className="absolute top-[14%] left-1/2 size-[22%] -translate-x-1/2 rounded-full bg-[#e8d9cb] blur-[1px]" />
      <div className="absolute top-[8%] left-1/2 h-[9%] w-[14%] -translate-x-1/2 rounded-t-full bg-white" />
      <div className="absolute bottom-0 left-1/2 h-[58%] w-[62%] -translate-x-1/2 rounded-t-[45%] bg-[#fbfbfb] shadow-[inset_0_-12px_24px_rgba(0,0,0,.12)]" />
      <div className="absolute bottom-0 left-1/2 h-[58%] w-px -translate-x-1/2 bg-black/10" />
    </div>
  )
}

/** A full example card for the marquee: the post/article as it looked, then the verdict and source. */
export function ExampleCard({ ex, footer, className }: { ex: Example; footer: ReactNode; className?: string }) {
  return (
    <a
      href={ex.url}
      target="_blank"
      rel="noreferrer noopener"
      className={cn('group flex w-[300px] shrink-0 flex-col justify-between gap-3 rounded-2xl border bg-card p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-overlay', className)}
    >
      <ExampleBody ex={ex} />
      {footer}
    </a>
  )
}
