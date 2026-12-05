"use client";

import { useTheme } from "next-themes";
import { useEffect, useId, useState } from "react";

let renderCounter = 0;

export function MermaidDiagram({ chart }: { chart: string }) {
  const { resolvedTheme } = useTheme();
  const baseId = `mmd-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: resolvedTheme === "light" ? "default" : "dark",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        });
        renderCounter += 1;
        const result = await mermaid.render(
          `${baseId}-${renderCounter}`,
          chart,
        );
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setSvg(null);
          setError(e instanceof Error ? e.message : "Invalid diagram syntax");
        }
      }
    }

    void render();
    return () => {
      cancelled = true;
    };
  }, [chart, resolvedTheme, baseId]);

  if (error) {
    return (
      <div className="not-prose my-6 rounded-md border border-strong bg-elevated p-3">
        <p className="mb-2 font-mono text-xs text-fg-muted">
          Diagram could not be rendered. Showing source:
        </p>
        <pre className="overflow-x-auto font-mono text-xs text-fg-2">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div
      className="not-prose my-6 overflow-x-auto rounded-md border border-subtle bg-surface p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      aria-busy={svg === null}
      role="img"
      aria-label="Diagram"
    >
      {svg ? (
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p className="font-mono text-xs text-fg-muted">Rendering diagram…</p>
      )}
    </div>
  );
}
