import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  TbBrain,
  TbChevronDown,
  TbMoodCrazyHappy,
  TbSend2,
  TbTool,
  TbX,
} from "react-icons/tb";
import { HISTORY_LIMITS, recentHistory } from "../lib/doofusHistory";
import rawEvalResults from "../lib/doofusEvalResults.json";
import type {
  DoofusEvent,
  DoofusMeta,
  DoofusMetaSource,
  DoofusToolTrace,
} from "../lib/doofusStream";

type DoofusLiveEvalRun = {
  date: string;
  model: string;
  passed: number;
  total: number;
  passRate: number;
};

type DoofusEvalResults = {
  suiteCases: number;
  offlineChecks: number;
  threshold: number;
  lastLiveRun: DoofusLiveEvalRun | null;
};

const EVAL_RESULTS: DoofusEvalResults = rawEvalResults;
const EVAL_SUITE_URL =
  "https://github.com/stern9/stern9.dev/blob/main/scripts/eval-doofus.mts";

const formatEvalSummary = (results: DoofusEvalResults) => {
  if (results.lastLiveRun) {
    const { passed, total, passRate, date } = results.lastLiveRun;
    const pct = Math.round(passRate * 100);
    return `Eval suite: ${passed}/${total} (${pct}%) · ${date}`;
  }
  return `Eval suite: ${results.suiteCases} cases · ${results.offlineChecks} offline checks`;
};

const GREETING =
  "Hi! I'm Doofus. I know almost everything about this website. Well, some things. Ask me anything!";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  traces?: DoofusToolTrace[];
};

const SOURCE_LABELS: Record<DoofusMetaSource, string> = {
  model: "model",
  no_key: "fallback (no key)",
  rate_limited: "fallback (rate limited)",
  api_error: "fallback (api error)",
  empty_fallback: "fallback (empty reply)",
};

const formatCost = (usd: number) => `≈ $${usd.toFixed(usd >= 0.01 ? 4 : 5)}`;

const formatMs = (ms: number) => `${Math.max(0, Math.round(ms))}ms`;

const formatPiiMasked = (
  count: number,
  categories: Record<string, number> = {},
) => {
  if (!count) return "0";
  const breakdown = Object.entries(categories)
    .map(([category, n]) => `${category} ×${n}`)
    .join(", ");
  return breakdown ? `${count} (${breakdown})` : String(count);
};

const formatTraceInput = (input: Record<string, unknown>) => {
  try {
    const raw = JSON.stringify(input);
    return raw.length > 80 ? raw.slice(0, 79) + "…" : raw;
  } catch {
    return "{}";
  }
};

// Turn site paths Doofus mentions (/blog, /blog/<slug>, /resume, /contact, ...) into links.
const PATHS = /(\/(?:blog(?:\/[a-z0-9-]+)?|portfolio|about|contact|resume)\b)/g;
const linkify = (text: string) =>
  text.split(PATHS).map((part, i) => {
    if (i % 2 === 0) return part;
    const className =
      "font-medium text-accent underline underline-offset-2 dark:text-accent-light";
    // /resume is served via rewrite to static public/resume.html, so use <a>.
    return part === "/resume" ? (
      <a key={i} href={part} className={className}>
        {part}
      </a>
    ) : (
      <Link key={i} href={part} className={className}>
        {part}
      </Link>
    );
  });

