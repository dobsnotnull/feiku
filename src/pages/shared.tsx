import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import type { CheckResult } from '@shared/types'
import { ease } from '@/lib/motion'
import { ResultCard, VerdictFlash } from '@/features/check/result-card'

type State = { phase: 'loading' } | { phase: 'ok'; result: CheckResult } | { phase: 'error'; message: string }

/** Someone else's result, opened from a share link. */
export default function SharedPage() {
  const { token = '' } = useParams()
  const [state, setState] = useState<State>({ phase: 'loading' })

  useEffect(() => {
    const ctrl = new AbortController()
    setState({ phase: 'loading' })
    fetch(`/api/share?t=${encodeURIComponent(token)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = (await res.json()) as { result?: CheckResult; error?: string }
        if (body.result) setState({ phase: 'ok', result: { ...body.result, share: token } })
        else setState({ phase: 'error', message: body.error ?? 'This link could not be opened.' })
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setState({ phase: 'error', message: 'Could not reach Feiku. Check your connection and try again.' })
      })
    return () => ctrl.abort()
  }, [token])

  return (
    <main className="relative min-h-svh px-4 pt-28 pb-24 sm:px-6">
      <div aria-hidden className="grid-bg pointer-events-none fixed inset-0 [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,black,transparent)]" />
      {state.phase === 'ok' && <VerdictFlash result={state.result} />}
      <div className="relative mx-auto max-w-3xl">
        {state.phase === 'ok' && (
          <>
            <motion.div initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.9, ease }}>
              <p className="label-tactical">Shared check · {new Date(state.result.checkedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
              <h1 className="mt-3 text-[clamp(1.5rem,4vw,2.2rem)] leading-[1.15] font-semibold tracking-[-0.035em] break-words">“{state.result.claim}”</h1>
            </motion.div>
            <ResultCard result={state.result} />
            <p className="mt-4 text-center text-[12.5px] text-muted-foreground">This is what the evidence showed on that day. News moves, so check again if it’s old.</p>
          </>
        )}
        {state.phase === 'error' && (
          <div className="pt-16 text-center">
            <p className="label-tactical">Shared check</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">We can’t open this one.</h1>
            <p className="mt-3 text-[14.5px] text-muted-foreground">{state.message}</p>
          </div>
        )}
        {state.phase !== 'loading' && (
          <div className="mt-6 flex justify-center">
            <Link
              to="/check"
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-crimson px-6 text-[14.5px] font-medium text-white transition-all duration-300 hover:brightness-110 active:scale-[0.97]"
            >
              Check something yourself
              <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
