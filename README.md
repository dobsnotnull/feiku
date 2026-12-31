<p align="center">
  <img src="public/logo.svg" width="88" alt="Feiku logo" />
</p>

<h1 align="center">Feiku <sub><sub>フェイク</sub></sub></h1>

<p align="center">
  <b>Is this real?</b> Paste a claim, a news link, a post on X, a screenshot or a video.<br/>
  Feiku checks it against the open web, X and Reddit through <b>four Bittensor subnets</b>, then gives you a verdict <i>and the receipts</i>.
</p>

<p align="center">
  <img src="public/og.png" width="760" alt="Feiku: Is this real?" />
</p>

---

## Why

Fake news, AI images and scam screenshots move faster than anyone can check them. Most fact-checkers are one company deciding what's true.
Feiku splits every check across specialised, decentralized networks on [Bittensor](https://bittensor.com). Each one does one job, and you see what
each one found, with links to every source so you can check it yourself.

## Subnets used

| Subnet | Project | What Feiku uses it for |
| --- | --- | --- |
| **SN22** | [Desearch](https://desearch.ai) | Reads the article behind a link, the post behind an X link and video pages; searches the open web and X for who else reports the claim |
| **SN13** | [Data Universe](https://www.macrocosmos.ai) (Macrocosmos) | Pulls live X and Reddit posts to measure how a claim is spreading, who posted it first and who is pushing it; YouTube transcripts for video links |
| **SN32** | [It's AI](https://its-ai.org) | Scores how much of an article or caption reads as AI-written |
| **SN64** | [Chutes](https://chutes.ai) | Open models on decentralized GPUs: reads screenshots and video frames (vision), pulls out the claim, and weighs the evidence into a verdict |

Each one does a job the others can't. A step only runs when it applies (AI-text scoring, for example, needs 200+ characters), and the UI says when one was skipped.

## How a check works

```mermaid
flowchart LR
  A[Claim / Article / Post / Screenshot / Video] --> R{Read}
  R -- link, post --> D1[SN22 Desearch<br/>extract + tweet lookup]
  R -- screenshot, video frames --> C1[SN64 Chutes<br/>vision model]
  R -- YouTube link --> Y[SN13 Data Universe<br/>transcript]
  R --> C2[SN64 Chutes<br/>pull out the claim]
  C2 --> W[SN22 Desearch<br/>web search]
  C2 --> X[SN22 Desearch<br/>X search]
  C2 --> S[SN13 Data Universe<br/>spread on X + Reddit]
  R --> T[SN32 It's AI<br/>AI-text score]
  W & X & S & T --> V[SN64 Chutes<br/>verdict from evidence only]
  V --> OUT((Real · Fake · Misleading · Can't verify))
```

1. **Read**: turn the input into text (article extraction, tweet lookup, a vision model for screenshots, or video frames / transcripts for videos).
2. **Claim**: an LLM states the single checkable claim and writes search terms.
3. **Evidence, in parallel**: web search, X search, social spread, AI-text detection.
4. **Verdict**: an LLM judges *only* the evidence it was given and has to cite its sources. Virality never counts as proof.
   If the searches find nothing, Feiku says *Can't verify* instead of letting a model guess.

Progress streams to the browser step by step (NDJSON), so you watch each subnet work. A **real** verdict lands with a clean green animation;
**fake** or **misleading** lands in crimson.

## Videos

Upload a clip or paste a YouTube / X / TikTok link, and optionally say what it's being shared as ("flooding in Lagos yesterday").
For uploads, the browser takes 6 frames and lays them out as one contact sheet, so **the video itself never leaves your device**.
A vision model reads on-screen text and clues to where and when it was filmed, then search looks for the original footage.
This is built to catch the most common video fake: **real footage passed off as something else**. Feiku does not claim to forensically detect deepfakes.

## Verdicts

| Verdict | Meaning |
| --- | --- |
| 🟢 **Looks real** | Credible independent sources confirm it |
| 🔴 **Fake** | Credible sources debunk it, or it's fabricated with no credible support |
| 🔴 **Misleading** | Partly true, exaggerated, outdated or out of context |
| ⚪ **Can't verify** | Not enough evidence either way |

## Sharing a result

Every result has a **Share result** button. The result travels inside the link itself, compressed and signed by the server, so there is no
database, and nobody can edit a link to make Feiku say something it didn't. Apps like WhatsApp and X get a preview card with the verdict.
Links carry the claim, verdict and sources, never your screenshot or video. Demo results stay labelled as demo.

## Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Motion, Lenis smooth scroll, Geist / Geist Mono, Magic UI-style components (border beam, animated beam, magic card, cobe globe)
- **Backend:** two Vercel functions using the Web `Request`/`Response` API: `api/check.ts` streams NDJSON, `api/share.ts` opens share links
- **No accounts, no database:** recent checks are stored in your browser only

## Run it locally

```bash
git clone https://github.com/dobsnotnull/feiku.git
cd feiku
npm install
cp .env.example .env   # add your keys (optional, see below)
npm run dev            # http://localhost:5173
```

The dev server serves `/api/*` from the `api/` folder, the same way Vercel does in production.

Run the tests with `npm test`. They fake all four subnets, so they need no keys.

### Keys

| Variable | Where to get it | Needed for |
| --- | --- | --- |
| `CHUTES_API_KEY` | [chutes.ai](https://chutes.ai) | Required for live checks (claim, vision, verdict) |
| `DESEARCH_API_KEY` | [console.desearch.ai](https://console.desearch.ai) | Links, X posts, web + X search |
| `MACROCOSMOS_API_KEY` | [app.macrocosmos.ai](https://app.macrocosmos.ai) | Spread on X + Reddit |
| `ITSAI_API_KEY` | [its-ai.org](https://its-ai.org) | AI-written text score |
| `FEIKU_SHARE_SECRET` | any long random string | Optional: signs share links (otherwise derived from the Chutes key) |

Missing keys only switch off their own step, and the UI shows that step as skipped. With **no `CHUTES_API_KEY`**, Feiku runs in **demo mode**:
the same flow with sample data, clearly labelled *Demo result* in the UI.

## Deploy

1. Import the repo in [Vercel](https://vercel.com/new). The framework (Vite) is detected from `vercel.json`.
2. Add the keys above under **Settings → Environment Variables**.
3. Optional: `DAILY_CHECKS_PER_IP` (default `25`) caps checks per visitor per day.

## Project structure

```
api/check.ts          POST /api/check: validates input, streams the check
api/share.ts          GET /api/share: opens a share link, or renders its preview card
server/pipeline.ts    the check itself: read → claim → evidence → verdict
server/subnets.ts     clients for Chutes, Desearch, Data Universe, It's AI
server/share.ts       packs and signs results into share links
server/demo.ts        demo mode (no keys)
shared/types.ts       types shared by browser and server
src/pages/landing.tsx landing page
src/pages/check.tsx   the checker
src/pages/shared.tsx  a result opened from a share link
src/features/check/   streaming hook + verdict animations
tests/                pipeline and share-link tests
```

## The name

**フェイク (feiku)** is how Japanese says "fake". It's a loanword: the English word, written in katakana, the script Japan uses for words borrowed
from other languages.

## Limits

Feiku is a research aid, not an oracle. It can be wrong, especially on very new stories that nobody has reported yet. Always open the receipts.

---

Built for the 2026 Bittensor Global Hackathon, Track 3: *Build with Bittensor Subnets*.

## Image credits

Landing-page photos are public domain: NASA photos, and the viral AI-generated fake (no human author), which is always shown blurred and stamped FAKE. See [`public/examples/CREDITS.md`](public/examples/CREDITS.md).

## License

MIT
