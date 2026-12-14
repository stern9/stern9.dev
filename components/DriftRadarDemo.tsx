import { useState } from "react";

type ViewMode = "exam" | "live";

type DriftEntry = {
  id: string;
  shortLabel: string;
  tasks: string;
  topic: string;
  exam: {
    rule: string;
    impact: string;
    codeLabel: string;
    code: string;
  };
  live: {
    rule: string;
    impact: string;
    codeLabel: string;
    code: string;
  };
  sourceLabel: string;
  sourceUrl: string;
};

const DRIFT_ENTRIES: DriftEntry[] = [
  {
    id: "DRIFT-01",
    shortLabel: "Task vs Agent",
    tasks: "Task 1.3",
    topic: "Subagent spawning tool name",
    exam: {
      rule: 'Coordinator allowedTools must include "Task" to invoke subagents.',
      impact:
        'Answering "Agent" on an exam question about subagent delegation misses the Guide v1.1 rubric, which tests "Task".',
      codeLabel: "Exam Guide v1.1 · coordinator config",
      code: `const coordinator = query({
  options: {
    allowedTools: ["Read", "Task"], // required to spawn subagents
    agents: { researcher: { description: "Read-only research" } },
  },
});`,
    },
    live: {
      rule: 'Renamed to "Agent" in live docs ("Task" remains a legacy alias, and allowedTools acts as an auto-approve list).',
      impact:
        'Filtering tool_use blocks only for block.name === "Task" misses live subagent calls, which emit "Agent".',
      codeLabel: "Live Agent SDK · tool_use & config",
      code: `const coordinator = query({
  options: {
    allowedTools: ["Read", "Agent"], // pre-approves; tool_use emits "Agent"
    agents: { researcher: { description: "Read-only research" } },
  },
});`,
    },
    sourceLabel: "code.claude.com/docs/en/agent-sdk/subagents",
    sourceUrl: "https://code.claude.com/docs/en/agent-sdk/subagents",
  },
  {
    id: "DRIFT-02",
    shortLabel: "allowed-tools",
    tasks: "Task 3.2",
    topic: "SKILL.md allowed-tools semantics",
    exam: {
      rule: "Framed as restricting tool access during skill execution (for example, read-only tools to prevent destructive actions).",
      impact:
        "Guide v1.1 treats allowed-tools in skill frontmatter as a restriction boundary. Pick that interpretation on the exam.",
      codeLabel: "Exam Guide v1.1 · .claude/skills/audit/SKILL.md",
      code: `---
name: audit
allowed-tools: Read, Grep   # framed as restricting available tools
---`,
    },
    live: {
      rule: "Pre-approves listed tools for the turn without prompting; it does not block other tools. Use disallowed-tools to remove tools.",
      impact:
        "Relying on allowed-tools alone in production will not stop Bash or Write from running; add disallowed-tools or deny rules.",
      codeLabel: "Live Claude Code · .claude/skills/audit/SKILL.md",
      code: `---
name: audit
allowed-tools: Read, Grep      # pre-approves without prompting
disallowed-tools: Bash, Write  # removes tools from the pool
---`,
    },
    sourceLabel: "code.claude.com/docs/en/skills",
    sourceUrl: "https://code.claude.com/docs/en/skills",
  },
  {
    id: "DRIFT-03",
    shortLabel: "commands vs skills",
    tasks: "Task 3.2",
    topic: ".claude/commands/ vs .claude/skills/",
    exam: {
      rule: "Treats project slash commands (.claude/commands/) and skills (.claude/skills/) as parallel mechanisms.",
      impact:
        "On the exam, .claude/commands/ is still a valid answer for a team-shared slash command checked into git.",
      codeLabel: "Exam Guide v1.1 · parallel layout",
      code: `.claude/
├── commands/review.md   # team-shared slash command
└── skills/audit/
    └── SKILL.md         # separate on-demand skill`,
    },
    live: {
      rule: "Custom commands have been merged into skills. Legacy .claude/commands/ files still load, while skills add frontmatter and supporting scripts.",
      impact:
        "Starting new team workflows in .claude/commands/ gives up frontmatter controls like context: fork and bundled helper scripts.",
      codeLabel: "Live Claude Code · unified skills layout",
      code: `.claude/
└── skills/review/
    ├── SKILL.md         # frontmatter (e.g. context: fork)
    └── check.sh         # supporting scripts; legacy commands/ still work`,
    },
    sourceLabel: "code.claude.com/docs/en/skills",
    sourceUrl: "https://code.claude.com/docs/en/skills",
  },
  {
    id: "DRIFT-04",
    shortLabel: "forced tool_choice",
    tasks: "Tasks 2.3, 4.3",
    topic: 'Forced tool_choice ("any" / named tool)',
    exam: {
      rule: 'Tested as a standard control to guarantee tool invocation or schema selection (auto, any, or {"type":"tool","name":"..."}).',
      impact:
        "Know how auto, any, and named tool_choice behave on paper, because v1.1 tests them as reliable structured-output controls.",
      codeLabel: "Exam Guide v1.1 · Messages API request",
      code: `{
  "tools": [{ "name": "extract_invoice", "input_schema": { "...": "..." } }],
  "tool_choice": { "type": "any" }
}`,
    },
    live: {
      rule: 'Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1, Mythos 5.1, and manual extended thinking (thinking: {type: "enabled"}) on any model return HTTP 400.',
      impact:
        "Copying exam-era forced tool_choice onto Claude 5.x or manual extended thinking fails at request time (Opus 5 and Haiku 5.5 still accept it).",
      codeLabel: "Live Messages API · HTTP 400 response",
      code: `HTTP/1.1 400 Bad Request
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "Forced tool use not supported"
  }
}`,
    },
    sourceLabel: "platform.claude.com/docs/en/api/errors",
    sourceUrl:
      "https://platform.claude.com/docs/en/api/errors#forced-tool-use-not-supported",
  },
  {
    id: "DRIFT-05",
    shortLabel: "output_config",
    tasks: "Task 4.3",
    topic: "Guaranteed structured output mechanism",
    exam: {
      rule: "Centers tool_use with JSON schemas as the most reliable mechanism; output_config appears zero times in Exam Guide v1.1.",
      impact:
        "On the exam, pick tool_use with a JSON schema when asked for guaranteed schema compliance.",
      codeLabel: "Exam Guide v1.1 · tool_use schema",
      code: `{
  "tools": [{
    "name": "emit_summary",
    "input_schema": { "type": "object", "required": ["status"] }
  }],
  "tool_choice": { "type": "tool", "name": "emit_summary" }
}`,
    },
    live: {
      rule: "Live Messages API promotes native output_config.format JSON Schema structured outputs alongside strict tool use.",
      impact:
        "In production, output_config.format enforces JSON Schema without a synthetic tool round-trip and avoids the forced tool_choice HTTP 400.",
      codeLabel: "Live Messages API · output_config.format",
      code: `{
  "output_config": {
    "format": {
      "type": "json_schema",
      "schema": { "type": "object", "required": ["status"] }
    }
  }
}`,
    },
    sourceLabel: "platform.claude.com/docs/en/build-with-claude/structured-outputs",
    sourceUrl:
      "https://platform.claude.com/docs/en/build-with-claude/structured-outputs",
  },
];

