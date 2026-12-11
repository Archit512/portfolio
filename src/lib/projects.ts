import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import {
  GitHubRepoSchema,
  ProjectOverrideFrontmatterSchema,
  type GitHubRepo,
  type LoadedProjects,
  type ProjectOverrideFrontmatter,
  type UnifiedProject,
} from "@/lib/schemas";
import { titleCase } from "@/lib/utils";

const CONTENT_DIR = path.join(process.cwd(), "content", "projects");
const REVALIDATE_SECONDS = 3600;

interface LocalOverride {
  fm: ProjectOverrideFrontmatter;
  slug: string;
  body: string;
  mtime: string;
}

function githubHeaders(accept: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token && token.trim().length > 0) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

async function fetchPortfolioRepos(): Promise<{
  repos: GitHubRepo[];
  ok: boolean;
}> {
  const url = `https://api.github.com/users/${encodeURIComponent(
    siteConfig.githubUsername,
  )}/repos?per_page=100&type=owner&sort=pushed`;
  try {
    const res = await fetch(url, {
      headers: githubHeaders("application/vnd.github+json"),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) {
      console.warn(
        `[projects] GitHub repo sync failed: HTTP ${res.status}. Falling back to local overrides.`,
      );
      return { repos: [], ok: false };
    }
    const json: unknown = await res.json();
    const parsed = z.array(GitHubRepoSchema).safeParse(json);
    if (!parsed.success) {
      console.warn(
        `[projects] GitHub response failed validation: ${parsed.error.message}`,
      );
      return { repos: [], ok: false };
    }
    const topic = siteConfig.portfolioTopic.toLowerCase();
    const repos = parsed.data.filter(
      (r) =>
        !r.private &&
        !r.archived &&
        r.topics.some((t) => t.toLowerCase() === topic),
    );
    return { repos, ok: true };
  } catch (error) {
    console.warn("[projects] GitHub repo sync threw:", error);
    return { repos: [], ok: false };
  }
}

async function fetchReadme(repoName: string): Promise<string | null> {
  const url = `https://api.github.com/repos/${encodeURIComponent(
    siteConfig.githubUsername,
  )}/${encodeURIComponent(repoName)}/readme`;
  try {
    const res = await fetch(url, {
      headers: githubHeaders("application/vnd.github.raw+json"),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function loadLocalOverrides(): Promise<LocalOverride[]> {
  let files: string[];
  try {
    files = (await fs.readdir(CONTENT_DIR)).filter((f) => f.endsWith(".mdx"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const overrides: LocalOverride[] = [];
  const seen = new Set<string>();

  for (const file of files.sort()) {
    const fullPath = path.join(CONTENT_DIR, file);
    const [raw, stat] = await Promise.all([
      fs.readFile(fullPath, "utf8"),
      fs.stat(fullPath),
    ]);
    const { data, content } = matter(raw);
    const result = ProjectOverrideFrontmatterSchema.safeParse(data);
    if (!result.success) {
      const issues = result.error.issues
        .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("\n");
      throw new Error(
        `Invalid frontmatter in content/projects/${file}:\n${issues}`,
      );
    }
    const slug = result.data.slug ?? file.replace(/\.mdx$/, "");
    if (seen.has(slug)) {
      throw new Error(
        `Duplicate project slug "${slug}" in content/projects/${file}`,
      );
    }
    seen.add(slug);
    overrides.push({
      fm: result.data,
      slug,
      body: content.trim(),
      mtime: stat.mtime.toISOString(),
    });
  }
  return overrides;
}

function validUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function deriveFromRepo(
  repo: GitHubRepo,
  readme: string | null,
  usedSlugs: Set<string>,
): UnifiedProject {
  const topic = siteConfig.portfolioTopic.toLowerCase();
  const otherTopics = repo.topics.filter((t) => t.toLowerCase() !== topic);
  const domain = otherTopics[0]
    ? titleCase(otherTopics[0])
    : (repo.language ?? "Engineering");
  const stack = Array.from(
    new Set([...(repo.language ? [repo.language] : []), ...otherTopics]),
  );
  const title = titleCase(repo.name);
  const summary = repo.description || "No repository description provided.";
  const highlight =
    repo.stargazers_count > 0
      ? `★ ${repo.stargazers_count} stars${
          repo.language ? ` · Primary: ${repo.language}` : ""
        }`
      : "Public GitHub Repository";

  let slug = repo.name.toLowerCase();
  if (usedSlugs.has(slug)) slug = `${slug}-${repo.id}`;
  usedSlugs.add(slug);

  const pushed = repo.pushed_at ?? repo.created_at;
  const daysSincePush = (Date.now() - new Date(pushed).getTime()) / 86_400_000;

  return {
    slug,
    repo: repo.name,
    title,
    summary,
    domain,
    stack,
    highlight,
    year: new Date(repo.created_at).getUTCFullYear(),
    status: daysSincePush < 180 ? "Active" : "Completed",
    featured: false,
    order: null,
    repoUrl: repo.html_url,
    liveUrl: validUrl(repo.homepage),
    paperUrl: null,
    source: "github",
    hasLocalOverride: false,
    stars: repo.stargazers_count,
    lastUpdated: pushed,
    mdxSource:
      readme && readme.trim().length > 0
        ? readme
        : `# ${title}\n\n${summary}\n\nThis repository has no README yet. Open it on [GitHub](${repo.html_url}).`,
    bodyFormat: "md",
    storyTitle: null,
    tagline: null,
    stats: [],
  };
}

function sortProjects(a: UnifiedProject, b: UnifiedProject): number {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  const ao = a.order ?? Number.POSITIVE_INFINITY;
  const bo = b.order ?? Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao - bo;
  if (a.year !== b.year) return b.year - a.year;
  return a.title.localeCompare(b.title);
}

function storyFields(fm: ProjectOverrideFrontmatter) {
  return {
    storyTitle: fm.storyTitle ?? null,
    tagline: fm.tagline ?? null,
    stats: fm.stats,
  };
}

/** A local write-up wins; otherwise the repo README; otherwise the summary. */
function overrideBody(
  o: LocalOverride,
  readme: string | null,
): Pick<UnifiedProject, "mdxSource" | "bodyFormat"> {
  if (o.body) return { mdxSource: o.body, bodyFormat: "mdx" };
  if (readme?.trim()) return { mdxSource: readme, bodyFormat: "md" };
  return { mdxSource: o.fm.summary, bodyFormat: "md" };
}

async function readProjects(): Promise<LoadedProjects> {
  const [{ repos, ok }, overrides] = await Promise.all([
    fetchPortfolioRepos(),
    loadLocalOverrides(),
  ]);

  const repoByName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const readmes = await Promise.all(repos.map((repo) => fetchReadme(repo.name)));
  const readmeByRepo = new Map(
    repos.map(
      (repo, index) => [repo.name.toLowerCase(), readmes[index] ?? null] as const,
    ),
  );
  const matchedRepoNames = new Set<string>();
  const usedSlugs = new Set(overrides.map((o) => o.slug));
  const projects: UnifiedProject[] = [];

  for (const o of overrides) {
    const repo = repoByName.get(o.fm.repo.toLowerCase());
    if (repo) {
      const readme = readmeByRepo.get(repo.name.toLowerCase());
      matchedRepoNames.add(repo.name.toLowerCase());
      projects.push({
        slug: o.slug,
        repo: repo.name,
        title: o.fm.title,
        summary: o.fm.summary,
        domain: o.fm.domain,
        stack: o.fm.stack,
        highlight: o.fm.highlight,
        year: o.fm.year,
        status: o.fm.status,
        featured: o.fm.featured,
        order: o.fm.order ?? null,
        repoUrl: repo.html_url,
        liveUrl: o.fm.liveUrl ?? validUrl(repo.homepage),
        paperUrl: o.fm.paperUrl ?? null,
        source: "merged",
        hasLocalOverride: o.body.length > 0,
        stars: repo.stargazers_count,
        lastUpdated: repo.pushed_at ?? repo.created_at,
        ...overrideBody(o, readme ?? null),
        ...storyFields(o.fm),
      });
    } else {
      projects.push({
        slug: o.slug,
        repo: o.fm.repo,
        title: o.fm.title,
        summary: o.fm.summary,
        domain: o.fm.domain,
        stack: o.fm.stack,
        highlight: o.fm.highlight,
        year: o.fm.year,
        status: o.fm.status,
        featured: o.fm.featured,
        order: o.fm.order ?? null,
        repoUrl: o.fm.repoUrl ?? null,
        liveUrl: o.fm.liveUrl ?? null,
        paperUrl: o.fm.paperUrl ?? null,
        source: "local",
        hasLocalOverride: true,
        stars: null,
        lastUpdated: o.mtime,
        ...overrideBody(o, o.body ? null : await fetchReadme(o.fm.repo)),
        ...storyFields(o.fm),
      });
    }
  }

  const unmatched = repos.filter(
    (r) => !matchedRepoNames.has(r.name.toLowerCase()),
  );
  unmatched.forEach((repo) => {
    projects.push(
      deriveFromRepo(
        repo,
        readmeByRepo.get(repo.name.toLowerCase()) ?? null,
        usedSlugs,
      ),
    );
  });

  projects.sort(sortProjects);

  return {
    projects,
    syncMeta: {
      githubSyncedCount: repos.length,
      localOverrideCount: overrides.length,
      status: ok ? "live" : "fallback",
      syncedAt: new Date().toISOString(),
    },
  };
}

/** Cached so the layout and every page share one load per build. */
export const loadProjects = cache(readProjects);
