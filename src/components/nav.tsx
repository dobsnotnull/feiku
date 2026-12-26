import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ease } from '@/lib/motion'
import { Logo } from './logo'
import { GithubIcon } from './github-icon'
import { ThemeToggle } from './theme-toggle'

export const REPO_URL = 'https://github.com/dobsnotnull/feiku'

export function Nav() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(() => scrollY.get() > 24)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24))
  const onCheck = useLocation().pathname.startsWith('/check')

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease, delay: 0.1 }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4"
    >
      <nav
        className={cn(
          'flex w-full max-w-5xl items-center justify-between rounded-full border px-3 py-2 pl-4 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
          scrolled || onCheck ? 'glass shadow-[0_8px_30px_-12px_rgb(0_0_0/0.25)]' : 'border-transparent',
        )}
      >
        <Link to="/" aria-label="Feiku home">
          <Logo />
        </Link>
        <div className="flex items-center gap-1 font-mono text-[12.5px] text-muted-foreground sm:gap-2">
          {!onCheck && (
            <>
              <a href="/#how" className="hidden rounded-full px-3 py-1.5 transition-colors hover:text-foreground sm:inline">
                How it works
              </a>
              <a href="/#subnets" className="hidden rounded-full px-3 py-1.5 transition-colors hover:text-foreground md:inline">
                Subnets
              </a>
            </>
          )}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Source on GitHub"
            className="grid size-8 place-items-center rounded-full transition-colors hover:bg-muted hover:text-foreground"
          >
            <GithubIcon className="size-4" />
          </a>
          <ThemeToggle />
          {!onCheck && (
            <Link
              to="/check"
              className="group ml-1 inline-flex h-8 items-center gap-1.5 rounded-full whitespace-nowrap bg-crimson px-3.5 font-sans text-[13px] font-medium text-white transition-all duration-300 hover:brightness-110 active:scale-[0.97]"
            >
              <span className="sm:hidden">Check</span>
              <span className="hidden sm:inline">Check something</span>
              <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          )}
        </div>
      </nav>
    </motion.header>
  )
}