export default function DriftRadarDemo() {
  const [selectedId, setSelectedId] = useState<string>(DRIFT_ENTRIES[0].id);
  const [mode, setMode] = useState<ViewMode>("exam");

  const entry =
    DRIFT_ENTRIES.find((item) => item.id === selectedId) ?? DRIFT_ENTRIES[0];
  const isLive = mode === "live";
  const active = isLive ? entry.live : entry.exam;

  return (
    <figure
      aria-label="Interactive Drift Radar comparing Exam Guide v1.1 against live Claude documentation"
      className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950"
    >
      {/* Top header + mode switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          Drift Radar · Verified 2026-11-29
        </span>
        <div
          role="group"
          aria-label="Reference mode"
          className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <button
            type="button"
            aria-pressed={!isLive}
            onClick={() => setMode("exam")}
            className={`rounded-md px-2.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-colors dark:focus-visible:ring-accent-light ${
              !isLive
                ? "bg-zinc-900 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Exam Guide v1.1
          </button>
          <button
            type="button"
            aria-pressed={isLive}
            onClick={() => setMode("live")}
            className={`rounded-md px-2.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-colors dark:focus-visible:ring-accent-light ${
              isLive
                ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Live Product Today
          </button>
        </div>
      </div>

      {/* 5 drift selector buttons */}
      <div
        role="group"
        aria-label="Select a documented drift case"
        className="flex flex-wrap gap-1.5 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50"
      >
        {DRIFT_ENTRIES.map((item) => {
          const selected = item.id === entry.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setSelectedId(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-colors dark:focus-visible:ring-accent-light ${
                selected
                  ? "border-accent bg-accent/10 text-zinc-900 dark:border-accent-light dark:bg-accent-light/15 dark:text-zinc-100"
                  : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
              }`}
            >
              <span className="font-mono text-[11px] opacity-75">
                {item.id.replace("DRIFT-", "0").slice(-2)}
              </span>
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {`${entry.id}, ${entry.topic}. Showing ${
          isLive ? "Live Product Today" : "Exam Guide v1.1"
        }: ${active.rule}`}
      </p>

      {/* Active detail panel */}
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {entry.id} · {entry.tasks}
            </p>
            <h3 className="mt-0.5 text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {entry.topic}
            </h3>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
              isLive
                ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300"
                : "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:text-amber-300"
            }`}
          >
            {isLive ? "Production reality" : "Answer on Exam v1.1"}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {active.rule}
        </p>

        {/* Concrete code / config block */}
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="border-b border-zinc-200 bg-zinc-100/80 px-3 py-1.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {active.codeLabel}
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
            <code>{active.code}</code>
          </pre>
        </div>

        {/* Impact callout */}
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
            isLive
              ? "border-amber-500/35 bg-amber-500/10 text-amber-950 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-200"
              : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300"
          }`}
        >
          <span className="font-mono font-semibold uppercase tracking-wide">
            {isLive ? "Prod risk: " : "Exam impact: "}
          </span>
          {active.impact}
        </div>
      </div>

      {/* Footer with verified source link */}
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span>
          Toggle between Exam Guide v1.1 and Live Product Today to compare both
          side-by-side.
        </span>
        <a
          href={entry.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[11px] text-accent underline decoration-1 underline-offset-2 hover:decoration-2 dark:text-accent-light"
        >
          {entry.sourceLabel} ↗
        </a>
      </figcaption>
    </figure>
  );
}
