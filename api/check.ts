// POST /api/check — runs a Feiku check and streams progress as newline-delimited JSON (one CheckEvent per line).

import type { CheckEvent, CheckInput } from '../shared/types.js'
import { runCheck, validate } from '../server/pipeline.js'
import { allow } from '../server/ratelimit.js'
import { packResult } from '../server/share.js'

export async function POST(request: Request): Promise<Response> {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  if (!allow(ip)) {
    return Response.json({ error: 'Daily limit reached. Come back tomorrow.' }, { status: 429 })
  }

  let input: CheckInput
  try {
    input = (await request.json()) as CheckInput
  } catch {
    return Response.json({ error: 'Bad request.' }, { status: 400 })
  }
  const problem = validate(input)
  if (problem) return Response.json({ error: problem }, { status: 400 })

  const encoder = new TextEncoder()
  let gone = false // the visitor cancelled or closed the page
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: CheckEvent) => {
        if (gone) return
        const out = e.type === 'result' ? { ...e, result: { ...e.result, share: packResult(e.result) } } : e
        controller.enqueue(encoder.encode(`${JSON.stringify(out)}\n`))
      }
      try {
        await runCheck(input, emit)
      } catch (err) {
        console.error('check failed', err)
        emit({ type: 'error', message: err instanceof Error ? err.message.slice(0, 200) : 'The check failed.' })
      } finally {
        if (!gone) controller.close()
      }
    },
    cancel() {
      gone = true
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  })
}
