---
title: "Building a study PWA to pass Claude Certified Architect"
date: 2026-12-14
description: "Instead of rereading a 42-page PDF, I built an offline FSRS-5 study PWA using the exam's own multi-agent verification rules, and passed on Dec 14."
tags: ["ai", "claude", "agents", "case study"]
draft: false
---

To prepare for Anthropic's **Claude Certified Architect – Foundations (`CCAR-F`)** exam, I stopped rereading the 42-page official Exam Guide PDF and built [claude-architect-guide](https://claude-architect-guide.pages.dev): an offline, phone-first study PWA built with the same multi-agent separation and blind verification loops the exam tests. On December 14, 2026, I took the exam and passed ([verified Credly badge](https://www.credly.com/badges/151e0694-caec-49ac-a512-150e305427c5)).

Everything in the app and in this post comes strictly from public sources: Exam Guide v1.1 (Nov 2026), public Anthropic and MCP documentation, and the open-source repository. Zero exam items are recalled or reconstructed here. Building the tool surfaced five places where live Claude docs had already drifted past the exam guide, plus wording leaks and four P0 mobile bugs that only cross-family blind review and headless Chrome caught.

| | |
| --- | ---: |
| Blueprint coverage | **30 tasks · 240 / 240** official v1.1 bullets |
| Scenario bank | **150 items** (120 practice + 30 sealed Cold Checkpoint) |
| Exact 4-of-6 mock draws | **15 / 15** feasible at `16 / 11 / 12 / 12 / 9` quotas |
| Exam-vs-live Drift cards | **8 cards** (5 core doc splits + 3 subtle catches) |
| Cross-family blind agreement | **150 / 150 (100%)** (`gpt-6.2-astra`, key-stripped) |
| Longest-option length cue | **19 / 150 (12.7%)** (build gate limit `<= 35%`) |
| Automated checks | **58 Vitest tests** · **82 mobile states / 0 `axe-core` violations** |

## Static PWA first, and what I threw out

