import Link from "next/link";
import type { ReactNode } from "react";
import { AskButton } from "@/components/AskButton";
import { LegacyProjectRedirect } from "@/components/LegacyProjectRedirect";
import { profile } from "@/config/profile";
import { siteConfig } from "@/config/site";
import { loadProjects } from "@/lib/projects";
import { withBasePath } from "@/lib/utils";

const linkClass = "text-accent underline-offset-4 hover:underline";
const external = { target: "_blank", rel: "noopener noreferrer" };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className="grid scroll-mt-8 gap-6 border-t border-subtle pt-10 md:grid-cols-[190px_minmax(0,1fr)]"
    >
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function HomePage() {
  const { projects } = await loadProjects();
  const featured = projects.filter((p) => p.featured).slice(0, 4);
  const hasBeyond = profile.beyond.text !== "" || profile.beyond.photos.length > 0;

  const nav = [
    { href: "#about", label: "About", show: profile.about.length > 0 },
    { href: "#work", label: "Work", show: true },
    { href: "#journey", label: "Journey", show: true },
    { href: "#beyond", label: "Beyond code", show: hasBeyond },
  ].filter((item) => item.show);

  return (
    <div className="animate-fade-in px-6 pb-24 pt-10">
      <LegacyProjectRedirect slugs={projects.map((p) => p.slug)} />
      <div className="mx-auto flex max-w-[960px] flex-col gap-14">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xl font-semibold">{siteConfig.name}</p>
          <nav aria-label="Main" className="flex flex-wrap gap-x-6 gap-y-2 text-base text-fg-2">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-fg">
                {item.label}
              </a>
            ))}
            <a href={withBasePath(siteConfig.resumeUrl)} {...external} className="hover:text-fg">
              Resume
            </a>
          </nav>
        </header>

        <main className="flex flex-col gap-14">
          <div className="flex flex-col-reverse gap-10 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <h1 className="text-5xl font-semibold leading-tight sm:text-6xl">{profile.greeting}</h1>
              <p className="text-balance text-2xl leading-snug sm:text-[28px]">{profile.headline}</p>
              <p className="text-lg text-fg-2">{profile.intro}</p>
              <div className="flex flex-wrap items-center gap-5">
                <AskButton />
                <a href={siteConfig.githubUrl} {...external} className={linkClass}>
                  GitHub
                </a>
                <a href={siteConfig.linkedinUrl} {...external} className={linkClass}>
                  LinkedIn
                </a>
                <a href={siteConfig.emailHref} className={linkClass}>
                  Email
                </a>
              </div>
            </div>
            {profile.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={withBasePath(profile.photo)}
                alt={siteConfig.name}
                className="aspect-[4/5] w-full max-w-[300px] object-cover"
              />
            )}
          </div>

          {profile.about.length > 0 && (
            <Section id="about" title="About me">
              <div className="space-y-4 text-[19px] leading-relaxed">
                {profile.about.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </Section>
          )}

          {profile.now.length > 0 && (
            <Section id="now" title="Now">
              <ul className="list-disc space-y-2 pl-5 text-lg">
                {profile.now.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Section>
          )}

          <Section id="work" title="Things I’ve built">
            <ul className="space-y-5">
              {featured.map((project) => (
                <li key={project.slug} className="border-b border-subtle pb-5">
                  <h3 className="text-[22px] font-semibold">{project.storyTitle ?? project.title}</h3>
                  <p className="mt-1.5 text-fg-2">{project.tagline ?? project.summary}</p>
                  <Link
                    href={`/projects/${project.slug}/`}
                    className={`${linkClass} mt-1.5 inline-block text-[15px]`}
                  >
                    Read the story →<span className="sr-only"> of {project.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/projects/" className={`${linkClass} mt-5 inline-block`}>
              All projects →
            </Link>
          </Section>

          <Section id="journey" title="Journey">
            <ol className="space-y-6">
              {profile.journey.map((entry) => (
                <li key={entry.title} className="grid gap-1 sm:grid-cols-[130px_minmax(0,1fr)] sm:gap-4">
                  <p className="text-[15px] text-fg-2">{entry.when}</p>
                  <div>
                    <h3 className="text-[19px] font-semibold">{entry.title}</h3>
                    <p className="text-base text-fg-2">{entry.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="toolbox" title="Toolbox">
            <dl className="space-y-2 text-[17px]">
              {profile.toolbox.map((group) => (
                <div key={group.label}>
                  <dt className="inline font-semibold">{group.label}</dt>
                  <dd className="inline"> · {group.items}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {hasBeyond && (
            <Section id="beyond" title="Beyond code">
              {profile.beyond.text && <p className="text-[17px]">{profile.beyond.text}</p>}
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {profile.beyond.photos.map((photo) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={photo.src}
                    src={withBasePath(photo.src)}
                    alt={photo.alt}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ))}
              </div>
            </Section>
          )}

          <Section id="contact" title="Say hello">
            <p className="text-[22px] leading-snug">{profile.contact}</p>
            <div className="mt-4 flex flex-wrap gap-6 text-lg">
              <a href={siteConfig.emailHref} className={linkClass}>
                {siteConfig.email}
              </a>
              <a href={siteConfig.linkedinUrl} {...external} className={linkClass}>
                LinkedIn
              </a>
              <a href={siteConfig.githubUrl} {...external} className={linkClass}>
                GitHub
              </a>
            </div>
          </Section>
        </main>
      </div>
    </div>
  );
}