const Doofus = () => {
  const [open, setOpen] = useState(false);
  const [brainOpen, setBrainOpen] = useState(false);
  const [lastMeta, setLastMeta] = useState<DoofusMeta | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || busy) return;

    // The greeting is UI-only; the API conversation starts with the visitor.
    const history: ChatMessage[] = [
      ...messages,
      { role: "user", content: question },
    ];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    const appendToReply = (text: string) =>
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        next[next.length - 1] = { ...last, content: last.content + text };
        return next;
      });

    const appendTrace = (trace: DoofusToolTrace) =>
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        next[next.length - 1] = {
          ...last,
          traces: [...(last.traces ?? []), trace],
        };
        return next;
      });

    const handleLine = (raw: string) => {
      const line = raw.trim();
      if (!line) return;
      let event: DoofusEvent;
      try {
        event = JSON.parse(line) as DoofusEvent;
      } catch {
        return;
      }
      if (event.type === "text" && typeof event.text === "string") {
        appendToReply(event.text);
      } else if (event.type === "tool") {
        const { type: _type, ...trace } = event;
        appendTrace(trace);
      } else if (event.type === "meta") {
        const { type: _type, ...meta } = event;
        setLastMeta(meta);
      }
    };

    try {
      const res = await fetch("/api/doofus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: recentHistory(history.slice(1)) }),
      });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const flushLines = (flushRemainder: boolean) => {
        let newlineIndex = buffer.indexOf("\n");
        while (newlineIndex !== -1) {
          handleLine(buffer.slice(0, newlineIndex));
          buffer = buffer.slice(newlineIndex + 1);
          newlineIndex = buffer.indexOf("\n");
        }
        if (flushRemainder && buffer.trim()) {
          handleLine(buffer);
          buffer = "";
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          flushLines(true);
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        flushLines(false);
      }
    } catch {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        next[next.length - 1] = {
          ...last,
          content: last.content
            ? `${last.content} ...wait, what was I saying?`
            : "Uh oh. I tripped over a cable. Try again?",
        };
        return next;
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="Chat with Doofus"
          className="flex h-112 max-h-[calc(100vh-7rem)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-900/10 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-black/40"
        >
          <header className="border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start justify-between px-4 py-3">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <TbMoodCrazyHappy className="h-4 w-4 text-accent dark:text-accent-light" />
                  Doofus
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  Doofus-1 · 0.1B params · confidently wrong ·{" "}
                  <Link
                    href="/blog/meet-doofus-the-not-so-bright-site-assistant"
                    onClick={() => setOpen(false)}
                    className="underline underline-offset-2 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    why?
                  </Link>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              >
                <TbX className="h-4 w-4" />
              </button>
            </div>

            <div className="border-t border-zinc-100 bg-zinc-50/80 dark:border-zinc-900 dark:bg-zinc-900/40">
              <button
                type="button"
                onClick={() => setBrainOpen((v) => !v)}
                aria-expanded={brainOpen}
                aria-controls="doofus-brain-panel"
                className="flex w-full items-center justify-between px-4 py-1.5 font-mono text-[11px] text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <span className="flex items-center gap-1.5">
                  <TbBrain className="h-3.5 w-3.5 text-accent dark:text-accent-light" />
                  Open its brain
                </span>
                <TbChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    brainOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {brainOpen && (
                <div
                  id="doofus-brain-panel"
                  className="border-t border-zinc-200/80 px-4 py-2.5 font-mono text-[11px] leading-snug text-zinc-600 dark:border-zinc-800/80 dark:text-zinc-300"
                >
                  {!lastMeta ? (
                    <p className="text-zinc-500 dark:text-zinc-400">
                      Ask Doofus something to inspect its last reply.
                    </p>
                  ) : (
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Source
                        </dt>
                        <dd
                          className={
                            lastMeta.source === "model"
                              ? "text-accent dark:text-accent-light"
                              : "text-amber-700 dark:text-amber-400"
                          }
                        >
                          {SOURCE_LABELS[lastMeta.source] ?? lastMeta.source}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Model
                        </dt>
                        <dd className="truncate" title={lastMeta.model}>
                          {lastMeta.model}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Tokens (in / out)
                        </dt>
                        <dd>
                          {lastMeta.inputTokens !== null &&
                          lastMeta.outputTokens !== null
                            ? `${lastMeta.inputTokens} / ${lastMeta.outputTokens}`
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Est. cost
                        </dt>
                        <dd>
                          {lastMeta.estimatedCostUsd !== null
                            ? formatCost(lastMeta.estimatedCostUsd)
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Latency
                        </dt>
                        <dd>
                          {lastMeta.ttftMs !== null
                            ? `TTFT ${formatMs(lastMeta.ttftMs)} · ${formatMs(lastMeta.latencyMs)}`
                            : `TTFT — · ${formatMs(lastMeta.latencyMs)}`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Confidently wrong
                        </dt>
                        <dd
                          className={
                            lastMeta.confidentlyWrong
                              ? "text-accent dark:text-accent-light"
                              : ""
                          }
                        >
                          {lastMeta.confidentlyWrong ? "yes" : "no"}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          PII masked (pii-gate)
                        </dt>
                        <dd
                          className={
                            lastMeta.piiMasked > 0
                              ? "text-amber-700 dark:text-amber-400"
                              : ""
                          }
                        >
                          {formatPiiMasked(
                            lastMeta.piiMasked,
                            lastMeta.piiCategories,
                          )}
                        </dd>
                      </div>
                    </dl>
                  )}
                  <p className="mt-2 border-t border-zinc-200/80 pt-1.5 text-[10px] text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                    <a
                      href={EVAL_SUITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-zinc-300 underline-offset-2 transition-colors hover:text-zinc-900 dark:decoration-zinc-700 dark:hover:text-zinc-100"
                    >
                      {formatEvalSummary(EVAL_RESULTS)}
                    </a>
                  </p>
                </div>
              )}
            </div>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "flex flex-col items-end"
                    : "flex flex-col items-start gap-1.5"
                }
              >
                {m.role === "assistant" && m.traces && m.traces.length > 0 && (
                  <details className="max-w-[85%] rounded-lg border border-zinc-200/80 bg-zinc-50/90 px-2.5 py-1.5 font-mono text-[11px] leading-snug text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 select-none text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 [&::-webkit-details-marker]:hidden">
                      <TbTool className="h-3 w-3 shrink-0 text-accent dark:text-accent-light" />
                      <span>
                        {m.traces.length === 1
                          ? `Used ${m.traces[0].name}`
                          : `Used ${m.traces.length} tools`}
                      </span>
                    </summary>
                    <ul className="mt-1.5 space-y-1.5 border-t border-zinc-200/80 pt-1.5 dark:border-zinc-800">
                      {m.traces.map((trace, j) => (
                        <li key={j} className="space-y-0.5">
                          <div className="break-all">
                            <span className="font-semibold text-accent dark:text-accent-light">
                              {trace.name}
                            </span>
                            <span className="text-zinc-500 dark:text-zinc-400">
                              ({formatTraceInput(trace.input)})
                            </span>
                          </div>
                          <p className="text-zinc-600 dark:text-zinc-300">
                            {trace.summary}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 ${
                    m.role === "user"
                      ? "rounded-br-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "rounded-bl-md bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {m.content ? (
                    m.role === "assistant" ? (
                      linkify(m.content)
                    ) : (
                      m.content
                    )
                  ) : (
                    <span
                      className="inline-flex gap-1"
                      aria-label="Doofus is thinking"
                    >
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={send}
            className="flex items-center gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
          >
            <label htmlFor="doofus-input" className="sr-only">
              Ask Doofus
            </label>
            <input
              ref={inputRef}
              id="doofus-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={HISTORY_LIMITS.maxInputChars}
              autoComplete="off"
              placeholder="Ask me anything (results may vary)"
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-secondary/30 dark:border-zinc-700 dark:bg-zinc-900 dark:placeholder:text-zinc-500"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="rounded-lg bg-zinc-900 p-2 text-white transition-colors hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              <TbSend2 className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Bye Doofus, close chat" : "Ask Doofus, open chat"}
        className="group flex items-center gap-2 rounded-full border border-zinc-200 bg-white py-2 pl-2.5 pr-3.5 text-sm font-medium shadow-lg shadow-zinc-900/10 transition-all hover:-translate-y-0.5 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/40"
      >
        <TbMoodCrazyHappy className="h-5 w-5 text-accent transition-transform group-hover:rotate-12 dark:text-accent-light" />
        {open ? "Bye Doofus" : "Ask Doofus"}
      </button>
    </div>
  );
};

export default Doofus;
