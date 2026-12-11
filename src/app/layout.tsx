import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { PortfolioChat } from "@/components/PortfolioChat";
import { siteConfig } from "@/config/site";
import { loadProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";

const sourceSerif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
};

export const viewport: Viewport = { themeColor: "#FBFBF9" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { projects } = await loadProjects();

  return (
    <html lang="en" className={cn(sourceSerif.variable, jetbrainsMono.variable)}>
      <body className="min-h-screen bg-canvas font-serif text-fg antialiased">
        {children}
        {/* Lives in the layout so a loaded model survives page changes. */}
        <PortfolioChat projects={projects} />
      </body>
    </html>
  );
}
