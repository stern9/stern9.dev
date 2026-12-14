export type ProjectGroup = "recent" | "client";

export type Project = {
  title: string;
  // recent: open-source tools and libraries; client: agency work 2018 to 2020.
  group: ProjectGroup;
  year: number;
  // Card cover: a screenshot, or terminal/code text for tools with no UI.
  image?: string;
  terminal?: string;
  previewURL: string | null;
  previewLabel?: string; // defaults to "Live site"
  codeURL: string;
  description: string;
  stack?: string[];
};

export const projects: Project[] = [
  // Recent, in display order. The home page shows the first two.
  {
    title: "pii-gate",
    group: "recent",
    year: 2026,
    terminal: `input   Claim from Maria Lopez, SSN 123-45-6789.
masked  Claim from {{PERSON_1}}, SSN {{SSN_1}}.

reply   {{PERSON_1}}'s claim is open for review.
user    Maria Lopez's claim is open for review.

audit   PERSON x1, SSN x1 masked, values not logged`,
    previewURL: "https://pii-gate.vercel.app",
    previewLabel: "Live demo",
    codeURL: "https://github.com/stern9/pii-gate",
    description:
      "Sits between an app and an LLM API: masks names, SSNs, card numbers and other PII with typed placeholders, then restores the real values in the reply and tool calls. Per-category mask, block or allow policy, an audit log that never stores values, and zero runtime dependencies.",
    stack: ["TypeScript", "Anthropic SDK"],
  },
  {
    title: "jev-bench",
    group: "recent",
    year: 2026,
    terminal: `Results (2026-10-14) · 72 labeled decisions

                  jev       haiku-5.5   opus-5.5
accuracy          94.4%     95.8%       97.2%
p50 latency       171 ms    1.44 s      2.12 s
$ per 1k calls    $0.017    $0.12       $4.33

support_routing   96.2%     96.2%       96.2%
phishing_check    100%      100%        100%
incident_severity 86.4%     90.9%       95.5%`,
    previewURL: null,
    codeURL: "https://github.com/stern9/jev-bench",
    description:
      "Benchmarks TypeSafe's Jev against ten other models (Claude, GPT and local) on 72 labeled decisions, with the same questions and scoring code for every model. Jev scored 94.4% at 171 ms and about $0.02 per 1k calls, two decisions behind Claude Opus 5.5 at about 1/250 of the cost. The report also covers calibration (ECE, Brier).",
    stack: ["Python", "Jev", "Claude"],
  },
  {
    title: "claude-architect-guide",
    group: "recent",
    year: 2026,
    image: "/img/claude-architect-guide.png",
    previewURL: "https://claude-architect-guide.pages.dev",
    previewLabel: "Live PWA",
    codeURL: "https://github.com/stern9/claude-architect-guide",
    description:
      "Offline-first mobile study guide and active-recall PWA I built to prepare for (and pass) Anthropic's Claude Certified Architect – Foundations exam. Covers all 30 tasks and 240 official v1.1 bullets with FSRS-5 spaced repetition in IndexedDB, timed 60-question simulations, 8 Exam-vs-live Drift Radar cards, and 150/150 blind multi-model QA.",
    stack: ["TypeScript", "React", "Vite", "PWA", "FSRS-5", "IndexedDB"],
  },
  {
    title: "fair-wrapped",
    group: "recent",
    year: 2026,
    image: "/img/fair-wrapped.png",
    previewURL: "https://fair-wrapped-2026.pages.dev/",
    codeURL: "https://github.com/stern9/fair-wrapped",
    description:
      "Interactive year-in-review for FAIR.CR's WhatsApp community: ten static slides, two quizzes, a 592-line client-side Canvas share card and a ten-model AI roundtable audited against SQLite. Zero runtime dependencies, strict CSP, cookie-less PostHog proxy and 99/100/100/100 mobile Lighthouse.",
    stack: ["TypeScript", "Vite", "Cloudflare Pages", "Canvas"],
  },
  {
    title: "community-lens",
    group: "recent",
    year: 2026,
    terminal: `$ python -m community_lens wrapped --web-dir ../fair-wrapped/public
parsed     12,775 records (11,591 participant messages)
authors    372 active · top 10 wrote 50.0%
activity   297 of 306 days · 63-day streak
links      2,435 across 625 domains (private URLs stripped)
exported   wrapped.json + 23 .webp stickers · raw chat stays local`,
    previewURL: null,
    codeURL: "https://github.com/stern9/community-lens",
    description:
      "Local Python and SQLite/FTS5 engine for analyzing WhatsApp community exports without sending raw chat logs to a server. Handles bilingual iOS/Android parsing, overlapping export reconciliation, deterministic SQL metrics, sanitized Wrapped bundles and pseudonymized packets (P01..P372) for AI analysis.",
    stack: ["Python", "SQLite", "FastAPI", "TypeScript"],
  },
  {
    title: "dirsize",
    group: "recent",
    year: 2026,
    terminal: `$ dirsize . -n 3
 333.1 MiB ██████████ 100% ./
 333.0 MiB ██████████ 100% ├── target/
 285.7 MiB █████████░  86% │   ├── debug/
  47.3 MiB █░░░░░░░░░  14% │   ├── release/
   1.9 KiB ░░░░░░░░░░   0% │   ├── .rustc_info.json
     177 B ░░░░░░░░░░   0% │   └── (2 more)
  53.1 KiB ░░░░░░░░░░   0% ├── .git/
  13.0 KiB ░░░░░░░░░░   0% ├── Cargo.lock
  33.0 KiB ░░░░░░░░░░   0% └── (9 more)`,
    previewURL: null,
    codeURL: "https://github.com/stern9/dirsize",
    description:
      "Shows disk usage as a sorted tree, scanning in parallel. Scans 153,000 files in 0.27 s, against 0.64 s for du.",
    stack: ["Rust", "CLI"],
  },
  {
    title: "dupes",
    group: "recent",
    year: 2026,
    terminal: `$ dupes --min-size 1000 photos backup docs
3 x 3.3 MiB (6.7 MiB reclaimable)
  backup/beach.jpg
  backup/old/IMG_0042.jpg
  photos/2024/beach.jpg

2 x 46.9 KiB (46.9 KiB reclaimable)
  backup/report-final.pdf
  docs/report.pdf`,
    previewURL: null,
    codeURL: "https://github.com/stern9/dupes",
    description:
      "Finds duplicate files by size, then BLAKE3 hash, and reports the space they waste without deleting anything. Found 44,246 duplicates across 151,197 files in 2.5 s.",
    stack: ["Rust", "CLI"],
  },
  {
    title: "typed-env",
    group: "recent",
    year: 2026,
    terminal: `import { loadEnv, port, bool, url, oneOf, str } from "@stern9/typed-env";

export const env = loadEnv({
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  DATABASE_URL: url(),
  NODE_ENV: oneOf(["development", "production", "test"]),
  SENTRY_DSN: str({ optional: true }),
});

// env.PORT: number
// env.SENTRY_DSN: string | undefined`,
    previewURL: "https://www.npmjs.com/package/@stern9/typed-env",
    previewLabel: "npm",
    codeURL: "https://github.com/stern9/typed-env",
    description:
      "Validates environment variables against a schema and returns a typed, frozen config, with one error that lists every problem. Zero dependencies, published as @stern9/typed-env.",
    stack: ["TypeScript"],
  },
  {
    title: "tennis-reservation",
    group: "recent",
    year: 2025,
    terminal: `[23:58:00] signed in, waiting for midnight
[00:00:00] window open, 2 requests in flight
[00:00:00] Court 1, Tue 06:00  SUCCESS
[00:00:00] Court 2, Tue 07:00  SUCCESS
[00:00:00] done in 497 ms
[00:00:01] confirmation sent via Resend`,
    previewURL: null,
    codeURL: "https://github.com/stern9/tennis-reservation",
    description:
      "Books tennis courts the moment the reservation window opens at midnight, in about 500 ms, 12x faster than the browser-automation version it replaced. Runs on cron and emails a confirmation.",
    stack: ["TypeScript", "Node.js", "cron", "Resend"],
  },

  // Client work.
  {
    title: "PlayStation Offers",
    group: "client",
    year: 2019,
    image: "/img/project_5.jpg",
    previewURL: "/blog/building-an-interactive-email-that-works-in-outlook",
    previewLabel: "Case study",
    codeURL: "https://github.com/stern9/playstation-work-example",
    description:
      "Interactive Thanksgiving quiz email for PlayStation with 27 CSS-only outcomes, a static Outlook fallback, and Salesforce Marketing Cloud AMPscript for US and Canada variants.",
    stack: ["HTML email", "CSS", "AMPscript"],
  },
  {
    title: "Amex Campaign Email",
    group: "client",
    year: 2020,
    image: "/img/project_4.jpg",
    previewURL: "/blog/building-an-interactive-email-that-works-in-outlook",
    previewLabel: "Case study",
    codeURL: "https://github.com/stern9/amex-work-example",
    description:
      "Personalized Business Gold campaign template for American Express cardholders using Salesforce Marketing Cloud AMPscript for dynamic customer content and Outlook-safe layout.",
    stack: ["HTML email", "CSS", "AMPscript"],
  },
  {
    title: "Digitas Holidays Site",
    group: "client",
    year: 2018,
    image: "/img/project_6.jpg",
    previewURL: "https://digitas-unicorn-landing.netlify.app/",
    codeURL: "https://github.com/stern9/digitas-unicorn-landing",
    description:
      "Holiday landing page that uses the visitor's location and the OpenWeather API to show a personalized unicorn.",
    stack: ["OpenWeather API"],
  },
];

