import type { UnifiedProject } from "@/lib/schemas";

export interface PortfolioPassage {
  project: UnifiedProject;
  text: string;
}

const STOP_WORDS = new Set([
  "about",
  "after",
  "all",
  "also",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "because",
  "been",
  "before",
  "being",
  "but",
  "by",
  "can",
  "could",
  "describe",
  "did",
  "do",
  "does",
  "doing",
  "down",
  "each",
  "explain",
  "for",
  "from",
  "had",
  "has",
  "have",
  "he",
  "her",
  "here",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "just",
  "like",
  "me",
  "more",
  "most",
  "my",
  "no",
  "not",
  "of",
  "off",
  "on",
  "once",
  "only",
  "or",
  "other",
  "our",
  "out",
  "over",
  "please",
  "same",
  "show",
  "should",
  "so",
  "some",
  "such",
  "summarize",
  "tell",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "to",
  "under",
  "up",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

const MAX_PASSAGE_LENGTH = 900;
const MAX_RESULTS = 4;

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (term) => term.length > 1 && !STOP_WORDS.has(term),
  );
}

function splitIntoPassages(text: string): string[] {
  const cleaned = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|[\s:|-]+\|\s*$/gm, "")
    .replace(/[`*_>#~]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();

  const paragraphs = cleaned.split(/\n{2,}/);
  const passages: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/);
    let passage = "";

    for (const word of words) {
      const next = passage ? `${passage} ${word}` : word;
      if (next.length > MAX_PASSAGE_LENGTH && passage) {
        passages.push(passage);
        passage = word;
      } else {
        passage = next;
      }
    }

    if (passage) passages.push(passage);
  }

  return passages;
}

function projectPassages(project: UnifiedProject): PortfolioPassage[] {
  const metadata = [
    project.title,
    project.summary,
    project.domain,
    project.highlight,
    project.stack.join(", "),
    `Year: ${project.year}`,
  ].join("\n\n");

  return splitIntoPassages(`${metadata}\n\n${project.mdxSource}`).map((text) => ({
    project,
    text,
  }));
}

export function retrievePortfolioPassages(
  projects: UnifiedProject[],
  query: string,
): PortfolioPassage[] {
  const queryTerms = Array.from(new Set(tokenize(query)));
  if (queryTerms.length === 0) return [];

  const passages = projects.flatMap(projectPassages);
  if (passages.length === 0) return [];

  const documents = passages.map((passage) => {
    const terms = tokenize(passage.text);
    const frequencies = new Map<string, number>();
    for (const term of terms) frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
    return { passage, terms, frequencies };
  });
  const averageLength =
    documents.reduce((sum, document) => sum + document.terms.length, 0) /
    documents.length;

  const documentFrequency = new Map<string, number>();
  for (const term of queryTerms) {
    documentFrequency.set(
      term,
      documents.filter((document) => document.frequencies.has(term)).length,
    );
  }

  const scored = documents
    .map((document) => {
      let score = 0;
      for (const term of queryTerms) {
        const frequency = document.frequencies.get(term) ?? 0;
        if (frequency === 0) continue;

        const frequencyInDocuments = documentFrequency.get(term) ?? 0;
        const inverseDocumentFrequency = Math.log(
          1 + (documents.length - frequencyInDocuments + 0.5) / (frequencyInDocuments + 0.5),
        );
        const lengthNormalization =
          1.5 *
          (1 - 0.75 + 0.75 * (document.terms.length / averageLength));
        score +=
          inverseDocumentFrequency *
          ((frequency * (1.5 + 1)) / (frequency + lengthNormalization));
      }
      return { passage: document.passage, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, MAX_RESULTS).map((result) => result.passage);
}
