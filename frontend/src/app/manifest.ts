import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Learnloop — Structured Study Notebook",
    short_name: "Learnloop",
    description:
      "Paste a YouTube lecture or upload a PDF, PowerPoint deck, or DOCX to study with citation-linked notes, index flashcards, diagnostic quizzes, and a strict source-grounded tutor.",
    start_url: "/",
    display: "standalone",
    background_color: "#FCFBF7",
    theme_color: "#14213D",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon-32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/brand/learnloop-icon-1024.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