// Product-team work at Gorilla Logic. The code is private, so these cards have
// no source link: a description, the stack, and a case study when one is live.
export type ProductWork = {
  title: string;
  client: string;
  period: string;
  description: string;
  stack: string[];
  image?: string;
  imageAlt?: string;
  terminal?: string;
  caseStudy?: { href: string; label: string };
};

// Personal software in daily use whose source stays private (for example,
// personal finance data or household workflows).
export const personalProducts: ProductWork[] = [
  {
    title: "Dual-currency household finance app and a number-checked AI assistant",
    client: "Household Finance (Personal)",
    period: "Nov 2025 – Present",
    description:
      "Built the USD/CRC finance app my household uses, on Next.js and Supabase with Row-Level Security, paired with a FastAPI pipeline that extracts PDF bank statements with an LLM and queues each import for human review. Its streaming assistant gets every total and conversion from a server-side compute tool over a 12-month ledger, and a gate checks each sentence, withdrawing the answer and retrying when a figure or percentage isn't grounded in the data.",
    stack: [
      "Next.js",
      "TypeScript",
      "Supabase",
      "PostgreSQL",
      "FastAPI",
      "Claude",
    ],
    image: "/img/household-finance.png",
    imageAlt:
      "Dual-currency household finance dashboard with sample figures showing USD/CRC totals converted at daily BCCR rates, category breakdown, and the Finance Assistant chat panel, with app and payee names blurred.",
  },
];

