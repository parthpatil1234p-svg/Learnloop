import type { FlashcardDeckContent, StructuredNotesContent } from "./types";

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ").trim();
  const escaped = normalized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function notesToMarkdown(notes: StructuredNotesContent): string {
  const lines: string[] = [];
  lines.push(`# ${notes.title}`);
  lines.push("");
  lines.push(`> Mode: \`${notes.mode}\``);
  lines.push("");
  lines.push("## Overview");
  lines.push(notes.overview);
  lines.push("");

  for (const [idx, sec] of notes.sections.entries()) {
    lines.push(`## ${idx + 1}. ${sec.heading}`);
    lines.push(sec.summary);
    lines.push("");
    for (const bullet of sec.bullets) {
      const refs = bullet.citation_refs.map((r) => `[${r}]`).join(" ");
      lines.push(`- ${bullet.point}${refs ? ` ${refs}` : ""}`);
    }
    lines.push("");
  }

  if (notes.key_terms.length > 0) {
    lines.push("## Key Concepts & Terms");
    for (const kt of notes.key_terms) {
      const refs = kt.citation_refs.map((r) => `[${r}]`).join(" ");
      lines.push(`- **${kt.term}**: ${kt.definition}${refs ? ` ${refs}` : ""}`);
    }
    lines.push("");
  }

  if (notes.exam_takeaways.length > 0) {
    lines.push("## Exam Takeaways");
    for (const item of notes.exam_takeaways) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  if (notes.source_map && notes.source_map.length > 0) {
    lines.push("## Sources");
    for (const src of notes.source_map) {
      lines.push(`- [${src.ref}] ${src.source_title} (${src.locator})`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function flashcardsToAnkiCsv(deck: FlashcardDeckContent): string {
  const header = ["Front", "Back", "Tags"].join(",");
  const rows = deck.cards.map((card) => {
    const srcMeta = deck.source_map?.find((s) => s.ref === card.citation_ref);
    const backWithContext = card.hint
      ? `${card.back} [Hint: ${card.hint}]${srcMeta ? ` (${srcMeta.locator})` : ""}`
      : card.back;
    const tag = `learnloop ${card.difficulty}`;
    return [
      escapeCsvCell(card.front),
      escapeCsvCell(backWithContext),
      escapeCsvCell(tag),
    ].join(",");
  });
  return [header, ...rows].join("\n");
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
