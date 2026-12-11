import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MdxContent } from "@/components/MdxContent";
import { siteConfig } from "@/config/site";
import { loadProjects } from "@/lib/projects";

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { projects } = await loadProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { projects } = await loadProjects();
  const project = projects.find((p) => p.slug === slug);
  return project ? { title: project.title, description: project.summary } : {};
}

const linkClass = "text-accent underline-offset-4 hover:underline";

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { projects } = await loadProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  if (!project) notFound();
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : undefined;

  const links = [
    { href: project.repoUrl, label: "View code" },
    { href: project.liveUrl, label: "Live demo" },
    { href: project.paperUrl, label: "Paper" },
  ];

  return (
    <div className="animate-fade-in px-6 pb-24 pt-10">
      <div className="mx-auto flex max-w-[720px] flex-col gap-8">
        <nav aria-label="Main" className="flex flex-wrap justify-between gap-4">
          <Link href="/projects/" className={linkClass}>
            ← All projects
          </Link>
          <Link href="/" className={linkClass}>
            {siteConfig.name}
          </Link>
        </nav>

        <main className="flex flex-col gap-8">
          <header className="flex flex-col gap-3">
            <p className="text-[15px] text-accent">
              {project.domain} · {project.year}
            </p>
            <h1 className="text-4xl font-semibold leading-tight sm:text-[46px]">
              {project.storyTitle ?? project.title}
            </h1>
            <p className="text-[21px] leading-snug text-fg-2">{project.tagline ?? project.summary}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-fg-2">
              <p>{project.stack.join(" · ")}</p>
              {links.map(
                (link) =>
                  link.href && (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {link.label}
                    </a>
                  ),
              )}
            </div>
          </header>

          {project.stats.length > 0 && (
            <dl className="flex flex-wrap gap-6">
              {project.stats.map((stat) => (
                <div key={stat.label} className="flex flex-1 basis-40 flex-col-reverse justify-end">
                  <dt className="text-[15px] text-fg-2">{stat.label}</dt>
                  <dd className="text-[40px] font-semibold leading-tight text-accent">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <article className="border-t border-subtle pt-8">
            <MdxContent
              source={project.mdxSource}
              format={project.bodyFormat}
              repoUrl={project.repoUrl}
            />
          </article>
        </main>

        <nav
          aria-label="More projects"
          className="flex flex-wrap justify-between gap-4 border-t border-subtle pt-6"
        >
          <Link href="/projects/" className={linkClass}>
            ← All projects
          </Link>
          {next && (
            <Link href={`/projects/${next.slug}/`} className={linkClass}>
              Next: {next.title} →
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
