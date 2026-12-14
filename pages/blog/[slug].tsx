import { Fragment, type ComponentType } from "react";
import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import { HiArrowLeft } from "react-icons/hi";
import Layout from "../../components/Layout";
import Seo, { ogImageUrl } from "../../components/Seo";
import { DraftBadge } from "../../components/PostList";
import PdfLayerDemo from "../../components/PdfLayerDemo";
import DriftRadarDemo from "../../components/DriftRadarDemo";
import BlindQaDiagram from "../../components/BlindQaDiagram";
import {
  getAllPosts,
  getPostBySlug,
  type Post as PostData,
  type PostMeta,
} from "../../lib/posts";
import { formatDate } from "../../lib/format";

const WIDGET_TOKEN = /<p>:::([a-z0-9-]+):::<\/p>/g;

const EMBEDDED_WIDGETS: Record<string, ComponentType> = {
  "pdf-layer-demo": PdfLayerDemo,
  "drift-radar-demo": DriftRadarDemo,
  "blind-qa-diagram": BlindQaDiagram,
};

type PostSegment =
  | { kind: "html"; html: string }
  | { kind: "widget"; name: string };

function splitPostHtml(html: string): PostSegment[] {
  const segments: PostSegment[] = [];
  let cursor = 0;

  for (const match of html.matchAll(WIDGET_TOKEN)) {
    const index = match.index ?? 0;
    const name = match[1];
    if (!EMBEDDED_WIDGETS[name]) continue;

    if (index > cursor) {
      segments.push({ kind: "html", html: html.slice(cursor, index) });
    }
    segments.push({ kind: "widget", name });
    cursor = index + match[0].length;
  }

  if (cursor < html.length) {
    segments.push({ kind: "html", html: html.slice(cursor) });
  }

  return segments;
}

type PostLink = Pick<PostMeta, "slug" | "title">;

type Props = {
  post: PostData;
  newer: PostLink | null;
  older: PostLink | null;
};

export default function Post({ post, newer, older }: Props) {
  return (
    <Layout>
      <Seo
        title={post.title}
        description={post.description || undefined}
        type="article"
        date={post.date}
        image={ogImageUrl(post.slug)}
        author="Avram Stern"
      />
      <article>
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <HiArrowLeft className="h-3.5 w-3.5" /> All posts
        </Link>

        <header className="mb-10 mt-8">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl sm:leading-10">
            {post.title}
            {post.draft && <DraftBadge />}
          </h1>
          <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden> · </span>
            {post.readingTime} min read
          </p>
          {post.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </header>

        <PostBody html={post.html} />
      </article>

      {(newer || older) && (
        <nav
          aria-label="More posts"
          className="mt-16 grid gap-4 border-t border-zinc-200 pt-8 sm:grid-cols-2 dark:border-zinc-800"
        >
          {older ? <PostNavLink post={older} label="Previous" /> : <span />}
          {newer && <PostNavLink post={newer} label="Next" alignRight />}
        </nav>
      )}
    </Layout>
  );
}

const PostBody = ({ html }: { html: string }) => {
  const segments = splitPostHtml(html);
  const proseClass =
    "prose prose-zinc max-w-none dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-img:rounded-xl sm:prose-lg";

  if (segments.length === 1 && segments[0].kind === "html") {
    return (
      <div
        className={proseClass}
        dangerouslySetInnerHTML={{ __html: segments[0].html }}
      />
    );
  }

  return (
    <div className={proseClass}>
      {segments.map((segment, index) => {
        if (segment.kind === "html") {
          return (
            <div
              key={index}
              className="contents"
              dangerouslySetInnerHTML={{ __html: segment.html }}
            />
          );
        }
        const Widget = EMBEDDED_WIDGETS[segment.name];
        return (
          <Fragment key={index}>
            <div className="not-prose my-8">
              <Widget />
            </div>
          </Fragment>
        );
      })}
    </div>
  );
};

const PostNavLink = ({
  post,
  label,
  alignRight,
}: {
  post: PostLink;
  label: string;
  alignRight?: boolean;
}) => (
  <Link
    href={`/blog/${post.slug}`}
    className={`group rounded-lg border border-zinc-200 p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700 ${
      alignRight ? "sm:text-right" : ""
    }`}
  >
    <span className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
      {label}
      <span className="sr-only">: </span>
    </span>
    <span className="mt-1 block font-medium text-zinc-900 group-hover:text-accent dark:text-zinc-100 dark:group-hover:text-accent-light">
      {post.title}
    </span>
  </Link>
);

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: getAllPosts().map((post) => ({ params: { slug: post.slug } })),
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<Props, { slug: string }> = async ({
  params,
}) => {
  const post = params ? await getPostBySlug(params.slug) : null;
  if (!post) return { notFound: true };

  const posts = getAllPosts();
  const index = posts.findIndex((p) => p.slug === post.slug);
  const pick = (p?: PostMeta): PostLink | null =>
    p ? { slug: p.slug, title: p.title } : null;

  return {
    props: {
      post,
      newer: pick(posts[index - 1]),
      older: pick(posts[index + 1]),
    },
  };
};
