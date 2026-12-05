"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

interface ProjectFiltersProps {
  searchRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  domains: string[];
  years: number[];
  stacks: string[];
  selectedDomains: ReadonlySet<string>;
  selectedYears: ReadonlySet<number>;
  selectedStacks: ReadonlySet<string>;
  onToggleDomain: (value: string) => void;
  onToggleYear: (value: number) => void;
  onToggleStack: (value: string) => void;
  shown: number;
  total: number;
  hasActiveFilters: boolean;
  onClear: () => void;
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-md border px-2 py-1 font-mono text-xs transition-colors",
        active
          ? "border-accent bg-accent-muted text-accent"
          : "border-subtle text-fg-2 hover:border-strong hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

export function ProjectFilters(props: ProjectFiltersProps) {
  const {
    searchRef,
    query,
    onQueryChange,
    domains,
    years,
    stacks,
    selectedDomains,
    selectedYears,
    selectedStacks,
    onToggleDomain,
    onToggleYear,
    onToggleStack,
    shown,
    total,
    hasActiveFilters,
    onClear,
  } = props;
  const [stackOpen, setStackOpen] = useState(false);

  return (
    <section aria-label="Search and filter projects" className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
          aria-hidden
        />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search title, domain, stack, highlight…"
          aria-label="Search projects"
          className="h-10 w-full rounded-md border border-subtle bg-surface pl-9 pr-16 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-strong bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-fg-muted">
          ⌘K
        </kbd>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by domain">
          <span className="mr-1 font-mono text-xs text-fg-muted">Domain</span>
          {domains.map((d) => (
            <Pill key={d} active={selectedDomains.has(d)} onClick={() => onToggleDomain(d)}>
              {d}
            </Pill>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by year">
          <span className="mr-1 font-mono text-xs text-fg-muted">Year</span>
          {years.map((y) => (
            <Pill key={y} active={selectedYears.has(y)} onClick={() => onToggleYear(y)}>
              <span className="tabular-nums">{y}</span>
            </Pill>
          ))}
        </div>
        <button
          type="button"
          aria-expanded={stackOpen}
          aria-controls="stack-filter"
          onClick={() => setStackOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-subtle px-2 py-1 font-mono text-xs text-fg-2 transition-colors hover:border-strong hover:text-fg"
        >
          Tech stack
          {selectedStacks.size > 0 && (
            <span className="tabular-nums text-accent">({selectedStacks.size})</span>
          )}
          <ChevronDown
            className={cn("h-3.5 w-3.5 transition-transform", stackOpen && "rotate-180")}
            aria-hidden
          />
        </button>
      </div>

      {stackOpen && (
        <div
          id="stack-filter"
          role="group"
          aria-label="Filter by tech stack"
          className="flex flex-wrap gap-1.5 rounded-md border border-subtle bg-surface p-3"
        >
          {stacks.map((s) => (
            <Pill key={s} active={selectedStacks.has(s)} onClick={() => onToggleStack(s)}>
              {s}
            </Pill>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between font-mono text-xs text-fg-muted" aria-live="polite">
        <span>
          Showing <span className="tabular-nums text-fg">{shown}</span> of{" "}
          <span className="tabular-nums">{total}</span> projects
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-accent hover:bg-accent-muted"
          >
            <X className="h-3 w-3" aria-hidden />
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
