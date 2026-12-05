import type { MDXComponents } from "mdx/types";
import { compileMDX } from "next-mdx-remote/rsc";
import { mdxOptions } from "@/lib/mdx";
import { CodeBlock } from "./CodeBlock";
import { MermaidDiagram } from "./MermaidDiagram";

const components: MDXComponents = {
  pre: CodeBlock,
  MermaidDiagram,
  table: (props) => (
    <div className="my-6 overflow-x-auto">
      <table {...props} />
    </div>
  ),
  a: ({ href, children, ...rest }) => {
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  },
};

interface MdxContentProps {
  source: string;
  /** "mdx" for local write-ups, "md" for GitHub READMEs (raw HTML is not valid JSX). */
  format: "mdx" | "md";
}

export async function MdxContent({ source, format }: MdxContentProps) {
  try {
    const { content } = await compileMDX({
      source,
      components,
      options: { mdxOptions: { ...mdxOptions, format } },
    });
    return <div className="prose prose-eng max-w-none">{content}</div>;
  } catch (error) {
    console.warn("[mdx] compile failed, rendering raw source:", error);
    return (
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-subtle bg-elevated p-4 font-mono text-xs text-fg-2">
        {source}
      </pre>
    );
  }
}
