import { z } from "zod";

export const GitHubRepoSchema = z.object({
  id: z.number(),
  name: z.string(),
  full_name: z.string(),
  html_url: z.string().url(),
  description: z.string().nullable(),
  homepage: z.string().nullable(),
  topics: z.array(z.string()).default([]),
  language: z.string().nullable(),
  stargazers_count: z.number(),
  forks_count: z.number(),
  archived: z.boolean(),
  fork: z.boolean(),
  private: z.boolean().optional(),
  created_at: z.string(),
  pushed_at: z.string().nullable(),
  default_branch: z.string(),
});
export type GitHubRepo = z.infer<typeof GitHubRepoSchema>;

export const PROJECT_STATUSES = [
  "Active",
  "Completed",
  "Research",
  "Archived",
] as const;
export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ProjectOverrideFrontmatterSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be URL-safe (a-z, 0-9, -)")
    .optional(),
  repo: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  domain: z.string().min(1),
  stack: z.array(z.string().min(1)).min(1),
  highlight: z.string().min(1),
  year: z.number().int().min(1990).max(2100),
  status: ProjectStatusSchema.default("Completed"),
  featured: z.boolean().default(false),
  order: z.number().optional(),
  repoUrl: z.string().url().optional(),
  liveUrl: z.string().url().optional(),
  paperUrl: z.string().url().optional(),
  /** Optional storytelling extras for the homepage and project page. */
  storyTitle: z.string().min(1).optional(),
  tagline: z.string().min(1).optional(),
  stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
});
export type ProjectOverrideFrontmatter = z.infer<
  typeof ProjectOverrideFrontmatterSchema
>;

export const UnifiedProjectSchema = z.object({
  slug: z.string(),
  repo: z.string(),
  title: z.string(),
  summary: z.string(),
  domain: z.string(),
  stack: z.array(z.string()),
  highlight: z.string(),
  year: z.number(),
  status: ProjectStatusSchema,
  featured: z.boolean(),
  order: z.number().nullable(),
  repoUrl: z.string().nullable(),
  liveUrl: z.string().nullable(),
  paperUrl: z.string().nullable(),
  source: z.enum(["merged", "github", "local"]),
  hasLocalOverride: z.boolean(),
  stars: z.number().nullable(),
  lastUpdated: z.string(),
  mdxSource: z.string(),
  /** "md" for GitHub READMEs, whose raw HTML is not valid MDX. */
  bodyFormat: z.enum(["md", "mdx"]),
  storyTitle: z.string().nullable(),
  tagline: z.string().nullable(),
  stats: z.array(z.object({ value: z.string(), label: z.string() })),
});
export type UnifiedProject = z.infer<typeof UnifiedProjectSchema>;

export interface SyncMeta {
  githubSyncedCount: number;
  localOverrideCount: number;
  status: "live" | "fallback";
  syncedAt: string;
}

export interface LoadedProjects {
  projects: UnifiedProject[];
  syncMeta: SyncMeta;
}
