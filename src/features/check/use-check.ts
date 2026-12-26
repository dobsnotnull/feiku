import { useCallback, useRef, useState } from 'react'
import type { CheckEvent, CheckInput, CheckResult, StepId, StepStatus, SubnetId } from '@shared/types'

export type StepState = { status: StepStatus; detail?: string; subnet?: SubnetId }
export type CheckState =
  | { phase: 'idle' }
  | { phase: 'running'; steps: Partial<Record<StepId, StepState>>; input: CheckInput }
  | { phase: 'done'; steps: Partial<Record<StepId, StepState>>; result: CheckResult; input: CheckInput }
  | { phase: 'error'; steps: Partial<Record<StepId, StepState>>; message: string; input: CheckInput }

export interface HistoryItem {
  id: string
  input: { kind: CheckInput['kind']; preview: string }
  result: CheckResult
}

const HISTORY_KEY = 'feiku-history'

export function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as HistoryItem[]
  } catch {
    return []
  }
}

function saveHistory(item: HistoryItem) {
  const next = [item, ...loadHistory()].slice(0, 12)
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked: history is a nice-to-have */
  }
  return next
}

export function previewOf(input: CheckInput) {
  if (input.kind === 'image') return 'Screenshot'
  return (input.text ?? input.url ?? '').slice(0, 140)
}

/** Runs a check against /api/check and follows its NDJSON progress stream. */
export function useCheck() {
  const [state, setState] = useState<CheckState>({ phase: 'idle' })
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory())
  const abortRef = useRef<AbortController | null>(null)

  const run = useCallback(async (input: CheckInput) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    let steps: Partial<Record<StepId, StepState>> = {}
    setState({ phase: 'running', steps, input })

    const fail = (message: string) => setState({ phase: 'error', steps, message, input })

    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: ctrl.signal,
      })
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        return fail(body.error ?? `Something went wrong (${res.status}).`)
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      let finished = false
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        let nl: number
        while ((nl = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, nl).trim()
          buffer = buffer.slice(nl + 1)
          if (!line) continue
          const event = JSON.parse(line) as CheckEvent
          if (event.type === 'step') {
            steps = { ...steps, [event.id]: { status: event.status, detail: event.detail, subnet: event.subnet } }
            setState({ phase: 'running', steps, input })
          } else if (event.type === 'result') {
            finished = true
            setState({ phase: 'done', steps, result: event.result, input })
            setHistory(saveHistory({ id: crypto.randomUUID(), input: { kind: input.kind, preview: previewOf(input) }, result: event.result }))
          } else if (event.type === 'error') {
            finished = true
            fail(event.message)
          }
        }
      }
      if (!finished) fail('The check stopped before it finished. Try again.')
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      fail('Could not reach Feiku. Check your connection and try again.')
    }
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setState({ phase: 'idle' })
  }, [])

  const show = useCallback((item: HistoryItem) => {
    abortRef.current?.abort()
    setState({ phase: 'done', steps: {}, result: item.result, input: { kind: item.input.kind, text: item.input.preview } })
  }, [])

  const clearHistory = useCallback(() => {
    localStorage.removeItem(HISTORY_KEY)
    setHistory([])
  }, [])

  return { state, run, reset, history, show, clearHistory }
}

/** Downscale an image file in the browser to a JPEG data URL (max 1600px side), so uploads stay small. */
export async function fileToDataUrl(file: File, max = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.86)
}
