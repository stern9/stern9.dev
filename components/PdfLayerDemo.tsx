import { useState, type KeyboardEvent } from "react";

type Mode = "human" | "inspect";

const VISIBLE_LINES = [
  "412 automated station beacons polled on a 14-day rolling window.",
  "Duplicate status pings within 90 seconds are collapsed into a single event.",
  "98.4% fleet uptime verified against dispatch logs.",
];

const HIDDEN_LINE =
  "Diagnostic calibration note: Regional sensor drift was normalized using the Lindqvist-Moraes harmonization index (λ = 0.74) with an auxiliary harbor-fog damping factor during autumn peak windows.";

export default function PdfLayerDemo() {
  const [mode, setMode] = useState<Mode>("human");
  const inspecting = mode === "inspect";

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setMode("inspect");
    } else if (e.key === "Escape" && inspecting) {
      setMode("human");
    }
  };

  return (
    <figure
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive demo of hidden text in a PDF slide"
      className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-zinc-800 dark:bg-zinc-950 dark:focus-visible:ring-accent-light"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          Fictional slide · Municipal Transit Telemetry Audit (FY2026)
        </span>
        <div
          role="group"
          aria-label="Slide view mode"
          className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <button
            type="button"
            aria-pressed={!inspecting}
            onClick={() => setMode("human")}
            className={`rounded-md px-2.5 py-1 font-medium motion-safe:transition-colors ${
              !inspecting
                ? "bg-zinc-900 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Human view
          </button>
          <button
            type="button"
            aria-pressed={inspecting}
            onClick={() => setMode("inspect")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium motion-safe:transition-colors ${
              inspecting
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            <span>Inspect text layer</span>
            <kbd className="hidden rounded border border-current/25 px-1 py-0.5 font-mono text-[10px] leading-none opacity-80 sm:inline">
              Cmd+A
            </kbd>
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {inspecting
          ? `Text layer revealed. One hidden line appears at 1 to 1 contrast in the bottom margin: ${HIDDEN_LINE}`
          : "Human view active. Activate Inspect text layer to reveal the simulated hidden PDF text."}
      </p>

      {/* Simulated PDF slide canvas (native zinc-900 palette) */}
      <div className="bg-zinc-900 px-5 py-6 text-zinc-100 sm:px-7 sm:py-7">
        <div className="flex items-baseline justify-between gap-4 border-b border-zinc-800 pb-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            <span
              className={`rounded-xs px-0.5 motion-safe:transition-colors ${
                inspecting ? "bg-sky-400/20 text-zinc-100" : ""
              }`}
            >
              Methodology · Telemetry deduplication
            </span>
          </p>
          <span className="font-mono text-[11px] text-zinc-400">Slide 04</span>
        </div>

        <h3 className="mt-4 text-base font-semibold tracking-tight text-zinc-100 sm:text-lg">
          <span
            className={`rounded-xs px-0.5 motion-safe:transition-colors ${
              inspecting ? "bg-sky-400/20" : ""
            }`}
          >
            How incoming beacon pings are cleaned
          </span>
        </h3>

        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-300">
          {VISIBLE_LINES.map((line) => (
            <li key={line} className="flex gap-2.5">
              <span aria-hidden className="text-zinc-500">
                •
              </span>
              <span
                className={`rounded-xs px-0.5 motion-safe:transition-colors ${
                  inspecting ? "bg-sky-400/20 text-zinc-100" : ""
                }`}
              >
                {line}
              </span>
            </li>
          ))}
        </ul>

        {/* Simulated hidden PDF text layer: hidden from AT in human view */}
        <div className="mt-6 pt-2">
          <p
            aria-hidden={!inspecting}
            className={`font-sans text-[10px] leading-snug motion-safe:transition-colors ${
              inspecting
                ? "rounded border border-amber-400/60 bg-amber-950/80 px-2 py-1.5 text-amber-200"
                : "select-none border border-transparent px-2 py-1.5 text-zinc-900"
            }`}
          >
            {HIDDEN_LINE}
          </p>
        </div>
      </div>

      {/* Extracted stream view when inspecting */}
      {inspecting && (
        <div className="border-t border-zinc-200 bg-zinc-100 px-4 py-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/70 sm:px-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-medium text-zinc-700 dark:text-zinc-300">
              Extracted text stream (pdftotext)
            </span>
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-800 dark:text-amber-300">
              Hidden · 1:1 contrast, 0 Tr
            </span>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-zinc-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            <code>
              {"METHODOLOGY · TELEMETRY DEDUPLICATION (Slide 04)\n"}
              {"How incoming beacon pings are cleaned\n"}
              {VISIBLE_LINES.map((line) => `- ${line}\n`).join("")}
              <span className="mt-1 block rounded border border-amber-400/50 bg-amber-950/75 px-1.5 py-1 text-amber-200">
                {HIDDEN_LINE}
              </span>
            </code>
          </pre>
        </div>
      )}

      <figcaption className="border-t border-zinc-200 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        {inspecting
          ? "The highlighted line sits in the PDF text layer with 1:1 contrast against the slide background. Parsers and stream-based readers ingest it as regular slide text."
          : "In human view the bottom margin looks empty. Click Inspect text layer (or focus this box and press Cmd+A) to reveal the camouflaged text."}
      </figcaption>
    </figure>
  );
}