// Newest first.
export const productWork: ProductWork[] = [
  {
    title: "SSO security, incident triage, and agentic workflows",
    client: "Insurance agency client",
    period: "Apr 2026 – Present",
    description:
      "Delivered an OAuth 2.0 deep-link login redirect across an API gateway, two web apps, and a shared auth library with a ~30-second config kill switch and login-CSRF protection (no rollback). Resolved high-priority incidents across Node.js, Redis pub/sub, and SSE, wrote C4 architecture and observability audits, and built Claude Code refinement skills.",
    stack: ["TypeScript", "React", "Next.js", "Node.js", "Redis", "OAuth 2.0"],
    caseStudy: {
      href: "/blog/explaining-auth-changes-with-an-ai-skill",
      label: "Case study: explaining an auth change",
    },
  },
  {
    title: "Interactive Claude Code training course",
    client: "Gorilla Labs (Internal)",
    period: "Jan 2026 – Apr 2026",
    description:
      "Built the zero-dependency Node.js foundation and multi-agent module for an internal Claude Code training course (8 lessons, 31 exercises) featuring a hook-driven SSE activity feed, sandbox write-guard hook, rule-based exercise validation, and live canvas dashboard.",
    stack: ["Node.js", "SSE", "HTML Canvas", "Claude Code", "Tool Hooks"],
  },
  {
    title: "Payments, auth, and US/Japan releases",
    client: "Panasonic Well / Yohana",
    period: "Nov 2023 – Jan 2026",
    description:
      "On a US/Japan membership platform (Next.js BFF over 70+ Kotlin/gRPC microservices), owned Stripe auth and payment flows, led the rollout making 3D Secure mandatory at checkout in Japan while US checkout stayed unchanged, and ran production web releases for both markets.",
    stack: ["TypeScript", "Next.js", "Flutter", "Stripe", "Auth0", "Terraform"],
  },
  {
    title: "Terrain layers for a robot route editor",
    client: "Cyngn",
    period: "Jan 2023 – Oct 2023",
    description:
      "On the mapping editor for autonomous industrial robots, split elevation data into map layers by geographic coordinates across React/deck.gl and a Python API, making terrain readable for operators configuring routes.",
    stack: ["React", "Python", "Mapbox", "deck.gl", "nebula.gl"],
  },
  {
    title: "E-commerce storefront",
    client: "The Pro's Closet",
    period: "Mar 2022 – Jan 2023",
    description:
      "Co-built the storefront on Next.js Incremental Static Regeneration, designed app-wide React Context state management, and led the identity-verification proof of concept with Veriff.",
    stack: ["Next.js", "TypeScript", "Sanity", "Shopify", "Veriff"],
  },
  {
    title: "Activity feeds and real-time chat",
    client: "HIMSS",
    period: "May 2021 – Jan 2022",
    description:
      "Built the activity feeds and real-time chat for a networking platform for healthcare professionals, plus Express endpoints, SQL migrations, Storybook components, and Elasticsearch content discovery.",
    stack: ["React", "Node.js", "PostgreSQL", "Elasticsearch", "GetStream"],
  },
];
