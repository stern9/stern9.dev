import { useState } from "react";

type PayloadMode = "authoring" | "blind";

type GateStat = {
  label: string;
  value: string;
  detail: string;
};

const VERIFIED_GATES: GateStat[] = [
  {
    label: "Blind agreement",
    value: "150 / 150",
    detail: "100% cross-family (gpt-6.2-astra)",
  },
  {
    label: "Length-bias cue",
    value: "19 / 150",
    detail: "12.7% longest (limit <= 35%)",
  },
  {
    label: "Engine & matrix",
    value: "58 tests",
    detail: "Vitest + 15/15 exact mock draws",
  },
  {
    label: "Mobile a11y audit",
    value: "82 states",
    detail: "0 axe-core violations, 0 console errors",
  },
];

const STRIPPED_FIELDS = [
  "taskId",
  "domainId",
  "isCorrect",
  "rationale",
  "trapIfWrong",
];

export default function BlindQaDiagram() {
  const [mode, setMode] = useState<PayloadMode>("blind");
  const isBlind = mode === "blind";

  return (
    <figure
      aria-label="Interactive inspector of the blind multi-model verification pipeline"
      className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950"
    >
      {/* Top header + toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          Blind QA Pipeline · Author ≠ Verifier
        </span>
        <div
          role="group"
          aria-label="Verification payload view"
          className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <button
            type="button"
            aria-pressed={!isBlind}
            onClick={() => setMode("authoring")}
            className={`rounded-md px-2.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-colors dark:focus-visible:ring-accent-light ${
              !isBlind
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Authoring view (with keys)
          </button>
          <button
            type="button"
            aria-pressed={isBlind}
            onClick={() => setMode("blind")}
            className={`rounded-md px-2.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-colors dark:focus-visible:ring-accent-light ${
              isBlind
                ? "bg-zinc-900 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Blind solver payload (key-stripped)
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {isBlind
          ? "Blind solver payload active. Task ID, domain ID, answer key, rationale, and trap hints are stripped and options are shuffled before sending to gpt-6.2-astra."
          : "Authoring view active. Highlighted fields show metadata, answer keys, and rationales that the stripper removes before blind verification."}
      </p>

      {/* 3-stage pipeline summary */}
      <div className="grid gap-2 border-b border-zinc-200 bg-white px-4 py-3 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div
          className={`rounded-lg border px-3 py-2 text-xs motion-safe:transition-colors ${
            !isBlind
              ? "border-amber-500/50 bg-amber-500/10 dark:border-amber-400/40 dark:bg-amber-950/30"
              : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
          }`}
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            1 · Author (Claude family)
          </p>
          <p className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
            Opus 5.5 · Sonnet 5.5 · Fable 5.2
          </p>
          <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
            Writes scenario, key &amp; distractor autopsies
          </p>
        </div>

        <div
          className={`rounded-lg border px-3 py-2 text-xs motion-safe:transition-colors ${
            isBlind
              ? "border-accent bg-accent/10 dark:border-accent-light dark:bg-accent-light/15"
              : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
          }`}
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            2 · Strip &amp; anonymize
          </p>
          <p className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
            Zero hints, shuffled options
          </p>
          <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
            Drops {STRIPPED_FIELDS.length} spoiler fields + re-IDs deck
          </p>
        </div>

        <div
          className={`rounded-lg border px-3 py-2 text-xs motion-safe:transition-colors ${
            isBlind
              ? "border-emerald-600/40 bg-emerald-500/10 dark:border-emerald-400/40 dark:bg-emerald-950/30"
              : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
          }`}
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            3 · Independent solver
          </p>
          <p className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
            gpt-6.2-astra (OpenAI family)
          </p>
          <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
            150 / 150 blind agreement + wording catches
          </p>
        </div>
      </div>

      {/* Illustrative JSON payload view */}
      <div className="space-y-3 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
            {isBlind
              ? "blind-deck.json · illustrative format (public docs example)"
              : "authored-item.ts · illustrative format (public docs example)"}
          </span>
          <span
            className={`rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${
              isBlind
                ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300"
                : "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:border-amber-400/30 dark:text-amber-300"
            }`}
          >
            {isBlind
              ? "5 spoiler fields stripped"
              : "Highlighted lines leak answer / task"}
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
          {!isBlind ? (
            <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 sm:text-xs">
              <code>
                {"{\n"}
                <span className="block rounded bg-amber-500/15 px-1.5 text-amber-950 dark:bg-amber-400/15 dark:text-amber-200">
                  {'  "id": "q-demo-skill-tools",        // reveals topic\n'}
                  {'  "taskId": "3.2",                   // reveals blueprint task\n'}
                  {'  "domainId": "claude-code-config",  // narrows domain\n'}
                </span>
                {'  "selectCount": 1,\n'}
                {
                  '  "stem": "A read-only audit skill runs in live Claude Code. How do you remove Bash and Write from the tool pool?",\n'
                }
                {'  "options": [\n'}
                {"    {\n"}
                {'      "id": "A",\n'}
                {'      "text": "List Read and Grep under allowed-tools only",\n'}
                <span className="block rounded bg-amber-500/15 px-1.5 text-amber-950 dark:bg-amber-400/15 dark:text-amber-200">
                  {'      "isCorrect": false,\n'}
                  {'      "trapIfWrong": "Drift Confusion",\n'}
                  {
                    '      "rationale": "Pre-approves listed tools; does not block others."\n'
                  }
                </span>
                {"    },\n"}
                {"    {\n"}
                {'      "id": "B",\n'}
                {
                  '      "text": "Add Bash and Write to disallowed-tools in SKILL.md",\n'
                }
                <span className="block rounded bg-amber-500/15 px-1.5 text-amber-950 dark:bg-amber-400/15 dark:text-amber-200">
                  {'      "isCorrect": true,\n'}
                  {
                    '      "rationale": "Explicitly removes Bash and Write from the pool."\n'
                  }
                </span>
                {"    }\n"}
                {"  ]\n"}
                {"}"}
              </code>
            </pre>
          ) : (
            <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 sm:text-xs">
              <code>
                {"{\n"}
                <span className="block rounded bg-emerald-500/10 px-1.5 text-emerald-900 dark:bg-emerald-400/10 dark:text-emerald-200">
                  {'  "id": "item-17",                   // anonymized ID\n'}
                </span>
                {'  "selectCount": 1,\n'}
                {
                  '  "stem": "A read-only audit skill runs in live Claude Code. How do you remove Bash and Write from the tool pool?",\n'
                }
                {'  "options": [\n'}
                {"    {\n"}
                {'      "id": "A",\n'}
                {
                  '      "text": "Add Bash and Write to disallowed-tools in SKILL.md"\n'
                }
                {"    },\n"}
                {"    {\n"}
                {'      "id": "B",\n'}
                {'      "text": "List Read and Grep under allowed-tools only"\n'}
                {"    }\n"}
                {"  ]\n"}
                {"}"}
              </code>
            </pre>
          )}
        </div>

        {/* Verified automated gates */}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          {VERIFIED_GATES.map((gate) => (
            <div
              key={gate.label}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {gate.label}
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {gate.value}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                {gate.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="border-t border-zinc-200 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        {isBlind
          ? "The blind solver only receives an anonymized ID, selectCount, stem, and shuffled options. Any mismatch against the author's key triggers a wording or logic audit."
          : "In authoring view, task IDs, answer keys, and distractor rationales all sit in the file. Switch to Blind solver payload to see what gpt-6.2-astra actually saw."}
      </figcaption>
    </figure>
  );
}
