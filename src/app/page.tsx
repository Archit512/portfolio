import { Suspense, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { MdxContent } from "@/components/MdxContent";
import { PortfolioWorkspace } from "@/components/PortfolioWorkspace";
import { loadProjects } from "@/lib/projects";

export const dynamic = "force-static";

function WorkspaceFallback() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-10 rounded-md border border-subtle bg-surface" />
      <div className="mt-4 h-64 rounded-md border border-subtle bg-surface" />
    </main>
  );
}

export default async function HomePage() {
  const { projects, syncMeta } = await loadProjects();

  // MDX is compiled at build time on the server; the client only receives rendered output.
  const bodies: Record<string, ReactNode> = {};
  for (const p of projects) {
    bodies[p.slug] = (
      <MdxContent source={p.mdxSource} format={p.source === "github" ? "md" : "mdx"} />
    );
  }

  return (
    <>
      <Header />
      <Suspense fallback={<WorkspaceFallback />}>
        <PortfolioWorkspace projects={projects} bodies={bodies} syncMeta={syncMeta} />
      </Suspense>
    </>
  );
}
