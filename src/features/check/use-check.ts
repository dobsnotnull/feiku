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
  if (input.kind === 'video') return input.caption?.trim() || input.url || 'Uploaded video'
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

/**
 * Pull 6 evenly spaced frames from a video file in the browser and lay them out as one 3×2 contact sheet (JPEG data
 * URL). One image works with every vision model and keeps the upload small; the video itself never leaves the device.
 */
export async function videoToSheet(file: File, count = 6): Promise<{ sheet: string; duration: number }> {
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = url
  try {
    await new Promise<void>((res, rej) => {
      video.onloadeddata = () => res()
      video.onerror = () => rej(new Error('This video format can’t be read by your browser. Try MP4.'))
    })
    const duration = Number.isFinite(video.duration) ? video.duration : 0
    const cols = 3
    const rows = Math.ceil(count / cols)
    const w = 480
    const h = Math.round((w * (video.videoHeight || 9)) / (video.videoWidth || 16))
    const canvas = document.createElement('canvas')
    canvas.width = w * cols
    canvas.height = h * rows
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < count; i++) {
      const t = duration ? (duration * (i + 0.5)) / count : 0
      await new Promise<void>((res) => {
        video.onseeked = () => res()
        video.currentTime = Math.min(t, Math.max(0, duration - 0.05))
        if (!duration) res()
      })
      ctx.drawImage(video, (i % cols) * w, Math.floor(i / cols) * h, w, h)
    }
    return { sheet: canvas.toDataURL('image/jpeg', 0.8), duration }
  } finally {
    URL.revokeObjectURL(url)
  }
}
