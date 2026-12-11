/**
 * Cloudflare Worker behind the "Ask me anything" chat.
 * It reads the site's /knowledge.json itself, so callers cannot supply their own context
 * and use it as a general-purpose model proxy.
 */
import { buildSystemPrompt, retrieveFor, type KnowledgeDoc } from "../src/lib/rag.ts";

interface Env {
  AI: { run(model: string, input: Record<string, unknown>): Promise<ReadableStream> };
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
  ALLOWED_ORIGINS: string;
  KNOWLEDGE_URL: string;
  MODEL: string;
}

interface Turn {
  role: "user" | "assistant";
  content: string;
}

const MAX_BODY = 8000;
const MAX_QUESTION = 300;
const MAX_TURN = 600;
const MAX_HISTORY = 4;
const CACHE_MS = 10 * 60 * 1000;

let cache: { url: string; at: number; docs: KnowledgeDoc[] } | null = null;

async function loadDocs(url: string): Promise<KnowledgeDoc[]> {
  if (cache && cache.url === url && Date.now() - cache.at < CACHE_MS) return cache.docs;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`knowledge: HTTP ${response.status}`);
  const { docs } = (await response.json()) as { docs: KnowledgeDoc[] };
  cache = { url, at: Date.now(), docs };
  return docs;
}

function parse(body: string): { question: string; history: Turn[] } | null {
  try {
    const data = JSON.parse(body) as { question?: unknown; history?: unknown };
    const question = typeof data.question === "string" ? data.question.trim() : "";
    if (!question || question.length > MAX_QUESTION) return null;
    const history = (Array.isArray(data.history) ? data.history : [])
      .filter(
        (turn): turn is Turn =>
          (turn?.role === "user" || turn?.role === "assistant") && typeof turn.content === "string",
      )
      .slice(-MAX_HISTORY)
      .map(({ role, content }) => ({ role, content: content.slice(0, MAX_TURN) }));
    return { question, history };
  } catch {
    return null;
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") ?? "";
    const allowed = env.ALLOWED_ORIGINS.split(",").map((value) => value.trim());
    if (!allowed.includes(origin)) return new Response("Forbidden", { status: 403 });

    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };
    const fail = (status: number, error: string) => Response.json({ error }, { status, headers: cors });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return fail(405, "Use POST.");

    const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.RATE_LIMITER.limit({ key: visitor });
    if (!success) return fail(429, "Too many questions. Wait a minute and try again.");

    const body = await request.text();
    const input = body.length <= MAX_BODY ? parse(body) : null;
    if (!input) return fail(400, `Send a question of up to ${MAX_QUESTION} characters.`);

    try {
      const docs = await loadDocs(env.KNOWLEDGE_URL);
      const passages = retrieveFor(docs, input.question, input.history);
      const stream = await env.AI.run(env.MODEL, {
        messages: [
          { role: "system", content: buildSystemPrompt(docs, passages) },
          ...input.history,
          { role: "user", content: input.question },
        ],
        stream: true,
        temperature: 0.2,
        max_completion_tokens: 350,
        chat_template_kwargs: { enable_thinking: false },
      });
      return new Response(stream, {
        headers: { ...cors, "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
      });
    } catch (error) {
      // Includes the daily free allowance running out.
      console.error(error);
      return fail(503, "The online model is unavailable right now.");
    }
  },
};

export default worker;
