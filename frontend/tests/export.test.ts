import { describe, expect, it } from "vitest";
import { flashcardsToAnkiCsv, notesToMarkdown } from "../src/lib/export";
import type { FlashcardDeckContent, StructuredNotesContent } from "../src/lib/types";

describe("Learnloop export utilities", () => {
  it("formats structured notes into citation-grounded Markdown", () => {
    const sampleNotes: StructuredNotesContent = {
      mode: "structured_outline",
      title: "Self-Attention Overview",
      overview: "Attention connects tokens in O(1) path length.",
      sections: [
        {
          heading: "Scaling Factor",
          summary: "Prevents vanishing gradients.",
          bullets: [{ point: "Divide QK^T by sqrt(d_k).", citation_refs: [1] }],
        },
      ],
      key_terms: [{ term: "Softmax", definition: "Normalizes scores.", citation_refs: [1] }],
      exam_takeaways: ["Keep variance near 1."],
      source_map: [
        { ref: 1, source_title: "CS224N Video", locator: "04:10", source_type: "youtube" },
      ],
    };

    const md = notesToMarkdown(sampleNotes);
    expect(md).toContain("# Self-Attention Overview");
    expect(md).toContain("Divide QK^T by sqrt(d_k). [1]");
    expect(md).toContain("- [1] CS224N Video (04:10)");
  });

  it("escapes quotes cleanly for Anki CSV import", () => {
    const sampleDeck: FlashcardDeckContent = {
      deck_title: "Attention Deck",
      cards: [
        {
          id: "card_1",
          front: 'What does "Q" stand for?',
          back: "Query matrix in attention.",
          hint: "Starts with Q",
          difficulty: "easy",
          citation_ref: 1,
        },
      ],
      source_map: [{ ref: 1, source_title: "Slides", locator: "Slide 2", source_type: "pptx" }],
    };

    const csv = flashcardsToAnkiCsv(sampleDeck);
    expect(csv).toContain('"What does ""Q"" stand for?"');
    expect(csv).toContain("Query matrix in attention. [Hint: Starts with Q] (Slide 2)");
  });
});
