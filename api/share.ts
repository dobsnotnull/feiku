// GET /api/share?t=<token> — the result inside a share link, as JSON for the app.
// GET /api/share?t=<token>&card=1 — a small HTML page with the verdict in its meta tags. vercel.json sends link-preview
// bots (WhatsApp, X, Telegram…) here for /r/<token>, because they do not run the app's JavaScript.

import type { CheckResult } from '../shared/types.js'
import { labelFor } from '../server/pipeline.js'
import { unpackResult } from '../server/share.js'

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const token = url.searchParams.get('t') ?? ''
  const result = unpackResult(token)

  if (!url.searchParams.has('card')) {
    if (!result) return Response.json({ error: 'This link is broken or was changed.' }, { status: 404 })
    return Response.json({ result }, { headers: { 'Cache-Control': 'public, max-age=3600' } })
  }
  return new Response(card(result, url.origin, token), {
    status: result ? 200 : 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'" },
  })
}

function card(result: CheckResult | null, origin: string, token: string) {
  const live = result && !result.demo
  // Demo results are sample data, so their preview never shows a verdict.
  const title = live ? `${labelFor(result.verdict)}: ${result.headline}` : result ? 'Demo result · Feiku' : 'Feiku — is this real?'
  const description = live
    ? `Claim checked: “${result.claim}” ${result.confidence}% confidence, ${result.sources.length} sources.`
    : result
      ? 'Sample data from Feiku’s demo mode, not a real check.'
      : 'Fact-check anything in seconds, powered by decentralized AI on Bittensor.'
  const image = `${origin}/${live ? `og-${result.verdict}` : 'og'}.png`
  const link = result ? `${origin}/r/${token}` : origin
  const [t, d, i, l] = [title, description, image, link].map(escapeHtml)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${t}</title>
<meta name="description" content="${d}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Feiku">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${i}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${l}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><h1>${t}</h1><p>${d}</p><p><a href="${l}">Open on Feiku</a></p></body>
</html>`
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
