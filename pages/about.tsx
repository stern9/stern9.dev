import Image from "next/image";
import Link from "next/link";
import { HiArrowUpRight } from "react-icons/hi2";
import Layout from "../components/Layout";
import Seo from "../components/Seo";
import TopTracks from "../components/TopTracks";
import { site } from "../lib/site";

const about = () => {
  return (
    <Layout>
      <Seo
        title="About"
        description="Avram Stern — senior full stack engineer in San José, Costa Rica (UTC-6, Remote). TypeScript, React, Next.js, Node.js, payments, auth, and AI agents."
      />
      <header className="mb-10">
        <p className="font-mono text-xs text-accent dark:text-accent-light">
          {site.location}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          About
        </h1>
      </header>

      <div className="prose prose-zinc max-w-none dark:prose-invert sm:prose-lg">
        <p className="lead">
          I&apos;m Avram Stern, a senior full stack engineer in San José, Costa
          Rica 🇨🇷 (UTC-6), working remotely with US and international product
          teams. I build software with AI agents and verify what they build,
          backed by 10+ years of software engineering across payments, single
          sign-on, incident ownership, production releases, and multi-system
          integrations. The full history is on my{" "}
          <a href={site.resume}>résumé</a> (
          <a href={site.resumePdf} download>
            PDF
          </a>
          ).
        </p>

        <h2>Core stack</h2>
        <ul>
          <li>
            <strong>Web &amp; Backend:</strong> TypeScript, React, Next.js (ISR,
            SSG, BFF), Node.js, Express, NestJS, PostgreSQL, Redis (pub/sub),
            Server-Sent Events, gRPC.
          </li>
          <li>
            <strong>Payments, Auth &amp; Integrations:</strong> Stripe (3D
            Secure, webhooks), OAuth 2.0 / SSO, login-CSRF defense, Auth0,
            Salesforce, MuleSoft.
          </li>
          <li>
            <strong>AI &amp; Delivery:</strong> Multi-model &amp; multi-agent
            orchestration (Claude Code, OpenAI Codex, Cursor, Gemini, DeepSeek,
            and local models via Ollama / llama.cpp / MLX), MCP, LLM
            benchmarking and PII guardrails, Terraform, Docker, GitHub Actions,
            GitLab CI, LaunchDarkly, LogRocket, OpenTelemetry.
          </li>
        </ul>

        <h2>Certifications</h2>
        <div className="not-prose mt-4">
          <a
            href={site.certification.verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-zinc-700"
          >
            <Image
              src={site.certification.badge}
              alt={site.certification.name}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-zinc-900 group-hover:text-accent dark:text-zinc-100 dark:group-hover:text-accent-light">
                {site.certification.name}
              </p>
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                {site.certification.issuer} · Issued {site.certification.issued}{" "}
                · Expires {site.certification.expires}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100">
                Verify on Credly <HiArrowUpRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </a>
        </div>

        <h2>How I work</h2>
        <p>
          The brief and the conventions come before any code. Investigation and
          audit agents run read-only; implementation agents work in parallel on
          scoped pieces. The compiler, the linter, and the tests decide when
          something is done, and I verify every change and finding against the
          code before it reaches the team or a client.
        </p>
        <p>
          Rust is where this clicked: a strict compiler is a reviewer that never
          gets tired, and I{" "}
          <Link href="/blog/building-dirsize-a-disk-usage-tool-in-rust">
            wrote about building a disk usage tool with it
          </Link>
          . The same thinking applies to AI in production.{" "}
          <a
            href="https://github.com/stern9/pii-gate"
            target="_blank"
            rel="noopener noreferrer"
          >
            pii-gate
          </a>{" "}
          masks personal data in prompts before they reach an LLM API and
          restores it in the reply;{" "}
          <a
            href="https://github.com/stern9/jev-bench"
            target="_blank"
            rel="noopener noreferrer"
          >
            jev-bench
          </a>{" "}
          scores eleven models on accuracy, latency, calibration, and cost
          before picking one. TypeScript and JavaScript are still home.
        </p>

        <h2>Experience</h2>
        <p>
          Since 2021 I&apos;ve been at Gorilla Logic, embedded on client product
          teams. Since April 2026 that&apos;s an insurance agency client, where
          I delivered an OAuth 2.0 deep-link login redirect with a config-only
          kill switch and login-CSRF protection (
          <Link href="/blog/explaining-auth-changes-with-an-ai-skill">
            case study
          </Link>
          ), resolved high-priority production incidents across Node.js, Redis,
          and SSE, wrote C4 architecture and observability audits, and built
          Claude Code skills for sprint refinement. Earlier in Q1 2026 at
          Gorilla Labs I built the zero-dependency Node.js base and multi-agent
          module for an internal Claude Code training course (8 lessons, 31
          exercises).
        </p>
        <p>
          From November 2023 to January 2026 at Panasonic Well / Yohana I owned
          the Stripe auth and payment flows on a Next.js BFF backed by 70+
          Kotlin/gRPC microservices, led the rollout making 3D Secure mandatory
          for Japan customers while keeping US checkout unchanged, and ran
          production web releases for both markets. Earlier engagements included
          terrain elevation layers for autonomous robot routing at Cyngn,
          co-building a Next.js ISR e-commerce storefront at The Pro&apos;s
          Closet, and real-time activity feeds and chat at HIMSS.
        </p>
        <p>
          From 2013 to 2021 I worked at Bosz Digital and Prodigious (Publicis),
          growing from media operations to senior creative engineer (frontend),
          leading six developers and building React integrations, landing pages,
          and accessible HTML emails for American Express, Delta, Dunkin&apos;,
          Hertz, and PlayStation — including{" "}
          <Link href="/blog/building-an-interactive-email-that-works-in-outlook">
            an interactive PlayStation email that still works in Outlook
          </Link>
          .
        </p>

        <h2>About this site</h2>
        <p>
          Built with Next.js and Tailwind CSS. Posts are Markdown rendered at
          build time, and the Spotify API feeds the list below. It runs on an
          Ubuntu server I set up myself, with Nginx in front of Node.js and
          automated standalone deploys from GitHub Actions.
        </p>
        <p>
          I write the posts, and I build and edit with AI tools. Anything on
          this site written by a model carries an &ldquo;AI-generated&rdquo;
          badge, so you always know who is talking.
        </p>

        <h2>Get in touch</h2>
        <p>
          For senior remote engineering roles or technical conversations, reach
          me at <a href={`mailto:${site.email}`}>{site.email}</a>, on{" "}
          <a
            href={site.social.linkedin}
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          , or through the <Link href="/contact">contact page</Link> — or
          download my{" "}
          <a href={site.resumePdf} download>
            résumé PDF
          </a>
          .
        </p>

        <h2>On repeat</h2>
        <p>
          Just for fun, I linked the Spotify API to this site. These are my
          current top 10 tracks, mostly from my &lsquo;mambamentality&rsquo;
          workout playlist 💪🏻. Maybe you&apos;ll like a song or two.
        </p>
      </div>

      <div className="mt-6">
        <TopTracks />
      </div>
    </Layout>
  );
};

export default about;
