"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState, type ComponentPropsWithoutRef } from "react";

type CodeBlockProps = ComponentPropsWithoutRef<"pre"> & {
  "data-language"?: string;
};

export function CodeBlock({ children, ...props }: CodeBlockProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const language = props["data-language"] ?? "text";

  async function copy() {
    const text = preRef.current?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="not-prose my-6 overflow-hidden rounded-md border border-strong bg-elevated">
      <div className="flex items-center justify-between border-b border-subtle px-3 py-1.5">
        <span className="font-mono text-xs text-fg-muted">{language}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-xs text-fg-2 transition-colors hover:bg-surface hover:text-fg"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-accent" aria-hidden />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre ref={preRef} {...props}>
        {children}
      </pre>
    </div>
  );
}