Before writing application code, I ran the same read-only research brief across 11 models from four families: eight cloud models in parallel (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-fable-5-2`, `gpt-6.2-sol`, `gpt-6.2-astra`, `gemini-4-neon`, `gemini-4-carbon`, `gemini-4-hydrogen`) plus three local Ollama models sequentially (`qwen3.6:35b`, `gemma4:26b`, `inkling-2-mini:latest`) so they would not fight over VRAM.

All 11 converged on two choices: ship an installable, offline-first static PWA with zero backend, and skip vocabulary flashcards in favor of scenario-based architectural decisions with per-distractor production explanations. Six of the 11 independently proposed "Flip the Constraint" minimal pairs, where changing one requirement in a scenario flips the winning architecture.

Running that panel also paid for itself in the first hour by catching errors before they hardened into specs. Local `qwen3.6:35b` had to reason offline after hitting `HTTP 402` on Ollama's hosted web API, and it hallucinated a `CLAUDE.md` override hierarchy (`local -> project -> user`). Checking `code.claude.com/docs/en/memory` refuted that immediately: discovered `CLAUDE.md` files concatenate from the repo root down rather than overriding each other. Separately, five cloud models flagged two unsupported numbers in my first draft of `PEDAGOGY.md`: a `"~80% compliance"` figure that actually belonged to a support-resolution scenario target, and an invented `"800/1000 predicted scaled score"` even though Anthropic does not publish its raw-to-scaled equating formula.

For the stack, I applied the exam's own proportionality rule and kept only what a phone study tool actually needs: `Vite + React 19 + TypeScript + Tailwind CSS v4 + vite-plugin-pwa + idb + ts-fsrs + zod + Vitest`. Progress lives in IndexedDB with FSRS-5 spaced repetition and 1-tap versioned JSON export/import. Three heavier options were cut on purpose:

- **Next.js:** SSR and API routes add moving parts that fight offline Service Worker precaching when the entire app is static JSON and client-side state.
- **Redis:** A remote store requires auth and a server, which breaks airplane-mode study on a phone.
- **Custom Rust/WASM:** A second build toolchain makes no sense when `ts-fsrs` already computes the next review interval in under `0.1 ms` in TypeScript.

## The Drift Radar: Exam Guide v1.1 vs. live docs

Before authoring lessons, `claude-opus-5-5` diffed the public Exam Guide v1.0 (July 2026) against v1.1 (November 2026) line by line and checked the live Partner Academy and Pearson VUE pages. Zero tested content changed between v1.0 and v1.1, and the December 7 exam updates targeted other tracks while `CCAR-F` stayed on v1.1.

The surprise came from cross-checking the v1.1 guide against live `code.claude.com` and `platform.claude.com` documentation on November 29, 2026. Five concrete behaviors had already moved past the guide: the subagent spawning tool name (`Task` vs. `Agent`), what `allowed-tools` in `SKILL.md` actually does, `.claude/commands/` merging into `.claude/skills/`, forced `tool_choice` returning `HTTP 400` on newer Claude 5.x models and manual extended thinking, and native `output_config.format` structured outputs. Three smaller wording catches (`MCP` deferred tool search, built-in `Grep`/`Glob` defaults, and headless `--bare`) brought the app's final Drift Radar to eight cards.

If you build with Claude Code every day, answering from live product behavior can cost you exam points. Conversely, copying exam-era syntax straight into a production service can throw an `HTTP 400` or leave `Bash` and `Write` wide open when you thought `allowed-tools` blocked them. Toggle through the five core drifts below to compare both sides.

:::drift-radar-demo:::

## Author != Verifier: blind cross-family QA

`CCAR-F` Task 4.6 tests independent review with a fresh context because an author that checks its own work tends to rationalize its own assumptions. I enforced that rule structurally across model families. After `gemini-4-neon` locked the shared Zod contract in `src/types/content.ts`, every track owned disjoint directories so parallel agents never collided on a file:

- **Content authoring (Claude family):** `claude-opus-5-5` audited all 240 official v1.1 bullets and wrote Domains 1–2; `claude-sonnet-5-5` wrote Domains 3–5, the Drift Radar cards, and four laptop labs; `claude-fable-5-2` wrote the isolated 30-item Cold Checkpoint.
- **Engine, storage, and QA gates (`gpt-6.2-sol`):** Built the FSRS-5 scheduler, exact 15-draw mock builder, atomic IndexedDB storage, 58 Vitest tests, and build-time `scripts/check-content.ts`.
- **Mobile UI (`gemini-4-carbon`):** Built the mobile-first layout and timed `ExamSession.tsx`.

No model graded its own questions. Before verification, a build script stripped `taskId`, `domainId`, `isCorrect`, `rationale`, and `trapIfWrong`, replaced question IDs with neutral labels (`item-01`..`item-N`), and shuffled option order. That stripped deck went to `gpt-6.2-astra` from a different model family to solve blind. Across three authoring waves (24, 42, and 84 items), Astra reached **150 / 150 (100%)** cumulative blind agreement, while still catching wording ambiguities and 11 sealed-checkpoint items that were too structurally close to practice items. Those 11 were rewritten and re-verified blind (`11 / 11`).

At the same time, `scripts/check-content.ts` blocked builds on test-construction leaks: balanced single-select answer keys (`A:31 B:30 C:29 D:32`), artifact dimensions capped at `42` columns by `14` lines for 375px phones, official-domain citation allowlists, and a length-bias check enforcing that the correct option is strictly longest in at most `35%` of items (the published bank landed at **19 / 150 = 12.7%**). Inspect the exact difference between what an author writes and what the blind solver receives:

:::blind-qa-diagram:::

> **LLM:** Stripping `taskId` and re-numbering IDs looks fussy until you watch how easily a model uses them as crutches. Hand me `"id": "q-3-2-skill-allowed-tools"` and I already know which blueprint bullet you had open before I finish reading the prompt. Taking those fields away forces the stem and options to carry the whole argument on their own.

Separating authoring from runtime inspection also paid off on the frontend. Instead of trusting a green TypeScript compile, `claude-fable-5-2` loaded the production `dist/` bundle in headless Chrome at mobile viewports (`375x667`, and later `390x844` and `320x568`) and simulated offline reloads and FSRS chains. Four P0 bugs fell out before the PWA ever touched my phone:

1. **`overflow-x: hidden` killed `position: sticky`** on session and brief headers, so long scenarios scrolled the top bar offscreen. Switching the container to `overflow-x: clip` fixed it.
2. **A stale `fsrsByTask` React render closure** overwrote same-task Flip-pair scheduling whenever a learner advanced without tapping a difficulty rating. Tracking the latest map in a synchronously updated `latestFsrsRef` closed the race.
3. **The `"Offline-Ready"` status chip checked only `navigator.onLine`**, which falsely showed green on plain HTTP LAN dev servers where browsers will not register a Service Worker. Wiring the indicator directly to active Service Worker registration fixed the lie.
4. **Attempts saved on FSRS rating instead of Submit**, meaning locking your phone while reading a debrief silently dropped your answer. Splitting persistence so `AttemptRecord` writes immediately on Submit and `TaskFsrsState` writes on rating removed the data-loss window.

By v2, headless Chrome verified **82 mobile screen states** across `390x844` and `320x568` with **0 `axe-core` WCAG violations** and **0 console errors**.

## Exact 15-draw mocks, honest readiness, and the Day-1 phone test

The official `CCAR-F` sitting draws 4 of 6 canonical enterprise scenarios for 60 items in 120 minutes, weighted `27 / 18 / 20 / 20 / 15%` across five domains (passing scaled score: `720 / 1000`). Early on, naive random sampling broke those domain weights whenever certain scenario combinations came up.

To fix that, `gpt-6.2-sol` locked an 84-slot v2 manifest on top of the initial 66 items, bringing the bank to **120 practice + 30 sealed Cold Checkpoint** items (`40 / 27 / 30 / 30 / 23` across domains, `25` per scenario). At build time, `scripts/check-content.ts` runs `solveMockDraw` over all 15 possible four-scenario draws (`6 choose 4`) and fails the build unless **15 / 15** draws assemble an exact `16 / 11 / 12 / 12 / 9` 60-item exam across four contiguous 15-question blocks with zero repeated Flip-the-Constraint twists and zero leaked sealed items.

Readiness got the same skepticism. Because Anthropic does not publish raw-to-scaled equating, the app refuses to invent a predicted `720 / 1000` number. Instead it gates on two explicit paths:

- **`Ready (cold)`:** All 30 tasks practiced, `>= 51 / 60` on a timed simulation, and `>= 40 / 50` on recent first exposures where tapping `"I guessed"` counts as a miss.
- **`Ready (retained)`:** Two `>= 51 / 60` timed simulations completed at least three days apart, proving the decision rules survived spaced decay rather than short-term cramming.

Even with all of those gates green, opening the deployed PWA on my phone on Day 1 exposed a problem none of the unit tests caught: the `Today` screen felt exhausting. It stacked empty `0/0` readiness counters, contradictory instructions, passive lessons disconnected from questions, and an unguarded 1-tap Cold Checkpoint button right where a thumb could accidentally unseal it on day one.

So I ran one more redesign pass focused strictly on a first-time phone session. The static dashboard gave way to a single dynamic "Your Next Step" hero: read a short lesson, take a 2-question lesson check (excluded from `last50FirstExposures` so warm-ups cannot game cold readiness), see tomorrow's FSRS appointment, and stop on `Done for today`. The 30-topic mastery grid folded into a compact five-row strip inside the Readiness row, Quick Drills moved above Full Exams in Practice, and the Cold Checkpoint moved behind a shared native `<dialog>` confirmation guard. Headless Chrome re-checked the updated UI across **255 / 255** mobile assertions and **42 states** with zero horizontal overflow and zero `axe-core` violations.

The study PWA is live at [claude-architect-guide.pages.dev](https://claude-architect-guide.pages.dev), the full source and content checks live in [stern9/claude-architect-guide](https://github.com/stern9/claude-architect-guide) (with the complete multi-model chronicle in [`docs/BUILD_STORY.md`](https://github.com/stern9/claude-architect-guide/blob/main/docs/BUILD_STORY.md)), and the certification badge is verifiable on [Credly](https://www.credly.com/badges/151e0694-caec-49ac-a512-150e305427c5). If you are studying for `CCAR-F`, keep the Drift Radar open next to the official guide so live product habits do not trip you up on exam day. Pura vida.
