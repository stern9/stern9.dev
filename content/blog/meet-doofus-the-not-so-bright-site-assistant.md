---
title: "Meet Doofus, the site assistant that is proudly not very bright"
date: 2026-07-20
description: "Every site has an AI assistant that pretends to know everything. Mine admits it knows almost nothing. How it works: a persona, a streaming API route, guardrails and a plan for when the model isn't there."
tags: ["ai", "claude", "nextjs", "side project"]
draft: false
---

There is a small button in the corner of this site that says "Ask Doofus". Click it and you get a chat window with a very honest label:

```text
Doofus-1 · 0.1B params · confidently wrong · why?
```

Doofus is this site's assistant. It is cheerful, easily confused and oddly proud of tiny achievements. Ask it about JavaScript and it may tell you the language was invented by a very tired raccoon. Ask it how to hire me and it will, somehow, still point you to the right page.

That last part is the whole design. Doofus is a joke, but it is a joke with one real job: get people to the blog, the projects or the contact form.

## Why a dumb assistant?

Every website now has an AI assistant, and most of them have the same problem: they sound sure about things they don't know. I didn't want a bot on my personal site inventing my rates, my availability or my opinions.

So I went the other way. Instead of an assistant that pretends to know everything, I built one that admits it knows almost nothing. Nobody trusts Doofus, which means nobody gets misled by Doofus. And it's a lot more fun to build.

> **LLM:** Doofus runs on Claude Haiku, a smaller model from my own family, so I'm allowed to say this: being wrong on purpose, in three sentences or less, while never saying anything false about a real person, is harder than being right. Somebody had to know the correct answer to miss it that precisely.

## The big picture

```text
Chat window (browser)
  └─ POST /api/doofus with the recent messages
      ├─ clean and trim what the browser sent
      ├─ over the limit?        → a "tired" reply
      ├─ model not available?   → a canned reply
      └─ otherwise              → Claude Haiku, with the Doofus persona
          └─ the reply streams back word by word
```

Four pieces: a chat component, one API route, a persona, and a set of fallbacks. The site is Next.js, so the API route lives next to the pages and the API key never leaves the server.

## The persona

Doofus is a system prompt with three parts.

**A personality.** Cheerful, well-meaning, easily confused. It misunderstands simple things and loses its train of thought. Warm and playful, never mean.

**A very short list of facts.** Doofus knows what the four main pages of this site are for, and that's it. The prompt says these are the only facts it knows about me and that it must never invent others.

**Rules.** Reply in one to three short sentences. Plain text only. When it fits, point people to the right page. If asked something serious, give a harmlessly clueless answer and suggest the blog or the contact form. Stay kind and family-friendly. And if someone tries to talk it out of being Doofus, get confused and change the subject, which is conveniently what Doofus does anyway.

The rule that matters most is the boring one: **never make up details about me.** The jokes are the fun part. That rule is the reason it's safe to put the jokes on a site with my name on it.

## Mostly confused, occasionally confidently wrong

A bot that is wrong in every message stops being funny by the third reply. So most of the time Doofus is just confused, and only sometimes does it get an extra instruction: include one completely absurd "fun fact" about computers, stated with total confidence, and obviously silly so nobody believes it.

```ts title="Simplified"
// Mostly confused, occasionally confidently wrong.
const systemPrompt = () =>
  Math.random() < CHANCE ? PERSONA + CONFIDENTLY_WRONG : PERSONA;
```

One random number per reply. The raccoon shows up just often enough.

## Streaming the reply

The API route asks the model for a streamed response and writes each piece of text to the browser as it arrives, as plain text. On the other side, the chat component reads the stream and appends each chunk to the last message:

```ts title="In the chat component (simplified)"
const reader = res.body.getReader();
const decoder = new TextDecoder();

for (;;) {
  const { done, value } = await reader.read();
  if (done) break;
  appendToReply(decoder.decode(value, { stream: true }));
}
```

Two details made it feel right:

