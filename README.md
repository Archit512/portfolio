# Archit Goyal · Personal Website

A personal homepage, a terminal-style list of all projects, and a story page for each project. Project data is pulled from public GitHub repos tagged with the `portfolio` topic and merged with local MDX write-ups. The site is a **static export**, so it hosts for free on **GitHub Pages**.

Stack: Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS · Radix Dialog · Zod · MDX (GFM, KaTeX, Shiki, Mermaid).

| Page | Address |
| --- | --- |
| Home | `/` |
| All projects | `/projects/` |
| One project | `/projects/<slug>/` |

## Edit your personal text

Everything on the homepage (headline, about, journey, toolbox, photo, interests) is in `src/config/profile.ts`. Empty parts are hidden.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional; add GITHUB_TOKEN to raise the API rate limit
npm run dev                  # http://localhost:3000
```

Checks:

```bash
npx tsc --noEmit
npm run lint
npm run build                # writes the static site to ./out
```

## Host on GitHub Pages

1. Create a GitHub repo and push this project to the `main` branch.
   - Repo named `Archit512.github.io` → site at `https://archit512.github.io/`
   - Any other name (e.g. `portfolio`) → site at `https://archit512.github.io/portfolio/`
2. In the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` builds and deploys the site. The base path is detected automatically.

The workflow also **rebuilds every hour**, which is how new repos tagged `portfolio` show up without a manual deploy. You can trigger a rebuild any time from the **Actions** tab (Run workflow).

Optional repo variables (**Settings → Secrets and variables → Actions → Variables**): `PORTFOLIO_GITHUB_USERNAME`, `PORTFOLIO_TOPIC`.

Because the site is static, project data is fetched when the site is built, not on each visit.

## Add a project automatically (GitHub topic)

Open any public repo you own, click the gear next to **About**, and add the topic `portfolio`. On the next build the repo appears in the list. Title, summary, domain, stack and year are derived from the repo, and its README becomes the project page.

## Add a technical write-up (local MDX override)

Create `content/projects/<slug>.mdx`. Set `repo` to the exact GitHub repo name to merge with the synced repo (case-insensitive). If the repo is not found, the file is still shown, so the site never renders empty.

```mdx
---
slug: "my-project"            # optional, defaults to the filename
repo: "my-project"            # GitHub repo name
title: "My Project"
summary: "One-line subtitle shown in the list."
domain: "Distributed Systems"
stack: ["Go", "gRPC", "Redis"]
highlight: "One concrete metric or outcome"
year: 2026
status: "Completed"           # Active | Completed | Research | Archived
featured: false                # true shows it on the homepage (first four)
order: 2                      # optional, lower sorts first
repoUrl: "https://github.com/Archit512/my-project"   # optional fallback
liveUrl: "https://example.com"                        # optional
paperUrl: "https://example.com/paper.pdf"             # optional
storyTitle: "A headline for the story"                # optional
tagline: "One sentence under the headline."           # optional
stats: [{ value: "4", label: "hospital nodes" }]      # optional big numbers
---

Your write-up. Supports GFM tables, `$inline$` and `$$block$$` LaTeX,
highlighted code fences, and ```mermaid diagrams.
```

Invalid frontmatter fails the build with a message naming the file and field.

## Resume

Put your PDF at `public/resume.pdf`. The homepage's **Resume** link opens it in a new tab.

## Chat

**Ask me anything** answers from `/knowledge.json`, which is built from `src/config/profile.ts` and your projects.

- **Online (default):** a Cloudflare Worker (`worker/`) calls a model on Workers AI. The free plan has a daily limit.
- **Private mode:** a small model runs in the visitor's browser. Needs WebGPU.
- **Fallback:** if neither can answer, the chat shows the matching passages.

Deploy the Worker (free Cloudflare account; `login` opens your browser):

```bash
cd worker
npx wrangler@4 login
npx wrangler@4 deploy
```

Then add the repo variable `CHAT_API_URL` with the address `deploy` prints, and re-run the Pages workflow.
The Worker reads `knowledge.json` from the live site, so deploy the site first.

To try it locally (uses your Cloudflare allowance):

```bash
npm run build && npx serve out -l 4317
cd worker && npx wrangler@4 dev --var ALLOWED_ORIGINS:http://127.0.0.1:4317 --var KNOWLEDGE_URL:http://127.0.0.1:4317/knowledge.json
```

and build the site with `NEXT_PUBLIC_CHAT_API_URL=http://127.0.0.1:8787`.

## Keyboard shortcuts

On the All projects page: `⌘K` / `Ctrl+K` search · `↑` `↓` move · `Enter` open · `Esc` clear the search.

## Notes

- Old links like `/?project=<slug>` redirect to the project page.
- `GITHUB_TOKEN` is optional locally. On GitHub Actions the built-in token is used automatically.
