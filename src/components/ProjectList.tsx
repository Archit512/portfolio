"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

export interface ProjectListItem {
  slug: string;
  title: string;
  summary: string;
  domain: string;
  stack: string[];
  year: number;
}

export function ProjectList({ projects }: { projects: ProjectListItem[] }) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const domains = useMemo(
    () => Array.from(new Set(projects.map((p) => p.domain))).sort((a, b) => a.localeCompare(b)),
    [projects],
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (domain === null || p.domain === domain) &&
        (!q || [p.title, p.summary, p.domain, p.year, ...p.stack].join(" ").toLowerCase().includes(q)),
    );
  }, [projects, query, domain]);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  /** ↑ ↓ move between the search box and the project links. */
  function onArrow(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = Array.from(listRef.current?.querySelectorAll("a") ?? []);
    if (links.length === 0) return;
    event.preventDefault();
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = current + (event.key === "ArrowDown" ? 1 : -1);
    if (next < 0) searchRef.current?.focus();
    else links[Math.min(next, links.length - 1)]?.focus();
  }

  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-[13px] transition-colors",
      active ? "border-accent text-accent" : "border-subtle text-fg-2 hover:border-strong hover:text-fg",
    );

  return (
    <div className="flex flex-col gap-6" onKeyDown={onArrow}>
      <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filter by domain">
        <button type="button" aria-pressed={domain === null} onClick={() => setDomain(null)} className={chip(domain === null)}>
          all
        </button>
        {domains.map((d) => (
          <button key={d} type="button" aria-pressed={domain === d} onClick={() => setDomain(d)} className={chip(domain === d)}>
            {d.toLowerCase()}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-subtle px-4 py-3 focus-within:border-accent">
        <span aria-hidden className="text-accent">
          &gt;
        </span>
        <span className="sr-only">Search projects</span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && setQuery("")}
          placeholder="search projects (Ctrl+K)"
          className="w-full bg-transparent text-[15px] text-fg placeholder:text-fg-muted focus:outline-none"
        />
      </label>

      <ul ref={listRef} className="flex flex-col gap-3.5">
        {visible.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/projects/${p.slug}/`}
              className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-subtle bg-surface p-5 transition-colors hover:border-accent"
            >
              <span className="w-12 shrink-0 text-sm tabular-nums text-fg-2">{p.year}</span>
              <span className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
                <span className="text-lg font-bold text-fg">{p.title}</span>
                <span className="text-sm text-fg-2">{p.summary}</span>
                <span className="text-[13px] text-accent">{p.stack.join(" · ")}</span>
              </span>
              <span aria-hidden className="text-[13px] text-accent">
                open ↵
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-[13px] text-fg-2" aria-live="polite">
        {visible.length === 0
          ? "No projects match. Try another word or choose “all”."
          : `${visible.length} of ${projects.length} projects · ↑ ↓ to move, Enter to open`}
      </p>
    </div>
  );
}
