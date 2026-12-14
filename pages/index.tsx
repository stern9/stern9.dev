import Image from "next/image";
import Link from "next/link";
import { HiArrowRight, HiArrowUpRight } from "react-icons/hi2";
import Layout from "../components/Layout";
import CoverArt from "../components/CoverArt";
import Seo from "../components/Seo";
import PostList from "../components/PostList";
import Projects from "../components/Projects";
import { getAllPosts, type PostMeta } from "../lib/posts";
import { getCoverCode } from "../lib/cover";
import { site } from "../lib/site";

const SectionHeader = ({
  title,
  href,
  cta,
}: {
  title: string;
  href: string;
  cta: string;
}) => (
  <div className="mb-4 flex items-baseline justify-between">
    <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
      {title}
    </h2>
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
    >
      {cta} <HiArrowRight className="h-3.5 w-3.5" />
    </Link>
  </div>
);

export default function Home({
  posts,
  coverCode,
}: {
  posts: PostMeta[];
  coverCode: string[];
}) {
  return (
    <Layout cover={<CoverArt code={coverCode} />}>
      <Seo />
      <section>
        <p className="font-mono text-sm text-accent dark:text-accent-light">
          Senior Full Stack Engineer · {site.location}
        </p>
        <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl sm:leading-none">
          I build software with AI agents{" "}
          <span className="block text-zinc-500 dark:text-zinc-400">
            and verify what they build.
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-700 dark:text-zinc-300">
          I start with the problem: read the existing code, write a brief, and
          run agents in parallel while the compiler, tests, and my own review
          decide when it&apos;s done. Behind that workflow are 10+ years of
          software engineering in TypeScript, React, Next.js, and Node.js —
          across Stripe payments, OAuth 2.0 single sign-on, and production
          releases.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={site.resume}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Résumé <HiArrowRight className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/contact"
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Get in touch
          </Link>
          <Link
            href="/blog"
            className="px-2 py-2 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Read the blog
          </Link>
        </div>
        <p className="mt-6 font-mono text-xs text-zinc-500 dark:text-zinc-400">
          Gorilla Logic · Panasonic Well · Cyngn · The Pro&apos;s Closet · HIMSS
          · Prodigious / Publicis (Amex, PlayStation, Delta)
        </p>
        <div className="mt-4">
          <a
            href={site.certification.verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50/80 py-1 pl-1.5 pr-3 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
          >
            <Image
              src={site.certification.badge}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
            <span>{site.certification.name}</span>
            <HiArrowUpRight className="h-3.5 w-3.5 text-zinc-400" />
          </a>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="mt-20">
          <SectionHeader title="Recent writing" href="/blog" cta="All posts" />
          <PostList posts={posts} />
        </section>
      )}

      <section className="mt-20">
        <SectionHeader
          title="Selected projects"
          href="/portfolio"
          cta="All projects"
        />
        <Projects limit={2} />
      </section>
    </Layout>
  );
}

export async function getStaticProps() {
  return {
    props: {
      posts: getAllPosts().slice(0, 3),
      coverCode: await getCoverCode(),
    },
  };
}
