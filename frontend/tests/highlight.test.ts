import { describe, expect, it } from "vitest";
import { splitFormattedNoteSegments } from "../src/lib/highlight";

describe("Note marker highlight and formula parser", () => {
  it("highlights key terms without breaking surrounding text and formats formulas cleanly", () => {
    const line =
      "Multi-Head Attention divides QK^T by sqrt(d_k) for O(1) paths using Scaled Dot-Product Attention.";
    const segments = splitFormattedNoteSegments(line, [
      "Scaled Dot-Product Attention",
      "Multi-Head Attention",
    ]);

    expect(segments.some((s) => s.kind === "highlight" && s.text === "Multi-Head Attention")).toBe(true);
    expect(
      segments.some((s) => s.kind === "highlight" && s.text === "Scaled Dot-Product Attention")
    ).toBe(true);
    expect(segments.some((s) => s.kind === "code" && s.text === "QK^T")).toBe(true);
    expect(segments.some((s) => s.kind === "code" && s.text === "sqrt(d_k)")).toBe(true);
    expect(segments.some((s) => s.kind === "code" && s.text === "O(1)")).toBe(true);
  });
});