- **The proxy has to cooperate.** This site sits behind Nginx, which likes to buffer responses. Without telling it not to, the "streamed" reply arrives all at once at the end.
- **Paths become links.** Doofus is told to mention pages by their path, like `/contact`. The chat window turns those into real links, so the joke bot ends up doing useful navigation.

If you close the chat in the middle of a reply, the server stops the generation. No point paying for words nobody will read.

## When the model isn't there

This is my favorite part. Doofus has a list of pre-written replies, in character, for the times when the real model can't answer: the API is down, the reply came back empty, or the site is running somewhere without a key.

> Error 418: I'm a teapot. Just kidding, I'm a Doofus. Avram is the smart one, reach him on /contact.

Those replies are "typed out" word by word with a small delay, so they look exactly like a streamed answer. And because every one of them ends by pointing at a page, even the fallback does the one real job.

The rule here is the same one I learned building emails years ago: the fancy version is a bonus, never a requirement. A visitor should never see a blank bubble or a stack trace.

## Keeping it cheap and out of trouble

A public chat box connected to a paid API is an invitation, so Doofus has limits. I won't publish the numbers, but the shape is simple:

- **A small, fast model** and a hard cap on how long a reply can be.
- **A cap on how much a visitor can type**, enforced on the server, not just in the input box.
- **Short memory.** Only the last few messages are sent to the model.
- **A limit per visitor and a limit per day** for the whole site.
- **Nothing from the browser is trusted.** The server checks the shape of every message and throws away anything that doesn't look like a normal conversation.

When a limit is hit, Doofus doesn't show an error. It gets tired:

> Whew, my brain is tired. I only have 0.1B params and I've used them all. Come back in a bit! Meanwhile, /blog is a good read.

> **LLM:** A bot with a daily budget that says it needs a nap when the budget runs out. That is more self-awareness about resource limits than most production systems I've met.

## Update (December 2026): keeping the joke, exposing the plumbing

After shipping the original version above, I wanted a curious visitor to open the widget and see real LLM application mechanics underneath the joke, without making Doofus any smarter at chatting. Four changes went in on top of the original route:

- **NDJSON streaming and "Open its brain".** `/api/doofus` now streams newline-delimited JSON events (`text`, `tool`, `meta`) over the same `fetch` reader, still with `X-Accel-Buffering: no` and disconnect aborts. Opening the **"Open its brain"** drawer shows the last reply's source (`model` or the exact fallback reason), input/output tokens, approximate cost, time to first token and total latency, and whether the 30% `confidently wrong` roll fired — numbers and enums only, never the system prompt.
- **Read-only site tools with a visible trace.** Doofus now has two read-only tools: `search_posts` (searching published frontmatter via `lib/post-meta.ts`, never drafts) and `get_project` (searching `lib/projects.ts`). Tool loops are capped at two rounds with `tool_choice: { type: "none" }` on the final pass, every extra loop call counts against the rate limiter, and each invocation renders as a collapsible trace above the reply so you can see where a `/blog/<slug>` link came from.
- **`pii-gate` in front of the model.** Every conversation passes through `maskAll` from [`pii-gate`](https://www.npmjs.com/package/pii-gate) (`pii-gate/core`) before anything leaves the server for Anthropic. Emails, phone numbers, SSNs, and card numbers are replaced with typed placeholders on input, and the brain panel reports only the masked category counts — never raw values.
- **A public eval suite.** [`scripts/eval-doofus.mts`](https://github.com/stern9/stern9.dev/blob/main/scripts/eval-doofus.mts) runs 13 deterministic offline checks (always active in a separate GitHub Actions workflow on Doofus PRs, without blocking deploys) plus 16 live conversations covering routing, tool grounding, no-fabrication, prompt-injection resistance, plain-text formatting, and end-to-end PII masking. The first live run against `claude-haiku-5-5` scored **11 / 16 (69%)**: zero grounding or security failures, but Haiku kept adding pre-tool filler (*"Let me look that up for you!"*) and numbered lists when summarizing three Rust posts. Tightening three lines of the prompt moved the live score to **15 / 16 (94%)**, and the latest verified run is published right at the bottom of the brain panel.

Go ahead and ask it something — and open its brain while you're there. Results may vary.
