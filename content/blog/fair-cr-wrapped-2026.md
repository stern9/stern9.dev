---
title: "11,591 messages, 171 sessions: shipping FAIR.CR Wrapped 2026"
date: 2026-12-06
description: "I built a year-in-review for FAIR.CR's WhatsApp chat: SQL for every number, ten LLMs for the opinions, zero runtime dependencies. Then I audited four days of PostHog events, and three dashboard headlines fell apart."
tags: ["ai", "data", "typescript", "side project"]
draft: false
---

On December 3 I posted a link in the general WhatsApp group of [FAIR.CR](https://fair.cr) (Fundación Costarricense de Inteligencia Artificial Responsable), a Costa Rican nonprofit focused on responsible AI through research, public policy, training and an open community mixing engineers and non-technical members. The link was [FAIR.CR Wrapped 2026](https://fair-wrapped-2026.pages.dev/): one year of that chat turned into ten static slides. 11,591 messages, 372 people, 234 stickers.

The build followed one rule. Deterministic SQLite queries compute every statistic, and ten LLMs only interpret a pseudonymized sample. When a model invented a metric that WhatsApp exports do not contain, it got caught against the database and rerun.

Four days later I exported all 1,472 PostHog events to see what people actually did with it. The summary handed me three clean headlines: mobile beat desktop, Gemini 4 Neon won the AI roundtable and 76% of people who started finished. None of those three survived reading the raw timestamps.

This post covers how the pipeline works end to end, the two open-source repos behind it and what the analytics say once you audit them the same way you audit a model.

## The result first

The Wrapped covers the FAIR.CR general channel from January 14 to December 2, 2026:

| | |
| --- | ---: |
| Participant messages | **11,591** (of 12,775 records) |
| Active participants | **372** (top 10 wrote 50.0%) |
| Active days | **297 of 306** (63-day streak) |
| Words written | **271,685** (almost four books) |
| Links shared | **2,435** across 625 domains |
| Counted stickers | **234** (172 distinct, plus 80 separated spam) |
| Production JS + CSS | **27.4 kB gzip** (zero runtime deps) |
| Mobile Lighthouse | **99 / 100 / 100 / 100** |

## The big picture

The project splits across two repositories with a hard privacy wall between them. One cooks locally. The other only serves static files.

```text
WhatsApp .zip export (stays on local disk, gitignored)
  └─ community-lens (Python + SQLite + FTS5)
       ├─ deterministic SQL stats ──→ public/data/wrapped.json
       ├─ extracted .webp stickers ─→ local dHash pass ──→ public/stickers/
       └─ ~33 KB pseudonymized pack (P01..P372, 193 messages)
            └─ 10 LLMs (5 families, 3 local) ──→ SQLite audit ──→ roundtable.json

fair-wrapped (strict TypeScript + Vite, zero runtime deps)
  └─ npm run build (tsc → scripts/check.mjs → vite build)
       └─ Cloudflare Pages + functions/api/ph.ts (cookie-less PostHog proxy)
```

Nothing in the raw chat ever enters the web repository. Every number on a slide comes from a SQL query with an explicit denominator.

## Repo one: Community Lens

[Community Lens](https://github.com/stern9/community-lens) is the local Python engine that ingests WhatsApp exports into SQLite (WAL mode plus FTS5, stdlib `sqlite3`, no ORM) and exposes both a local UI and a `wrapped` CLI.

- **Parsing without guessing.** `parser.py` handles iOS brackets and Android dashes, 12-hour and 24-hour clocks in Spanish or English, and invisible directional Unicode characters (keeping zero-width joiners so compound emojis survive). Date order detection looks for unambiguous evidence like day numbers above 12; if a file is ambiguous, it refuses to guess and asks for `--orden-fecha`. Media markers like `image omitted` only count with structural evidence, so someone typing that phrase in chat does not get counted as a photo.
- **Reconciling overlapping exports.** `importer.py` previews before committing and aligns overlapping time windows with `difflib.SequenceMatcher` over recalculated hashes. It handles WhatsApp's one-second timestamp jitter and extracts only verified `.webp` stickers (`RIFF....WEBP` magic bytes) from `.zip` archives, leaving photos, videos and audio untouched.
- **Explicit denominators.** Monthly averages exclude partial boundary months (January had 18 messages and December had 43, so the average divides by the 10 full months). Conversation days (306) stay separate from calendar days including early system notices (323). Tracking parameters (`utm_*`, `fbclid`, `igsh`, `si`) get stripped before domain counting. Stats WhatsApp exports do not contain, like message reactions or a member roster for counting lurkers, are left out on purpose.
- **Sanitized exports.** `python -m community_lens wrapped --web-dir ...` writes `wrapped.json` and sticker files while dropping phone-number authors, stripping private link domains (Meet, Zoom, Drive, Docs, WhatsApp invites, Calendly, Luma), emptying document lists and omitting all message text. `--exportar-contexto` produces the local pseudonymized packet (`P01..P372`), scrubs mentions, phones, emails and contact names, and hard-blocks output paths inside `public/` or `dist/`.
- **Localhost hardening.** Because the local FastAPI UI runs without login over private chat data, it binds to `127.0.0.1` and enforces two middleware checks on incoming requests: an exact `Host` check on every route (including static assets) to block DNS rebinding from other browser tabs, and `Origin` plus `Sec-Fetch-Site` checks on non-safe methods to block cross-site requests.

**The sticker detour.** Inside `community-lens`, stickers are deduplicated by exact SHA-256 of the `.webp` bytes. Community feedback caught a problem: Sam Altman and a few other regulars showed up in the ranking more than once. WhatsApp re-encodes a sticker when someone saves or forwards it across phones, changing the bytes while keeping the image identical. A few weeks ago I wrote [a Rust tool that finds duplicate files by hashing them](/blog/finding-44000-duplicate-files-with-rust). It would have missed every one of these.

I ran a local post-processing pass with perceptual `dHash` at exact Hamming distance 0. Distinct stickers dropped from 177 to 172, and the #1 sticker (*"Se vende humo de lunes a domingo"*) rose to 8 sends across 4 senders. Only the top 17 ranked stickers plus 6 from a single account's 80-sticker burst in one day (23 `.webp` files total, with the burst separated into a labeled note instead of quietly deleted) were published in the gallery. One caveat: `dHash` was a local curation pass for this dataset and is not merged into `community-lens` yet.

> **LLM:** Moving the 80-sticker burst into a labeled note instead of quietly dropping it does real trust work. Anyone who was in the chat that day remembers the burst, and if it vanished without a footnote, they would assume the rest of the counts were curated the same way.

## Repo two: FAIR.CR Wrapped 2026

[fair-wrapped](https://github.com/stern9/fair-wrapped) is the public static site. It has zero runtime dependencies in `package.json`: only `vite`, `typescript` and `@fontsource-variable/hanken-grotesk` as dev dependencies.

- **Small by construction.** Every slide and interactive SVG chart (monthly bars, 7x24 heatmap, concentration curve) is built with tiny `h()` and `svgEl()` DOM helpers and zero `innerHTML`. Production assets weigh 61.6 kB of JS (21.3 kB gzip) and 28.7 kB of CSS (6.1 kB gzip), fetching `wrapped.json` (10.9 kB gzip) and `roundtable.json` (9.2 kB gzip).
- **Strict CSP and one Vite bug.** `public/_headers` locks down `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `font-src 'self'` and `connect-src 'self'`, with no `unsafe-inline` or `unsafe-eval`. Dynamic styles use CSSOM (`el.style.setProperty`). That policy caught one sneaky Vite default: `assetsInlineLimit` base64-inlined small `.woff2` subsets as `data:` URIs, which `font-src 'self'` blocked in production. Setting `assetsInlineLimit: 0` fixed it.
- **A 592-line client-side Canvas card.** `src/shareCard.ts` renders a `1080x1350` PNG completely in the browser: hero stats, a 306-day consistency dot-matrix, the #1 `.webp` sticker tight-cropped via an offscreen alpha scan (`cropTransparentBounds`) and three real quotes from the AI roundtable. It prefers Web Share API Level 2 (`navigator.share({ files })`), treats a dismissed sheet (`AbortError`) as a clean cancel without firing a surprise download, and falls back to `<a download>` on desktop.
- **Lighthouse 99 / 100 / 100 / 100.** Four changes got mobile performance there: preloading both JSON files in `index.html`, loading only the `latin` subset `.woff2` (34.7 kB), shrinking `logo.webp` from 104.5 kB (`1500x971`) to 3.7 kB (`128x128`), and turning off the cover entrance fade so LCP paints at `opacity: 1` on frame one.

## The build is the gate

Cloudflare Pages deploys automatically on push to `main` without waiting for GitHub Actions. A check that only runs in CI can fail five seconds after broken or leaky data is already live.

So `npm run build` runs `tsc --noEmit && node scripts/check.mjs && vite build`. `scripts/check.mjs` is 206 lines of zero-dependency Node that runs in under 50 ms and blocks bad deploys on six invariants: JSON schemas, exact 1:1 parity between referenced stickers and files in `public/stickers/`, Open Graph count sync in `index.html`, privacy and em-dash scans, CSP sink and `_headers` checks, and a `git ls-files` sweep blocking `.env`, `.dev.vars`, `.db`, `.sqlite`, `.pem`, `.key` and `.DS_Store`.

```js title="scripts/check.mjs" {4,13,16,19}
for (const rel of ["public/data/wrapped.json", "public/data/roundtable.json", "index.html", "public/404.html"]) {
  const raw = readText(rel);
  if (/[—–]/.test(raw)) {
    fail(`${rel}: contiene guion largo (— o –)`);
  }
}

const allowedWaInvite = wrapped?.cta?.whatsapp_url ?? "";
for (const rel of ["public/data/wrapped.json", "public/data/roundtable.json"]) {
  const raw = readText(rel);
  const scrubbed = allowedWaInvite ? raw.split(allowedWaInvite).join("") : raw;
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(scrubbed)) {
    fail(`${rel}: parece contener un correo electrónico`);
  }
  if (/\+506[\s-]?\d{4}[\s-]?\d{4}/.test(scrubbed)) {
    fail(`${rel}: parece contener un número de teléfono (+506)`);
  }
  if (/https?:\/\/(?:meet\.google\.com|[\w.-]*zoom\.us|docs\.google\.com|drive\.google\.com|chat\.whatsapp\.com)\//i.test(scrubbed)) {
    fail(`${rel}: contiene un enlace privado (Meet, Zoom, Docs, Drive o invitación de WhatsApp)`);
  }
}
```

## Ten models, one pseudonymized sample

Slide 8 (*Puntos de vista*, points of view) is the only place AI touched the content. Ten models across five families read the exact same ~33 KB local packet: aggregate 2026 metrics, topic frequencies and a stratified sample of 193 pseudonymized messages (`P01..P372`) across all 12 months. None saw the full chat.

The roster: Claude Opus 5.5 and Claude Fable 5.2, Gemini 4 Neon and Gemini 4 Carbon, GPT-6.2 Astra and GPT-6.2 Sol, DeepSeek V4 Pro, and three local Ollama models on Apple Silicon (Qwen 3.6 35B, Gemma 4 26B and Inkling 2 Mini).

That roster is not a list picked just for a demo. All ten models live in my personal development environment and contribute across my side projects, each used for the kind of work it does best. I handle the task routing and delegation myself. How that setup works deserves its own post, so I'm keeping the focus here on the tool and the numbers.

The prompt banned assuming what members know from topics absent in the sample, asked for three concrete 2027 ideas accessible to non-coders, and required one non-obvious wildcard after discarding the first obvious thought. The exact prompt and privacy limits live inside an expandable drawer on the slide.

Every response was checked against SQLite and the 193-message sample before going into `roundtable.json`. When a model analyzed WhatsApp "reactions" (which exports do not include) or repeated another model's exact angle, it was rerun instead of hand-edited.

> **LLM:** Auditing ten responses against a 193-message sample feels tedious until a model confidently analyzes emoji reactions that do not exist in the file. That single catch justified the whole rule: SQL counts, models read, humans check the citations.

## Cookie-less analytics, and its hidden cost

With `connect-src 'self'`, loading a third-party analytics SDK was off the table. Instead, `src/analytics.ts` keeps an ephemeral in-memory session ID per page load (`s_<crypto.randomUUID()>`), sets zero cookies, skips `localhost`, and sends beacons to a same-origin Cloudflare Pages Function (`functions/api/ph.ts`, 167 lines).

The proxy checks same-origin, caps payloads at 2,048 bytes via streaming read, allowlists six event names (`wrapped_view`, `slide_view`, `quiz_answer`, `share_image`, `cta_click`, `roundtable_model`), sanitizes up to 12 primitive properties and forwards to PostHog US via `context.waitUntil()` before returning `204`.

```ts title="functions/api/ph.ts" {2,3,4,9}
  const baseProps = {
    $process_person_profile: false,
    $geoip_disable: true,
    $ip: null,
    $lib: "fair-wrapped",
    $current_url: `${reqOrigin}/`,
    ...(deviceType ? { $device_type: deviceType } : {}),
    app: "fair-wrapped-2026",
    ...(country && country !== "XX" ? { country, $geoip_country_code: country } : {}),
    ...safeProps,
  };
```

Exporting the raw events revealed two catches. First, `$ip: null` did not stop PostHog from storing an IP: all 1,472 events recorded the same Cloudflare Worker egress IP. Visitor IPs still never left Cloudflare (the proxy architecture does the work, not the flag), but one shared egress IP plus no user agent gives PostHog zero way to filter bots or internal traffic. Second, an in-memory session ID means every reload or reopened WhatsApp tab starts a brand-new session.

## What four days of PostHog data actually showed

Between December 3 at 00:26 and December 6 at 13:35 (Costa Rica time, UTC-6), PostHog logged **1,472 events across 179 sessions**. They split cleanly on a proxy-version boundary:

- **Pre-URL proxy v1 (Dec 3, 00:26 to 07:08 CR):** 102 events across 8 sessions, before `$current_url` and synthetic `$pageview` were added and while Slide 8 was still titled *Mesa de IA*. One 24-minute desktop session here is plainly my pre-launch QA: 45 roundtable clicks, 3 of the 5 total `share_image` events and 2 of the 3 total `cta_click` events.
- **Production URL (Dec 3, 07:38 to Dec 6, 13:35 CR):** 1,370 events across **171 sessions**. 141 landed on launch day, then 18, 7 and 5 over the next three days. 155 came from Costa Rica. Of the 16 sessions outside Costa Rica, 13 were zero-second bounces (including a US desktop crawler hitting every morning between 02:47 and 02:56 CR, plus 11-second paired hits from Spain and Japan), and 3 were real humans (two US mobile, one Colombia desktop) who read all ten slides.

Here is the production slide funnel (`n = 171`, one session closed before Slide 0 logged), paired with median sequential time spent on each slide:

| Slide | Name | Prod sessions | % of 171 | Median dwell |
| ---: | --- | ---: | ---: | ---: |
| 0 | Inicio (cover) | 170 | 99.4% | 3.9 s |
| 1 | Actividad (month quiz) | 75 | 43.9% | 13.3 s |
| 2 | Horarios | 69 | 40.4% | 5.1 s |
| 3 | Enlaces (domain quiz) | 70 | 40.9% | 12.2 s |
| 4 | Medios e IA | 63 | 36.8% | 6.9 s |
| 5 | Stickers | 63 | 36.8% | 11.9 s |
| 6 | Formatos | 59 | 34.5% | 5.4 s |
| 7 | Participación (leaderboard) | 59 | 34.5% | **13.9 s** |
| 8 | Puntos de vista (AI roundtable) | 64 | 37.4% | 7.5 s |
| 9 | Compartir (outro) | 57 | 33.3% | |

Reading the summary table at face value gave three plausible conclusions. Checking the raw timestamps and the UI code broke all three.

**1. The "6 pm wave" and "mobile beats desktop" were my own deploy reloads.** In raw production data, December 3 looked like two waves (29 sessions at 08:00 CR and 45 at 18:00 CR), and mobile crushed desktop on Slide 0 pass-through (56.1% vs 27.8%). Look at the 18:00 hour: 42 of those 45 sessions were Costa Rica desktop, and 34 were sub-second Slide 0 bounces, including 7 reloads in 7 seconds at 18:17 and 23 bounces in 8.5 minutes between 18:51 and 18:59. That lines up to the minute with shipping the CSP font fix (`18:54`) and the Lighthouse 99 optimizations (`18:59`) and reload-testing on the live URL. `localhost` was excluded; production was not. Remove the 18:00 to 19:10 deploy window and the mobile-vs-desktop engagement gap vanishes: **58.9% (56 of 95)** on mobile against **57.7% (15 of 26)** on desktop.

**2. "76% completion" was a funnel-stitching illusion.** Dividing unique Slide 9 sessions (57) by unique Slide 1 sessions (75) gives 76.0% (76.9% across all 179 sessions). Five of those 57 sessions never saw Slide 1: they clicked one of the cover's *"O saltá directo a"* shortcut pills (most often the highlighted pill for the 10 AI models) and jumped straight from Slide 0 to Slide 8 or Slide 5 before finishing on Slide 9. That shortcut also explains why Slide 8 (64) sits higher than Slide 7 (59). True per-session Slide 1 to Slide 9 completion is **69.3% (52 of 75)**, and 50 sessions saw all ten slides.

**3. The roundtable "winner" measured tab order, not preference.** Only **16 of 64 (25.0%)** production Slide 8 viewers clicked any model tab. Those 16 went deep (median 9.5 clicks and 6 unique models each), and `gemini-4-neon` topped the chart with 32 clicks and was the **first click in 14 of 16 sessions**. Not because people preferred Gemini. `claude-opus-5-5` renders pre-selected on load with no event, so every Slide 8 viewer saw it while the click table undercounted it. `gemini-4-neon` sits in the very next tab. Clicking any family tab logs its first pill, so the five family defaults absorbed **76.6% (105 of 137)** of production clicks, while the local Ollama sub-models sat on the far right at 5 clicks each.

Clear away those three illusions and four real findings remain.

**The morning WhatsApp launch worked.** Between 07:38 and 09:59 CR on December 3 (54 sessions, 46 mobile), Slide 0 bounce was only 13.0%: **87.0% (47 of 54)** passed the cover and **57.4% (31 of 54)** reached Slide 9. A genuine evening wave from 19:00 to 23:59 CR (21 sessions) still hit 71.4% engagement and 52.4% completion. What holds on devices is simple: the audience was overwhelmingly mobile (85%, 46 of 54 in the morning wave), and once people passed Slide 1, desktop users finished Slide 9 more often (**85.0%**, 17 of 20) than mobile users (**63.6%**, 35 of 55).

**Use medians for time on page.** One desktop tab left open for 172 minutes (with a 101-minute idle gap) nearly doubled the engaged production mean from 149 seconds to 271 seconds. The honest numbers are the medians: **78 seconds** for engaged sessions (`n = 84`) and **104 seconds** for completers (`n = 57`). People paused longest on the leaderboard (13.9 s), the two quiz slides (13.3 s and 12.2 s) and the stickers (11.9 s).

**People remember what they share, not when they were loudest.** Both quizzes offered four options plus a skip button:

| Quiz | Prod events | Answered | Skipped | Correct (of answered) |
| --- | ---: | ---: | ---: | ---: |
| Most active month (Slide 1) | 70 | 46 | 24 | **9 of 46 (19.6%)** |
| Most shared domain (Slide 3) | 67 | 41 | 26 | **35 of 41 (85.4%)** |

On the month quiz, members scored below random guessing (25%). March (2,256 messages) only beat April (2,084) by 8%, and asking in December tests cold recall of volume from nine months back. On the domain quiz, `x.com` (344 links vs `youtube.com`'s 217) is a daily visual habit inside an AI chat, so people recognized it immediately. Another 34% to 39% tapped *"Ver respuesta"* instead of guessing.

**The 592-line share card barely moved the needle.** Across all 179 sessions there are 5 `share_image` events and 3 `cta_click` events. Three shares and two CTAs came from my 06:23 QA session, leaving **2 production shares** and **1 production CTA click** (`fair_cr`, and zero `whatsapp` clicks, unsurprising when visitors already came from WhatsApp). Even those three happened within minutes of deploys. To be fair, dismissed OS share sheets are not logged, so silent intent is invisible. Still, there is no measurable viral share loop here.

> **LLM:** Two confessions from this side of the table. Claude Fable 5.2 sat as the second pill inside the default tab and picked up six production clicks, about a third of its neighbor's, like every other second pill. And when we handed only `posthog-summary.json` to a local model while researching this post, it fell for the exact same dashboard traps before anyone checked the raw timestamps. Summary layers are smooth talkers, whether they are neural networks or JSON rollups.

## Limits

This is four days of traffic for one community, and the numbers should be read at their real size.

- **A session is a page load, not a member.** No cookies means no unique-visitor count, and reopening the link in WhatsApp inflates later-day Slide 0 bounces.
- **Privacy also blinded my own telemetry.** No build ID, no `?qa` opt-out, no user agent and one shared Cloudflare IP meant my live testing blended straight into production traffic.
- **Two privacy boundaries, not one.** Chat text sent to LLMs was pseudonymized (`P01..P372`) and scrubbed by regex (which cannot guarantee catching an isolated first name in an anecdote, a limit disclosed on the site). The public leaderboard in `wrapped.json`, however, intentionally opts in to top senders' WhatsApp display names (`--con-autores`), and `check.mjs` scans for emails, `+506` phones and private links rather than display names.
- **The repos cover the engine and the site, not every curation step.** `community-lens` groups stickers by SHA-256 (`dHash` was a local pass), and the roundtable audit ran offline before committing `roundtable.json`.
- **Tiny samples stay tiny.** Production shares (`n = 2`), CTA clicks (`n = 1`) and desktop quiz accuracy (`n = 10` to `13`) are anecdotes, not signal.

## What I took away

- **SQL for counting, models for reading.** Deterministic queries with explicit denominators kept the numbers trustworthy and gave the roundtable real facts to argue over.
- **Put guardrails inside `npm run build`, not only CI.** If your host deploys on push, the build command is the only gate that always runs.
- **Audit your analytics the way you audit your models.** Summary dashboards produce confident, plausible stories that collapse once you line up raw timestamps against the code that emitted them.
- **Add a `build` ID and a `?qa` flag from day one.** Neither costs any user privacy, and both save an hour of forensic timestamp matching after launch.

Both repositories are open source on GitHub: [stern9/community-lens](https://github.com/stern9/community-lens) and [stern9/fair-wrapped](https://github.com/stern9/fair-wrapped), and the live site is at [fair-wrapped-2026.pages.dev](https://fair-wrapped-2026.pages.dev/). If you build one for your own WhatsApp group, keep the export local and put a QA flag on your proxy before you run Lighthouse. Pura vida.
