// Server-only: read-only site lookup tools for Doofus.
// Relative imports keep the ".ts" extension so plain Node (type stripping) can
// load this module directly for scripts/eval-doofus.mts.
import type Anthropic from "@anthropic-ai/sdk";
import { getAllPosts } from "./post-meta.ts";
import { personalProducts, productWork, projects } from "./projects.ts";

const MAX_MATCHES = 3;
const MAX_QUERY_CHARS = 200;

export const DOOFUS_TOOLS: Anthropic.Tool[] = [
  {
    name: "search_posts",
    description:
      "Search Avram's published blog posts by topic, title, tag, or slug. Returns up to 3 matching posts with their path (/blog/<slug>), date, and description.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Search keywords (topic, technology, title words, or empty string for the latest posts).",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_project",
    description:
      "Look up Avram's open-source projects, personal software, and product-team work by title, client, description, or tech stack. Returns up to 3 matches.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Project name, client, technology, or topic to look up (or empty string for featured projects).",
        },
      },
      required: ["query"],
    },
  },
];

type PostSearchResult = {
  title: string;
  slug: string;
  path: string;
  date: string;
  description: string;
};

type ProjectSearchResult = {
  title: string;
  client?: string;
  group: string;
  periodOrYear: string;
  path: "/portfolio";
  url: string | null;
  description: string;
  stack: string[];
};

type IndexedProject = Omit<ProjectSearchResult, "client"> & {
  client: string;
};

function parseQuery(rawInput: unknown): string {
  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return "";
  }
  const value = (rawInput as Record<string, unknown>).query;
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_QUERY_CHARS);
}

function tokenize(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .split(/[\s,./:;_-]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0),
    ),
  );
}

function scoreFields(
  query: string,
  terms: string[],
  fields: Array<{ text: string; weight: number }>,
): number {
  const lowerQuery = query.toLowerCase();
  let score = 0;

  for (const { text, weight } of fields) {
    if (!text) continue;
    const lower = text.toLowerCase();
    if (lowerQuery && lower.includes(lowerQuery)) {
      score += weight * 3;
    }
    for (const term of terms) {
      if (lower.includes(term)) {
        score += weight;
      }
    }
  }
  return score;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + "…";
}

function searchPosts(query: string): {
  result: PostSearchResult[];
  summary: string;
} {
  const published = getAllPosts().filter((post) => !post.draft);
  const terms = tokenize(query);

  const selected = !query
    ? published.slice(0, MAX_MATCHES)
    : published
        .map((post, index) => ({
          post,
          index,
          score: scoreFields(query, terms, [
            { text: post.title, weight: 4 },
            { text: post.slug, weight: 4 },
            { text: post.tags.join(" "), weight: 3 },
            { text: post.description, weight: 2 },
          ]),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, MAX_MATCHES)
        .map((entry) => entry.post);

  const result: PostSearchResult[] = selected.map((post) => ({
    title: post.title,
    slug: post.slug,
    path: `/blog/${post.slug}`,
    date: post.date,
    description: post.description,
  }));

  if (result.length === 0) {
    return {
      result,
      summary: `No published posts matched "${clip(query, 50)}"`,
    };
  }
  const titles = clip(result.map((p) => p.title).join(", "), 110);
  const label = !query
    ? `Latest ${result.length} post${result.length === 1 ? "" : "s"}`
    : `Found ${result.length} post${result.length === 1 ? "" : "s"}`;
  return { result, summary: `${label}: ${titles}` };
}

function allProjects(): IndexedProject[] {
  const fromProjects: IndexedProject[] = projects.map((p) => ({
    title: p.title,
    group: p.group,
    periodOrYear: String(p.year),
    path: "/portfolio",
    url: p.previewURL ?? p.codeURL,
    description: p.description,
    stack: p.stack ?? [],
    client: "",
  }));

  const fromPersonal: IndexedProject[] = personalProducts.map((p) => ({
    title: p.title,
    group: "personal",
    periodOrYear: p.period,
    path: "/portfolio",
    url: p.caseStudy?.href ?? null,
    description: p.description,
    stack: p.stack,
    client: p.client,
  }));

  const fromProductWork: IndexedProject[] = productWork.map((p) => ({
    title: p.title,
    group: "product",
    periodOrYear: p.period,
    path: "/portfolio",
    url: p.caseStudy?.href ?? null,
    description: p.description,
    stack: p.stack,
    client: p.client,
  }));

  return [...fromProjects, ...fromPersonal, ...fromProductWork];
}

function getProject(query: string): {
  result: ProjectSearchResult[];
  summary: string;
} {
  const items = allProjects();
  const terms = tokenize(query);

  const selected = !query
    ? items.slice(0, MAX_MATCHES)
    : items
        .map((item, index) => ({
          item,
          index,
          score: scoreFields(query, terms, [
            { text: item.title, weight: 4 },
            { text: item.client, weight: 4 },
            { text: item.stack.join(" "), weight: 3 },
            { text: item.description, weight: 2 },
          ]),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, MAX_MATCHES)
        .map((entry) => entry.item);

  const result: ProjectSearchResult[] = selected.map(({ client, ...rest }) =>
    client ? { ...rest, client } : rest,
  );

  if (result.length === 0) {
    return {
      result,
      summary: `No projects matched "${clip(query, 50)}"`,
    };
  }
  const titles = clip(result.map((p) => p.title).join(", "), 110);
  const label = !query
    ? `Featured ${result.length} project${result.length === 1 ? "" : "s"}`
    : `Found ${result.length} project${result.length === 1 ? "" : "s"}`;
  return { result, summary: `${label}: ${titles}` };
}

export function runDoofusTool(
  name: string,
  rawInput: unknown,
): { result: unknown; summary: string } {
  const query = parseQuery(rawInput);

  switch (name) {
    case "search_posts":
      return searchPosts(query);
    case "get_project":
      return getProject(query);
    default:
      return {
        result: { error: "Unknown tool." },
        summary: `Unknown tool: ${clip(String(name), 40)}`,
      };
  }
}
