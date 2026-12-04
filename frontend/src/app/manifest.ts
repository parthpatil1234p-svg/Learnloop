import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Learnloop — AI Smart Study Assistant",
    short_name: "Learnloop",
    description:
      "Transform YouTube lectures, PDFs, PowerPoint decks, DOCX files, and study notes into citation-grounded notes, 3D active recall flashcards, MCQ quizzes, and an AI tutor.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0E17",
    theme_color: "#6366F1",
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
