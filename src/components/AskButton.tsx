"use client";

import { OPEN_CHAT_EVENT } from "@/lib/chatEvents";

export function AskButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}
      className="rounded bg-accent px-5 py-3 text-base text-on-accent transition-opacity hover:opacity-90"
    >
      Ask me anything →
    </button>
  );
}
