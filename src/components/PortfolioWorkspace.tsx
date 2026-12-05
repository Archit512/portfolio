"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useKeyboardNavigation } from "@/hooks/useKeyboardNavigation";
import type { SyncMeta, UnifiedProject } from "@/lib/schemas";
import { formatDateTimeUtc } from "@/lib/utils";
import { PortfolioChat } from "./PortfolioChat";
import { ProjectDrawer } from "./ProjectDrawer";
import { ProjectFilters } from "./ProjectFilters";
import { ProjectsTable, type SortKey, type SortState } from "./ProjectsTable";

interface PortfolioWorkspaceProps {
  projects: UnifiedProject[];
  bodies: Record<string, ReactNode>;
  syncMeta: SyncMeta;
}

function toggle<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-strong bg-elevated px-1 py-px font-mono text-[11px] text-fg-2">
      {children}
    </kbd>
  );
}

export function PortfolioWorkspace({ projects, bodies, syncMeta }: PortfolioWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [domains, setDomains] = useState<ReadonlySet<string>>(new Set());
  const [years, setYears] = useState<ReadonlySet<number>>(new Set());
  const [stacks, setStacks] = useState<ReadonlySet<string>>(new Set());
  const [sort, setSort] = useState<SortState | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const allDomains = useMemo(
    () => Array.from(new Set(projects.map((p) => p.domain))).sort((a, b) => a.localeCompare(b)),
    [projects],
  );
  const allYears = useMemo(
    () => Array.from(new Set(projects.map((p) => p.year))).sort((a, b) => b - a),
    [projects],
  );
  const allStacks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) for (const s of p.stack) counts.set(s, (counts.get(s) ?? 0) + 1);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([s]) => s);
  }, [projects]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = projects.filter((p) => {
      if (domains.size > 0 && !domains.has(p.domain)) return false;
      if (years.size > 0 && !years.has(p.year)) return false;
      if (stacks.size > 0 && !p.stack.some((s) => stacks.has(s))) return false;
      if (!q) return true;
      const haystack = [p.title, p.summary, p.domain, p.highlight, ...p.stack]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
    if (!sort) return filtered;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort.key === "year") return (a.year - b.year) * dir;
      return a[sort.key].localeCompare(b[sort.key]) * dir;
    });
  }, [projects, query, domains, years, stacks, sort]);

  const hasActiveFilters =
    query.trim() !== "" || domains.size > 0 || years.size > 0 || stacks.size > 0;
  const safeActive = activeIndex < visible.length ? activeIndex : -1;

  // ---- URL sync (?project=<slug>) ----
  const selectedSlug = searchParams.get("project");
  const selected = useMemo(
    () => projects.find((p) => p.slug === selectedSlug) ?? null,
    [projects, selectedSlug],
  );
  const selectedIndex = selected ? visible.findIndex((p) => p.slug === selected.slug) : -1;

  const openProject = useCallback(
    (slug: string) => {
      router.replace(`${pathname}?project=${encodeURIComponent(slug)}`, { scroll: false });
    },
    [router, pathname],
  );
  const closeProject = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  const goTo = useCallback(
    (index: number) => {
      const target = visible[index];
      if (!target) return;
      setActiveIndex(index);
      openProject(target.slug);
    },
    [visible, openProject],
  );

  const hasPrev = selected !== null && selectedIndex > 0;
  const hasNext =
    selected !== null &&
    (selectedIndex === -1 ? visible.length > 0 : selectedIndex < visible.length - 1);
  const onPrev = useCallback(() => {
    if (hasPrev) goTo(selectedIndex - 1);
  }, [hasPrev, goTo, selectedIndex]);
  const onNext = useCallback(() => {
    if (hasNext) goTo(selectedIndex === -1 ? 0 : selectedIndex + 1);
  }, [hasNext, goTo, selectedIndex]);

  function clearAll() {
    setQuery("");
    setDomains(new Set());
    setYears(new Set());
    setStacks(new Set());
    setActiveIndex(-1);
  }

  function onSort(key: SortKey) {
    setSort((cur) => {
      if (!cur || cur.key !== key) return { key, dir: "asc" };
      if (cur.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  useKeyboardNavigation({
    searchRef,
    rowCount: visible.length,
    activeIndex: safeActive,
    drawerOpen: selected !== null,
    onActiveIndexChange: setActiveIndex,
    onOpenActive: () => {
      const p = visible[safeActive];
      if (p) openProject(p.slug);
    },
    onPrev,
    onNext,
    onEscapeSearch: () => {
      setQuery("");
      searchRef.current?.blur();
    },
  });

  return (
    <>
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <ProjectFilters
          searchRef={searchRef}
          query={query}
          onQueryChange={(v) => {
            setQuery(v);
            setActiveIndex(-1);
          }}
          domains={allDomains}
          years={allYears}
          stacks={allStacks}
          selectedDomains={domains}
          selectedYears={years}
          selectedStacks={stacks}
          onToggleDomain={(v) => setDomains((s) => toggle(s, v))}
          onToggleYear={(v) => setYears((s) => toggle(s, v))}
          onToggleStack={(v) => setStacks((s) => toggle(s, v))}
          shown={visible.length}
          total={projects.length}
          hasActiveFilters={hasActiveFilters}
          onClear={clearAll}
        />
        <ProjectsTable
          projects={visible}
          activeIndex={safeActive}
          sort={sort}
          onSort={onSort}
          onActivate={setActiveIndex}
          onOpen={openProject}
          onReset={clearAll}
        />
      </main>

      <footer className="border-t border-subtle">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 font-mono text-xs text-fg-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Key>⌘K</Key> Search · <Key>↑↓</Key> Navigate · <Key>Enter</Key> Open ·{" "}
            <Key>[</Key> <Key>]</Key> Prev/Next · <Key>Esc</Key> Close
          </p>
          <p className="tabular-nums">
            GitHub sync:{" "}
            <span className={syncMeta.status === "live" ? "text-accent" : "text-fg-2"}>
              {syncMeta.status}
            </span>{" "}
            · {syncMeta.githubSyncedCount} synced · {syncMeta.localOverrideCount} write-ups · built{" "}
            {formatDateTimeUtc(syncMeta.syncedAt)}
          </p>
        </div>
      </footer>

      <ProjectDrawer
        project={selected}
        body={selected ? bodies[selected.slug] : null}
        hasPrev={hasPrev}
        hasNext={hasNext}
        onPrev={onPrev}
        onNext={onNext}
        onClose={closeProject}
      />
      <PortfolioChat projects={projects} />
    </>
  );
}
