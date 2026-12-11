interface Chunk {
  choices?: { delta?: { content?: string } }[];
  /** Older Workers AI models stream this instead of `choices`. */
  response?: string;
}

/** Posts a question to the Worker and reports the answer as it streams in. */
export async function streamOnlineAnswer(
  url: string,
  body: { question: string; history: { role: string; content: string }[] },
  onDelta: (text: string) => void,
): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok || !response.body) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "The online model is unavailable right now.");
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = done ? "" : (lines.pop() ?? "");
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const chunk = JSON.parse(data) as Chunk;
      const text = chunk.choices?.[0]?.delta?.content ?? chunk.response;
      if (text) onDelta(text);
    }
    if (done) return;
  }
}
