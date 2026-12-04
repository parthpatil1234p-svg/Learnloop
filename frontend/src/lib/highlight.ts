export interface TextSegment {
  text: string;
  kind: "text" | "highlight" | "code";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function boundaryPattern(term: string): string {
  const escaped = escapeRegExp(term);
  const startWord = /^[A-Za-z0-9]/.test(term) ? "\\b" : "";
  const endWord = /[A-Za-z0-9]$/.test(term) ? "\\b" : "";
  return `${startWord}${escaped}${endWord}`;
}

const FORMULA_PATTERN =
  "`[^`]+`|\\bO\\([^)\\s]+\\)|\\bsqrt\\([^)\\s]+\\)|\\b[A-Za-z]+\\^[A-Za-z0-9_]+\\b|\\b(?:d_k|d_model|d_v)\\b";

/**
 * Splits note text into plain text, highlighted key terms (#FFD84D), and monospace formula/code runs.
 */
export function splitFormattedNoteSegments(text: string, terms: string[]): TextSegment[] {
  if (!text) return [{ text: "", kind: "text" }];

  const uniqueTerms = Array.from(
    new Set(
      terms
        .map((t) => t.trim())
        .filter((t) => t.length >= 3)
    )
  ).sort((a, b) => b.length - a.length);

  const termGroup = uniqueTerms.length > 0 ? uniqueTerms.map(boundaryPattern).join("|") : null;
  const combinedSource = termGroup ? `(${FORMULA_PATTERN})|(${termGroup})` : `(${FORMULA_PATTERN})`;
  const regex = new RegExp(combinedSource, "gi");

  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(regex)) {
    const matchIndex = match.index ?? 0;
    const full = match[0];
    if (!full) continue;

    if (matchIndex > lastIndex) {
      segments.push({ text: text.slice(lastIndex, matchIndex), kind: "text" });
    }

    if (match[1]) {
      const stripped = full.startsWith("`") && full.endsWith("`") ? full.slice(1, -1) : full;
      segments.push({ text: stripped, kind: "code" });
    } else {
      segments.push({ text: full, kind: "highlight" });
    }

    lastIndex = matchIndex + full.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), kind: "text" });
  }

  return segments.length > 0 ? segments : [{ text, kind: "text" }];
}
