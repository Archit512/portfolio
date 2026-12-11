import type { MDXComponents } from "mdx/types";
import { compileMDX } from "next-mdx-remote/rsc";
import type { ComponentProps, ReactNode } from "react";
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
  /** Lets relative links in a README point back at the repository. */
  repoUrl?: string | null;
}

const isRelative = (url: string) => !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(url);

export async function MdxContent({ source, format, repoUrl }: MdxContentProps) {
  const readme = format === "md";
  // The page header already shows the title, so drop a README's opening H1.
  const body = readme ? source.replace(/^\s*# .*(\r?\n|$)/, "") : source;
  const resolve = (url: string, kind: "blob" | "raw") =>
    readme && repoUrl && isRelative(url) ? `${repoUrl}/${kind}/HEAD/${url.replace(/^\.\//, "")}` : url;
  const Anchor = components.a as (props: ComponentProps<"a">) => ReactNode;

  try {
    const { content } = await compileMDX({
      source: body,
      components: {
        ...components,
        a: ({ href, ...rest }: ComponentProps<"a">) => (
          <Anchor {...rest} href={href && resolve(href, "blob")} />
        ),
        img: ({ src, alt, ...rest }: ComponentProps<"img">) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img {...rest} alt={alt ?? ""} src={typeof src === "string" ? resolve(src, "raw") : src} />
        ),
      },
      options: { mdxOptions: { ...mdxOptions, format } },
    });
    return <div className="prose prose-eng max-w-none">{content}</div>;
  } catch (error) {
    console.warn("[mdx] compile failed, rendering raw source:", error);
    return (
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-subtle bg-elevated p-4 font-mono text-xs text-fg-2">
        {body}
      </pre>
    );
  }
}
