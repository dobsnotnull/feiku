import { cn } from '@/lib/utils'

/** The Feiku mark: a scanner viewfinder around an F whose middle bar is the crimson "caught it" line. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7 shrink-0', className)}>
      <rect width="32" height="32" rx="9" fill="#0B0B0C" className="dark:fill-[#1a1a1c]" />
      <g fill="none" stroke="#F4F4F5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.55">
        <path d="M6.5 10.5V8.5a2 2 0 0 1 2-2h2" />
        <path d="M21.5 6.5h2a2 2 0 0 1 2 2v2" />
        <path d="M25.5 21.5v2a2 2 0 0 1-2 2h-2" />
        <path d="M10.5 25.5h-2a2 2 0 0 1-2-2v-2" />
      </g>
      <path d="M12.5 22.5V10.5H20.5" fill="none" stroke="#F4F4F5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 16.5H18" fill="none" stroke="var(--crimson)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="21.25" cy="16.5" r="1.55" fill="var(--crimson)" />
    </svg>
  )
}

export function Logo({ className, jp = true }: { className?: string; jp?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-[-0.03em]">Feiku</span>
      {jp && <span className="font-jp hidden text-[11px] text-muted-foreground/70 sm:inline">フェイク</span>}
    </span>
  )
}
