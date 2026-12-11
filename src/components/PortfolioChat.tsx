"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { MLCEngine } from "@mlc-ai/web-llm";
import { LoaderCircle, MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { OPEN_CHAT_EVENT } from "@/lib/chatEvents";
import { streamOnlineAnswer } from "@/lib/chatStream";
import { buildSystemPrompt, retrieveFor, type KnowledgeDoc, type Passage } from "@/lib/rag";
import { withBasePath } from "@/lib/utils";

/** Set at build time. Without it the chat only shows matching passages. */
const API_URL = process.env.NEXT_PUBLIC_CHAT_API_URL ?? "";
const LOCAL_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
const MAX_QUESTION = 300;
const SUGGESTIONS = ["Where does Archit study?", "Any internship experience?", "What has Archit built with drones?"];

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Shown when no model could answer. */
  excerpts?: Passage[];
  sources?: { title: string; url: string }[];
}

type LocalState = "off" | "loading" | "ready";

function sourcesOf(passages: Passage[]) {
  const unique = new Map(passages.map((p) => [p.url, { title: p.title, url: p.url }]));
  return Array.from(unique.values()).slice(0, 3);
}

export function PortfolioChat() {
  const [open, setOpen] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [localState, setLocalState] = useState<LocalState>("off");
  const [progress, setProgress] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const engineRef = useRef<MLCEngine | null>(null);
  const docsRef = useRef<Promise<KnowledgeDoc[]> | null>(null);
  const nextId = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadDocs = useCallback(() => {
    docsRef.current ??= fetch(withBasePath("/knowledge.json"))
      .then((response) => {
        if (!response.ok) throw new Error("The site’s content could not be loaded.");
        return response.json() as Promise<{ docs: KnowledgeDoc[] }>;
      })
      .then((data) => data.docs)
      .catch((error: unknown) => {
        docsRef.current = null; // allow a retry
        throw error;
      });
    return docsRef.current;
  }, []);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, openChat);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, openChat);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  useEffect(() => () => void engineRef.current?.unload(), []);

  async function loadLocalModel() {
    setNotice("");
    if (!("gpu" in navigator)) {
      setNotice("Private mode needs WebGPU, which this browser does not offer.");
      return;
    }
    setLocalState("loading");
    setProgress("Starting…");
    try {
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      engineRef.current = await CreateMLCEngine(LOCAL_MODEL, {
        initProgressCallback: (report) => setProgress(report.text),
      });
      setLocalState("ready");
    } catch (error) {
      console.error(error);
      setLocalState("off");
      setNotice("The on-device model could not load on this device.");
    }
  }

  async function ask(text: string) {
    const prompt = text.trim();
    if (!prompt || busy) return;

    const history = messages
      .filter((m) => m.content && !m.excerpts)
      .slice(-4)
      .map(({ role, content }) => ({ role, content }));
    const answerId = nextId.current + 2;
    nextId.current = answerId;
    setMessages((current) => [
      ...current,
      { id: answerId - 1, role: "user", content: prompt },
      { id: answerId, role: "assistant", content: "" },
    ]);
    setQuestion("");
    setNotice("");
    setBusy(true);

    const update = (change: (message: Message) => Message) =>
      setMessages((current) => current.map((m) => (m.id === answerId ? change(m) : m)));
    let answered = false;
    const append = (delta: string) => {
      answered = true;
      update((m) => ({ ...m, content: m.content + delta }));
    };

    let passages: Passage[] = [];
    try {
      const docs = await loadDocs();
      passages = retrieveFor(docs, prompt, history);

      const engine = engineRef.current;
      if (privateMode && engine) {
        const stream = await engine.chat.completions.create({
          messages: [
            { role: "system", content: buildSystemPrompt(docs, passages) },
            ...history,
            { role: "user", content: prompt },
          ],
          stream: true,
          temperature: 0.2,
          max_tokens: 300,
        });
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta.content;
          if (delta) append(delta);
        }
      } else if (!privateMode && API_URL) {
        await streamOnlineAnswer(API_URL, { question: prompt, history }, append);
      }
    } catch (error) {
      console.error(error);
      setNotice(error instanceof Error ? error.message : "Something went wrong.");
    }

    if (answered) {
      update((m) => ({ ...m, sources: sourcesOf(passages) }));
    } else {
      update((m) => ({
        ...m,
        content: passages.length
          ? "Here is what the site says about that:"
          : "I couldn’t find that on this site. Try a project name or a skill, or email Archit.",
        excerpts: passages.slice(0, 2),
        sources: sourcesOf(passages),
      }));
    }
    setBusy(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  const needsModel = privateMode && localState !== "ready";
  const about = privateMode
    ? "Private mode: answers are generated on your device."
    : API_URL
      ? "Questions are sent to an AI model on Cloudflare. Answers can be wrong."
      : "Finds matching passages on this site.";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="fixed bottom-5 right-5 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-strong bg-surface px-4 text-sm font-medium text-fg shadow-lg transition-colors hover:bg-elevated focus-visible:outline-offset-4"
        >
          <MessageCircle className="h-4 w-4 text-accent" aria-hidden />
          Ask me
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed inset-x-3 bottom-3 z-50 flex h-[min(42rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-xl border border-strong bg-surface shadow-2xl focus:outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in sm:left-auto sm:right-6 sm:w-[28rem]">
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-subtle px-4 py-3">
            <div>
              <Dialog.Title className="font-semibold text-fg">Ask about Archit</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-relaxed text-fg-muted">
                {about}
              </Dialog.Description>
              <label className="mt-2 flex items-center gap-2 text-xs text-fg-2">
                <input
                  type="checkbox"
                  checked={privateMode}
                  disabled={busy || localState === "loading"}
                  onChange={(event) => {
                    setPrivateMode(event.target.checked);
                    setNotice("");
                  }}
                  className="accent-[var(--accent)]"
                />
                Private mode (runs on this device)
              </label>
            </div>
            <Dialog.Close
              aria-label="Close chat"
              className="rounded-md p-1.5 text-fg-2 transition-colors hover:bg-elevated hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden />
            </Dialog.Close>
          </header>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {needsModel && (
              <section className="rounded-lg border border-strong bg-elevated p-3 text-sm text-fg">
                <p>
                  This downloads a small model (several hundred MB) once and runs it in your browser. It
                  needs WebGPU, and its answers are weaker than the online ones.
                </p>
                {localState === "loading" ? (
                  <p className="mt-3 flex items-center gap-2 text-xs text-fg-2" role="status">
                    <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                    {progress}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => void loadLocalModel()}
                    className="mt-3 h-9 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:opacity-90"
                  >
                    Download and start
                  </button>
                )}
              </section>
            )}

            {messages.length === 0 && !needsModel && (
              <div className="flex flex-col items-start gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void ask(suggestion)}
                    className="rounded-lg border border-subtle bg-elevated px-3 py-2 text-left text-sm text-fg hover:border-accent"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            <div aria-live="polite" className="space-y-3">
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={
                    message.role === "user"
                      ? "ml-8 rounded-lg bg-accent px-3 py-2.5 text-sm text-on-accent"
                      : "mr-3 rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-fg"
                  }
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{message.content || "…"}</p>
                  {message.excerpts?.map((excerpt) => (
                    <blockquote key={excerpt.text} className="mt-2 text-xs leading-relaxed text-fg-2">
                      “{excerpt.text.slice(0, 220).trim()}…”
                    </blockquote>
                  ))}
                  {message.sources && message.sources.length > 0 && (
                    <ul aria-label="Sources" className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-strong pt-2">
                      {message.sources.map((source) => (
                        <li key={source.url}>
                          <Link
                            href={source.url}
                            onClick={() => setOpen(false)}
                            className="text-xs text-accent underline-offset-2 hover:underline"
                          >
                            {source.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
            <div ref={bottomRef} />
          </div>

          {notice && (
            <p className="shrink-0 border-t border-subtle px-4 py-2 text-xs text-fg-2" role="alert">
              {notice}
            </p>
          )}

          <form onSubmit={onSubmit} className="flex shrink-0 items-end gap-2 border-t border-subtle p-3">
            <label className="sr-only" htmlFor="portfolio-chat-question">
              Your question
            </label>
            <textarea
              id="portfolio-chat-question"
              value={question}
              maxLength={MAX_QUESTION}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={needsModel ? "Start the private model first" : "Ask about skills, projects…"}
              rows={2}
              disabled={needsModel}
              className="max-h-32 min-h-10 flex-1 resize-y rounded-md border border-strong bg-canvas px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={needsModel || busy || !question.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Send className="h-4 w-4" aria-hidden />
              )}
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
