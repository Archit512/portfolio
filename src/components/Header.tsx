import { FileText, Github, Linkedin, Mail } from "lucide-react";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { withBasePath } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

function HeaderLink({
  href,
  label,
  icon,
  external = true,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      aria-label={label}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-transparent px-2 text-sm text-fg-2 transition-colors hover:border-subtle hover:bg-elevated hover:text-fg"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </a>
  );
}

export function Header() {
  return (
    <header className="border-b border-subtle bg-canvas">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-fg">
            {siteConfig.name}
          </h1>
          <p className="mt-0.5 text-sm text-fg-2">{siteConfig.bio}</p>
        </div>
        <nav aria-label="Profile links" className="flex items-center gap-1">
          <HeaderLink
            href={siteConfig.githubUrl}
            label="GitHub"
            icon={<Github className="h-4 w-4" aria-hidden />}
          />
          <HeaderLink
            href={siteConfig.linkedinUrl}
            label="LinkedIn"
            icon={<Linkedin className="h-4 w-4" aria-hidden />}
          />
          <HeaderLink
            href={siteConfig.emailHref}
            label="Email"
            external={false}
            icon={<Mail className="h-4 w-4" aria-hidden />}
          />
          <HeaderLink
            href={withBasePath(siteConfig.resumeUrl)}
            label="Resume"
            icon={<FileText className="h-4 w-4" aria-hidden />}
          />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
