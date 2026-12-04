import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { clientEnv } from "@/lib/env";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "Learnloop — AI Notes, Flashcards & Quizzes from YouTube, PDFs & Slides",
    template: "%s | Learnloop",
  },
  description:
    "Transform YouTube lectures, PDFs, PowerPoint decks, DOCX files, and study notes into citation-grounded notes, 3D active recall flashcards, MCQ quizzes, and a strict-grounded AI tutor.",
  keywords: [
    "AI study assistant",
    "YouTube to notes",
    "AI flashcards",
    "MCQ quiz generator",
    "PDF study guide",
    "RAG study tutor",
    "Learnloop",
  ],
  openGraph: {
    type: "website",
    title: "Learnloop — Obsidian Academic Studio",
    description:
      "Turn lectures, slides, and docs into structured notes, 3D active recall flashcards, diagnostic quizzes, and citation-backed AI tutoring.",
    siteName: "Learnloop",
    images: [
      {
        url: "/brand/learnloop-icon-1024.png",
        width: 1024,
        height: 1024,
        alt: "Learnloop logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Learnloop — AI Smart Study Assistant",
    description:
      "Turn YouTube videos, PDFs, PPTX slides, and DOCX into active mastery.",
    images: ["/brand/learnloop-icon-1024.png"],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/brand/learnloop-icon-1024.png", type: "image/png", sizes: "1024x1024" },
    ],
    shortcut: "/favicon-32.png",
    apple: [
      { url: "/brand/learnloop-icon-1024.png", sizes: "1024x1024", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geist.variable} ${jetbrainsMono.variable} min-h-screen antialiased selection:bg-indigo-500/30`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
