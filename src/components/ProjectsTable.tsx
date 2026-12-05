"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileText,
  Github,
  Globe,
} from "lucide-react";
import { useEffect, type MouseEvent } from "react";
import type { UnifiedProject } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export type SortKey = "title" | "domain" | "year";
export interface SortState {
  key: SortKey;
  dir: "asc" | "desc";
}

interface ProjectsTableProps {
  projects: UnifiedProject[];
  activeIndex: number;
  sort: SortState | null;
  onSort: (key: SortKey) => void;
  onActivate: (index: number) => void;
  onOpen: (slug: string) => void;
  onReset: () => void;
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState | null;
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = sort?.key === sortKey;
  const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : "none";
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={cn("px-4 py-2.5 font-medium", align === "right" ? "text-right" : "text-left")}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex items-center gap-1 font-mono text-xs transition-colors hover:text-fg",
          active ? "text-fg" : "text-fg-muted",
        )}
      >
        {label}
        <Icon className="h-3 w-3" aria-hidden />
      </button>
    </th>
  );
}

function stop(e: MouseEvent) {
  e.stopPropagation();
}

function IconLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      onClick={stop}
      className="inline-flex h-7 w-7 items-center justify-center rounded border border-transparent text-fg-2 transition-colors hover:border-subtle hover:bg-surface hover:text-fg"
    >
      {children}
    </a>
  );
}

export function ProjectsTable({
  projects,
  activeIndex,
  sort,
  onSort,
  onActivate,
  onOpen,
  onReset,
}: ProjectsTableProps) {
  useEffect(() => {
    if (activeIndex < 0) return;
    document
      .querySelector(`[data-row-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (projects.length === 0) {
    return (
      <div className="rounded-md border border-subtle bg-surface px-6 py-16 text-center">
        <p className="text-sm text-fg">No projects match your filters.</p>
        <p className="mt-1 text-sm text-fg-muted">Try a different search term or remove a filter.</p>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 rounded-md border border-strong px-3 py-1.5 font-mono text-xs text-fg transition-colors hover:bg-elevated"
        >
          Reset all filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-subtle bg-surface">
      <table className="w-full min-w-[920px] border-collapse text-sm">
        <caption className="sr-only">Engineering projects</caption>
        <thead className="border-b border-subtle bg-elevated">
          <tr>
            <SortHeader label="Project" sortKey="title" sort={sort} onSort={onSort} />
            <SortHeader label="Domain" sortKey="domain" sort={sort} onSort={onSort} />
            <th scope="col" className="px-4 py-2.5 text-left font-mono text-xs font-medium text-fg-muted">
              Tech Stack
            </th>
            <th scope="col" className="px-4 py-2.5 text-left font-mono text-xs font-medium text-fg-muted">
              Key Highlight
            </th>
            <SortHeader label="Year" sortKey="year" sort={sort} onSort={onSort} align="right" />
            <th scope="col" className="px-4 py-2.5 text-left font-mono text-xs font-medium text-fg-muted">
              Links
            </th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p, i) => {
            const active = i === activeIndex;
            const extra = p.stack.slice(3);
            return (
              <tr
                key={p.slug}
                data-row-index={i}
                tabIndex={0}
                aria-label={`Open ${p.title}`}
                onClick={() => onOpen(p.slug)}
                onFocus={() => onActivate(i)}
                className={cn(
                  "cursor-pointer border-b border-subtle last:border-b-0 transition-colors",
                  active ? "bg-elevated" : "hover:bg-elevated/60",
                )}
              >
                <td
                  className={cn(
                    "max-w-[320px] border-l-2 px-4 py-3 align-top",
                    active ? "border-[var(--accent)]" : "border-transparent",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-fg">{p.title}</span>
                    <span className="shrink-0 rounded border border-subtle px-1 py-px font-mono text-[10px] text-fg-muted">
                      {p.hasLocalOverride ? "Write-up" : "GitHub"}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-fg-muted" title={p.summary}>
                    {p.summary}
                  </p>
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="whitespace-nowrap rounded border border-subtle bg-elevated px-1.5 py-0.5 font-mono text-xs text-fg-2">
                    {p.domain}
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    {p.stack.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className="whitespace-nowrap rounded border border-subtle px-1.5 py-0.5 font-mono text-[11px] text-fg-2"
                      >
                        {s}
                      </span>
                    ))}
                    {extra.length > 0 && (
                      <span
                        title={extra.join(", ")}
                        className="font-mono text-[11px] tabular-nums text-fg-muted"
                      >
                        +{extra.length}
                      </span>
                    )}
                  </div>
                </td>
                <td className="max-w-[260px] px-4 py-3 align-top">
                  <p className="truncate text-xs text-fg-2" title={p.highlight}>
                    {p.highlight}
                  </p>
                </td>
                <td className="px-4 py-3 text-right align-top font-mono text-xs tabular-nums text-fg-2">
                  {p.year}
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-0.5">
                    {p.repoUrl && (
                      <IconLink href={p.repoUrl} label={`${p.title} on GitHub`}>
                        <Github className="h-4 w-4" aria-hidden />
                      </IconLink>
                    )}
                    {p.liveUrl && (
                      <IconLink href={p.liveUrl} label={`${p.title} live demo`}>
                        <Globe className="h-4 w-4" aria-hidden />
                      </IconLink>
                    )}
                    {p.paperUrl && (
                      <IconLink href={p.paperUrl} label={`${p.title} paper`}>
                        <FileText className="h-4 w-4" aria-hidden />
                      </IconLink>
                    )}
                    <span className="ml-1.5 whitespace-nowrap font-mono text-xs text-accent">
                      Details →
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
