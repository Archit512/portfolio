import { buildKnowledge } from "@/lib/knowledge";
import { loadProjects } from "@/lib/projects";

/** Written to /knowledge.json at build time; the chat and the Worker both read it. */
export const dynamic = "force-static";

export async function GET() {
  const { projects } = await loadProjects();
  return Response.json({ docs: buildKnowledge(projects) });
}
