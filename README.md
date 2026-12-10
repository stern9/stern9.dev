# stern9.dev

Source for [stern9.dev](https://stern9.dev), my personal site: who I am, what I'm working on, a blog, and my résumé. It runs on a single Ubuntu droplet behind Nginx, and every commit on `main` is built and deployed by GitHub Actions.

## Stack

- [Next.js 16](https://nextjs.org/) (Pages Router, `output: "standalone"`), [React 19](https://react.dev/), and TypeScript
- [Tailwind CSS 4](https://tailwindcss.com/) with `@tailwindcss/typography`
- Markdown blog rendered at build time with [unified](https://unifiedjs.com/) (remark, rehype) and [Shiki](https://shiki.style/)
- [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) for Doofus, the site's chat assistant, and the playlist blurb
- [Spotify Web API](https://developer.spotify.com/documentation/web-api/) for Now Playing and Top Tracks, fetched with [SWR](https://swr.vercel.app/)
- [Resend](https://resend.com/) for the contact form

## Running it locally

Requires Node.js 22.23.4+, 24.22.1+, or 26.12.1+ (CI and the server run 24.22.1).

```sh
git clone https://github.com/stern9/stern9.dev.git
cd stern9.dev
npm install
cp .env.example .env
npm run dev
```

The dev server runs at `http://localhost:3000`.

Each variable is described in `.env.example`. The site starts without any of them. Without `ANTHROPIC_API_KEY`, Doofus answers with canned replies and the playlist blurb is skipped. Without `NEXT_PUBLIC_GA_ID`, analytics are off. The Spotify widgets and the contact form need their own keys to work.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with drafts visible |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Renders the link-preview cards (`prebuild`), then builds the standalone server |
| `npm start` | Serves the current release, or a local build when there is none (`scripts/start.sh`) |
| `npm run resume:pdf` | Regenerates the résumé PDF from `public/resume.html` |

## Writing blog posts

Posts are Markdown files in `content/blog/`. The file name is the URL slug: `content/blog/my-first-post.md` becomes `/blog/my-first-post`.

```md
---
title: "My first post"          # required
date: 2026-09-24                # required (YYYY-MM-DD)
description: "Shown in lists, RSS and link previews."
tags: ["javascript"]
draft: true                     # optional: visible in `npm run dev` only
---

Your post in Markdown…
```

- GitHub-flavored Markdown (tables, task lists, strikethrough), heading anchors, and syntax-highlighted code blocks. `` ```js title="file.js" {2} `` adds a title and highlights line 2.
- Images go in `public/blog/<slug>/` and are referenced as `/blog/<slug>/image.png`.
- `content/blog/markdown-style-guide.md` (a draft) shows every supported feature.
- `content/editorial-guide.md` is the checklist I review posts against before publishing.
- Posts are rendered at build time. Merging to `main` publishes them. The build also writes each post's link-preview card to `public/og/blog/<slug>.png` (`scripts/generate-og-images.mts`), which `npm run dev` does not do.
- RSS feed at `/rss.xml`, sitemap at `/sitemap.xml`.

## Résumé

The résumé is a single static file, `public/resume.html`, served at [`/resume`](https://stern9.dev/resume). The downloadable PDF is `public/Avram-Stern-Resume.pdf`.

After editing the HTML, regenerate the PDF and commit both files:

```sh
npm run resume:pdf
```

The script prints the page with local headless Chrome or Chromium (set `CHROME_BIN` if it isn't found) and fails if the result is not exactly two pages. CI has no Chrome, so this step is always local.

## Deployment

The site is self-hosted on Ubuntu. Nginx sits in front of the Next.js standalone server, which listens on `127.0.0.1:3000` and is run by [pm2](https://pm2.keymetrics.io/) through `npm start`.

On every push to `main`, `.github/workflows/ci.yml`:

1. Installs dependencies, audits production dependencies, typechecks, and builds once.
2. Packs the build with `scripts/package-release.sh`.
3. Pipes the release over SSH to `scripts/deploy.sh` on the droplet. The script unpacks it into `releases/`, repoints the `current` symlink, restarts pm2, and health-checks the site. If the check fails, it puts the previous release back.
4. Requests the live site from outside to confirm it responds.

Nothing is installed or built on the server. The deploy key can only run `scripts/deploy.sh`.

`ops/nginx/` holds a version-controlled copy of the server's Nginx config: rate limits for the API routes and a short cache for the Spotify endpoints. Merging a change there does not apply it; `ops/nginx/README.md` has the manual steps.

More detail in [How this site is served: Nginx in front of a Next.js app](https://stern9.dev/blog/how-this-site-is-served-nginx-in-front-of-nextjs).

## Credits

The original layout was inspired by [leerob.io](https://leerob.io/). Icons from [react-icons](https://react-icons.github.io/react-icons/), theme switching by [next-themes](https://github.com/pacocoursey/next-themes).
