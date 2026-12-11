import type { Metadata } from "next";
import Link from "next/link";
import { ProjectList } from "@/components/ProjectList";
import { loadProjects } from "@/lib/projects";

export const metadata: Metadata = {
  title: "All projects",
  description: "Every project, searchable by topic and tech stack.",
};

export default async function ProjectsPage() {
  const { projects } = await loadProjects();

  return (
    <div className="theme-terminal min-h-screen animate-fade-in bg-canvas px-6 pb-24 pt-10 font-mono text-fg">
      <div className="mx-auto flex max-w-[920px] flex-col gap-8">
        <header className="flex flex-wrap justify-between gap-4 border-b border-subtle pb-5">
          <p className="text-[15px] text-accent">archit@portfolio:~/projects</p>
          <Link href="/" className="text-sm text-accent hover:underline">
            ← home
          </Link>
        </header>
        <main className="flex flex-col gap-6">
          <div>
            <p className="text-[15px] text-fg-2">
              <span className="text-accent">$</span> ls --all projects/
            </p>
            <h1 className="mt-2 text-4xl font-bold sm:text-[44px]">All projects</h1>
          </div>
          <ProjectList
            projects={projects.map(({ slug, title, summary, domain, stack, year }) => ({
              slug,
              title,
              summary,
              domain,
              stack,
              year,
            }))}
          />
        </main>
      </div>
    </div>
  );
}
