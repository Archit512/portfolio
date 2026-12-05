import type { Element, ElementContent, Root, RootContent } from "hast";
import type { Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import type { PluggableList } from "unified";

function textOf(node: ElementContent | RootContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function isMermaidPre(node: Element): Element | null {
  if (node.tagName !== "pre") return null;
  const code = node.children.find(
    (c): c is Element => c.type === "element" && c.tagName === "code",
  );
  if (!code) return null;
  const classes = code.properties?.className;
  return Array.isArray(classes) && classes.includes("language-mermaid")
    ? code
    : null;
}

function walk(node: Root | Element): void {
  const parent = node as { children: Array<RootContent | ElementContent> };
  parent.children = parent.children.map((child) => {
    if (child.type !== "element") return child;
    const mermaidCode = isMermaidPre(child);
    if (mermaidCode) {
      const replacement: Element = {
        type: "element",
        tagName: "MermaidDiagram",
        properties: { chart: textOf(mermaidCode).replace(/\n$/, "") },
        children: [],
      };
      return replacement;
    }
    walk(child);
    return child;
  });
}

/** Turns ```mermaid fences into <MermaidDiagram chart="..." /> elements. */
export function rehypeMermaid() {
  return (tree: Root) => {
    walk(tree);
  };
}

const prettyCodeOptions: PrettyCodeOptions = {
  theme: { light: "github-light", dark: "github-dark-default" },
  keepBackground: false,
  defaultLang: "text",
};

/**
 * Plugin order matters:
 *  1. mermaid fences are removed before syntax highlighting sees them
 *  2. KaTeX consumes math <pre><code> nodes before Shiki would
 *  3. Shiki highlights the remaining code fences (dual light/dark)
 */
const remarkPlugins: PluggableList = [remarkGfm, remarkMath];
const rehypePlugins: PluggableList = [
  rehypeMermaid,
  rehypeKatex,
  [rehypePrettyCode, prettyCodeOptions],
];

export const mdxOptions = { remarkPlugins, rehypePlugins };
