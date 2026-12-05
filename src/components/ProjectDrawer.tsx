"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Github,
  Globe,
  Star,
  X,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { UnifiedProject } from "@/lib/schemas";
import { cn, formatDate } from "@/lib/utils";

interface ProjectDrawerProps {
  project: UnifiedProject | null;
  body: ReactNode;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

const actionClass =
  "inline-flex h-8 items-center gap-1.5 rounded-md border border-strong px-2.5 text-xs text-fg transition-colors hover:bg-elevated";
const stepClass =
  "inline-flex h-7 w-7 items-center justify-center rounded border border-subtle text-fg-2 transition-colors hover:bg-elevated hover:text-fg disabled:pointer-events-none disabled:opacity-40";

export function ProjectDrawer({
  project,
  body,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
}: ProjectDrawerProps) {
  const [copied, setCopied] = useState(false);

  // Keep the last project mounted so the close animation has content to show.
  const last = useRef<{ project: UnifiedProject; body: ReactNode } | null>(null);
  if (project) last.current = { project, body };
  const shown = project ? { project, body } : last.current;

  async function copyLink(slug: string) {
    const url = `${window.location.origin}${window.location.pathname}?project=${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog.Root open={project !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className="fixed right-0 top-0 z-50 flex h-full w-full flex-col border-l border-strong bg-surface focus:outline-none data-[state=closed]:animate-slide-out data-[state=open]:animate-slide-in sm:max-w-2xl lg:max-w-3xl"
        >
          {shown && (
            <>
              <header className="shrink-0 border-b border-subtle bg-surface px-5 pb-4 pt-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-fg-muted">
                    <span className="rounded border border-subtle bg-elevated px-1.5 py-0.5 text-fg-2">
                      {shown.project.domain}
                    </span>
                    <span className="rounded border border-subtle px-1.5 py-0.5">
                      {shown.project.status}
                    </span>
                    <span className="tabular-nums">{shown.project.year}</span>
                    <span>
                      {shown.project.hasLocalOverride
                        ? "Local Technical Write-up"
                        : "Synced from GitHub README"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={onPrev} disabled={!hasPrev} aria-label="Previous project" title="Previous ([)" className={stepClass}>
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </button>
                    <button type="button" onClick={onNext} disabled={!hasNext} aria-label="Next project" title="Next (])" className={stepClass}>
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </button>
                    <Dialog.Close
                      aria-label="Close"
                      className="inline-flex h-7 items-center gap-1.5 rounded border border-subtle px-1.5 font-mono text-[11px] text-fg-2 transition-colors hover:bg-elevated hover:text-fg"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                      Esc
                    </Dialog.Close>
                  </div>
                </div>

                <Dialog.Title className="mt-3 text-xl font-semibold tracking-tight text-fg">
                  {shown.project.title}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-fg-2">
                  {shown.project.summary}
                </Dialog.Description>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {shown.project.repoUrl && (
                    <a href={shown.project.repoUrl} target="_blank" rel="noopener noreferrer" className={actionClass}>
                      <Github className="h-3.5 w-3.5" aria-hidden />
                      View on GitHub
                    </a>
                  )}
                  {shown.project.liveUrl && (
                    <a href={shown.project.liveUrl} target="_blank" rel="noopener noreferrer" className={actionClass}>
                      <Globe className="h-3.5 w-3.5" aria-hidden />
                      Live Demo
                    </a>
                  )}
                  {shown.project.paperUrl && (
                    <a href={shown.project.paperUrl} target="_blank" rel="noopener noreferrer" className={actionClass}>
                      <FileText className="h-3.5 w-3.5" aria-hidden />
                      Paper
                    </a>
                  )}
                  <button type="button" onClick={() => copyLink(shown.project.slug)} className={actionClass}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-accent" aria-hidden />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden />
                    )}
                    <span aria-live="polite">{copied ? "Copied" : "Copy Link"}</span>
                  </button>
                </div>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <section aria-label="Project metadata" className="space-y-4 border-b border-subtle px-5 py-5 sm:px-6">
                  <div className="flex flex-wrap gap-1.5">
                    {shown.project.stack.map((s) => (
                      <span key={s} className="rounded border border-subtle bg-elevated px-1.5 py-0.5 font-mono text-xs text-fg-2">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-fg-muted">
                    {shown.project.stars !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5" aria-hidden />
                        <span className="tabular-nums text-fg-2">{shown.project.stars}</span> stars
                      </span>
                    )}
                    <span>
                      Updated{" "}
                      <span className="tabular-nums text-fg-2">{formatDate(shown.project.lastUpdated)}</span>
                    </span>
                  </div>
                  <div className={cn("rounded-md border border-strong border-l-2 border-l-[var(--accent)] bg-elevated px-3 py-2.5")}>
                    <p className="font-mono text-[11px] text-fg-muted">Key Highlight</p>
                    <p className="mt-0.5 text-sm text-fg">{shown.project.highlight}</p>
                  </div>
                </section>

                <article className="px-5 py-6 sm:px-6">{shown.body}</article>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
