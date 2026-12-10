<!-- PROJECT LOGO -->
<br />
<p align="center">
  <a href="https://stern9.dev/">
    <img src="public/img/me.png" alt="Logo" width="80" height="80">
  </a>

  <h3 align="center">stern9.dev</h3>

  <p align="center">
    My own personal site.
    <br />
    <br />
    <a href="https://stern9.dev/" target="_blank">View Demo »</a>
  </p>
</p>

<details open="open">
  <summary><h2 style="display: inline-block">Table of Contents</h2></summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
  </ol>
</details>

## About The Project

### Built With

- [Next.js 16](https://nextjs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [React 19](https://reactjs.org/docs/)
- [Node.js](https://nodejs.org/en/)
- [TailwindCSS 4](https://tailwindcss.com/docs)
- [SWR](https://swr.vercel.app/)
- [unified](https://unifiedjs.com/) / remark / rehype + [Shiki](https://shiki.style/) - Markdown blog
- [Resend](https://resend.com/) - Email service
- [Spotify API](https://developer.spotify.com/documentation/web-api/)
- [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) (`@anthropic-ai/sdk`) - Doofus chat assistant and the playlist blurb
- [PostCSS](https://postcss.org/)

### Hosting

Self-hosted on [Ubuntu](https://ubuntu.com/server) with [Nginx](https://nginx.org/) in front of the Next.js standalone server, bound to 127.0.0.1:3000 and run by [pm2](https://pm2.keymetrics.io/) via `npm start` (`scripts/start.sh`).

CI builds each commit on `main` once (`output: "standalone"`), packs it with `scripts/package-release.sh` and pipes it to `scripts/deploy.sh` on the droplet, which unpacks it into `releases/`, repoints the `current` symlink, restarts pm2, health-checks and puts the previous release back on failure. Nothing is installed or built on the droplet.

The résumé is served at `/resume` from `public/resume.html`, with a downloadable PDF at `public/Avram-Stern-Resume.pdf` (regenerate locally after editing the HTML via `npm run resume:pdf`).

## Getting Started

To get a local copy up and running follow these simple steps.

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/stern9/stern9.dev.git  or
   git clone git@github.com:stern9/stern9.dev.git
   ```
2. Install NPM packages
   ```sh
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in the API keys (each variable is described there)
4. Run dev server at localhost:3000
   ```sh
   npm run dev
   ```

## Writing blog posts

Posts are Markdown files in `content/blog/`. The file name is the URL slug:
`content/blog/my-first-post.md` → `/blog/my-first-post`.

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

- Supports GitHub-flavored Markdown (tables, task lists, strikethrough), heading anchors
  and syntax-highlighted code blocks (` ```js title="file.js" {2} ` for a title and highlighted lines).
- Put images in `public/blog/<slug>/` and reference them as `/blog/<slug>/image.png`.
- See `content/blog/markdown-style-guide.md` (a draft) for every supported feature.
- Posts are rendered at build time, so run `npm run build` and restart after adding one.
  The build also renders each post's link-preview card into `public/og/blog/<slug>.png`
  (`scripts/generate-og-images.mts`, run as `prebuild`; not run by `npm run dev`).
- RSS feed at `/rss.xml`, sitemap at `/sitemap.xml`.

## Acknowledgements

- [Spotify API](https://developer.spotify.com/documentation/web-api/)
- [Resend](https://resend.com/)
- [react-icons](https://react-icons.github.io/react-icons/)
- [heroicons](https://heroicons.dev/)
- [next-themes](https://github.com/pacocoursey/next-themes)
- [leerob](https://leerob.io/blog)
