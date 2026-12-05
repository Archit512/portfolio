"use client";

import { useEffect, useRef, type RefObject } from "react";

interface KeyboardNavigationOptions {
  searchRef: RefObject<HTMLInputElement | null>;
  rowCount: number;
  activeIndex: number;
  drawerOpen: boolean;
  onActiveIndexChange: (index: number) => void;
  onOpenActive: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEscapeSearch: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("a, button, input, textarea, select"));
}

export function useKeyboardNavigation(options: KeyboardNavigationOptions) {
  const latest = useRef(options);

  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const o = latest.current;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        o.searchRef.current?.focus();
        o.searchRef.current?.select();
        return;
      }

      if (e.key === "Escape") {
        if (o.drawerOpen) return; // Radix Dialog closes itself
        if (document.activeElement === o.searchRef.current) {
          o.onEscapeSearch();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      if (o.drawerOpen) {
        if (e.key === "[") {
          e.preventDefault();
          o.onPrev();
        } else if (e.key === "]") {
          e.preventDefault();
          o.onNext();
        }
        return;
      }

      if (o.rowCount === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        o.onActiveIndexChange(
          o.activeIndex < 0 ? 0 : Math.min(o.activeIndex + 1, o.rowCount - 1),
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        o.onActiveIndexChange(
          o.activeIndex < 0 ? 0 : Math.max(o.activeIndex - 1, 0),
        );
      } else if (e.key === "Enter") {
        if (o.activeIndex >= 0 && !isInteractiveTarget(e.target)) {
          e.preventDefault();
          o.onOpenActive();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
