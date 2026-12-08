# Blog Editorial Guide (`stern9.dev`)

Adapted from Addy Osmani's *"Good writing, with or without an agent"* and tuned to this site's voice: direct, verifiable, first-person engineering notes, with `> **LLM:**` asides clearly labeled.

> **Core rule:** Good writing is **useful, clear, and yours**. An agent can help find weak spots, verify numbers, and tighten structure — it cannot supply what only you measured, broke, or learned.

---

## 1. Useful (Audience, Context, Single Claim)

- **Picture one reader.** Write to a specific engineer (e.g., a senior full-stack dev wiring Stripe 3DS, or a peer deciding whether to trust an agent on a real repo) — not "everyone."
- **Meet them in the gap.** Account for what the reader already knows and what misconception or stale mental model you are correcting.
- **Claim over subject.** Center the piece on one arguable claim stated early, not a loose tour of everything you built.
  - *Exception:* Build logs and architecture post-mortems can use scannable headings and tables, as long as every section serves the main question instead of turning into a feature inventory.
- **The copy-paste fluff test.** Ask of any paragraph: *"Could I paste this into someone else's post on the same topic?"* If yes, cut it or ground it in your own measurement, failure, or decision.

## 2. Clear (Specificity & Anti-Slop)

- **Be specific and verifiable.** Show exact numbers, denominators, commands, dates, and code — never lean on vague authority (*"studies show"*, *"most engineers"*). Name who did what (*"I missed..."*, not passive *"mistakes were made"*).
- **Plain words, single-idea sentences.** Cut inflated adjectives (*"crucial"*, *"pivotal"*, *"transformative"*) and decorative metaphors (*"connective tissue"*, *"load-bearing assumption"*). Let the facts carry the weight.
- **Hunt AI prose patterns** (especially after editing with an agent):
  1. **"It's not X, it's Y"** / *"Not because X. Because Y."* — overuse screams LLM rhythm. Fine once in a blue moon; cut or rephrase when stacked.
  2. **Lists of three** used as rhetorical padding (*"luck, curiosity, or having too many tabs open"*).
  3. **Unconnected sentence pairs** sitting side by side that imply causation without stating it (*"The benchmark is saturated. The model still fails."* -> insert *"although"*, *"because"*, *"so"*, or cut if there's no real link).
  4. **Summary-list endings** (*"What I took away"* / *"The takeaway"*) that restate bullets the reader just finished reading.
- **Keep honest hedging, cut nervous hedging.** Keep *"I think"* or *"take it as field notes"* when uncertainty is genuine; cut throat-clearing disclaimers that just stall the start.

## 3. Yours (Voice & Transparency)

- **Take a stance.** State what you actually think, where you changed your mind, and what broke.
- **Write like you speak.** Read drafts aloud before publishing. Contractions, starting with *"But"* or *"And"*, first person, and natural Costa Rican touches (*"Pura vida"*, *"Diay"*, *"Tuanis"*, *"soda/casado"*) belong here — don't polish them out.
- **Keep `> **LLM:**` asides sharp and sparing.** Use them only when the AI's angle adds genuine contrast to a fact you just proved (1–2 per post max). Never let an `LLM:` aside do the main arguing for you.

## 4. Structure & Rewriting

- **Open with the hook, not intent.** Start with a concrete scene, surprising number, bug, or claim. Cut *"This post is about..."* / *"This post walks through..."* throat-clearing sentences.
- **Each paragraph earns the next.** Check transitions — don't rely solely on `##` headings to carry a list of disconnected notes.
- **End when the thought is complete.** Stop on a concrete point, repo link, or unresolved edge — resist tacking on a generic *"Why I bother..."* essay or a second/third closing section.
- **Rewriting is reorganizing, not smoothing.** Move paragraph 3 to paragraph 1, delete the proudest-but-superfluous section, and keep the rough, real sentence instead of sanding it into corporate prose.

---

## Pre-Publish Adversarial Review Checklist

Before flipping `draft: false` (or when auditing a published post):

1. **Opening:** Does sentence 1 earn sentence 2? Are there any *"This post covers..."* lines to cut?
2. **Focus:** Can you state the post's single claim in one sentence? Does any section drift into a second post?
3. **Copy-paste test:** Which paragraphs could belong to anyone else's blog? Flag and cut or ground them.
4. **AI tic scan:** Count *"not X, it's Y"* inversions, rhetorical triplets, and disconnected short-sentence pairs.
5. **Evidence & placeholders:** Any `[fill in]`, `[confirm]`, unverified numbers, missing denominators, or stale claims (e.g., manual deploy vs. CI)?
6. **Ending:** Does it stop cleanly when the idea lands, or does it stack multiple summary sections?
7. **Read-aloud pass:** Flag awkward clauses or three consecutive sentences with identical rhythm.
