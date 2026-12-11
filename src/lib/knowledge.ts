import { profile } from "@/config/profile";
import { siteConfig } from "@/config/site";
import type { KnowledgeDoc } from "@/lib/rag";
import type { UnifiedProject } from "@/lib/schemas";

const MAX_WRITEUP_LENGTH = 6000;

/** Strips code, diagrams and markup, which only add noise to answers. */
function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|[\s:|-]+\|\s*$/gm, "")
    .replace(/[`*_>#~|$]/g, " ")
    .replace(/^\s*-{3,}\s*$/gm, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, MAX_WRITEUP_LENGTH);
}

/** Everything the chat is allowed to know. All of it is already public on the site or resume. */
export function buildKnowledge(projects: UnifiedProject[]): KnowledgeDoc[] {
  const core = (title: string, url: string, lines: string[], keywords?: string): KnowledgeDoc => ({
    title,
    url,
    keywords,
    core: true,
    text: lines.join("\n"),
  });
  const entry = (e: (typeof profile.journey)[number]) => `- ${e.when}: ${e.title}. ${e.detail}`;
  const isSchool = (e: (typeof profile.journey)[number]) => /B\.Tech|School/.test(e.title);

  const about = [
    core("About", "/#about", [profile.intro, ...profile.about, ...profile.now.map((n) => `Currently: ${n}`)]),
    core(
      "Education",
      "/#journey",
      [...profile.journey.filter(isSchool).map(entry), `Coursework: ${profile.coursework}`],
      "where studies college university degree school marks",
    ),
    core(
      "Experience",
      "/#journey",
      profile.journey.filter((e) => !isSchool(e)).map(entry),
      "internship intern work job history",
    ),
    core(
      "Skills",
      "/#toolbox",
      profile.toolbox.map((group) => `- ${group.label}: ${group.items}`),
      "programming languages frameworks tools technologies knows",
    ),
    core(
      "Contact",
      "/#contact",
      [`Email ${siteConfig.email}, GitHub ${siteConfig.githubUrl}, LinkedIn ${siteConfig.linkedinUrl}.`],
      "contact hire reach",
    ),
  ];

  const list: KnowledgeDoc = {
    title: "All projects",
    url: "/projects/",
    core: true,
    text: projects
      .map((p) => `- ${p.title} (${p.year}, ${p.domain}): ${p.summary} Built with ${p.stack.join(", ")}.`)
      .join("\n"),
  };

  return [
    ...about,
    list,
    ...projects.map((p) => ({
      title: p.title,
      url: `/projects/${p.slug}/`,
      text: `${p.summary}\n\n${p.highlight}\n\n${plainText(p.mdxSource)}`,
    })),
  ];
}
