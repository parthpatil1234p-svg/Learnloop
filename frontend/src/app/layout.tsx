import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "@/components/ThemeProvider";
import { clientEnv } from "@/lib/env";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "Learnloop — Structured Study Notes, Flashcards & Grounded Tutor",
    template: "%s | Learnloop",
  },
  description:
    "Paste a YouTube lecture or upload a PDF, PowerPoint deck, or DOCX to study with citation-linked outline notes, index flashcards, diagnostic quizzes, and a strict source-grounded tutor.",
  keywords: [
    "study notebook",
    "YouTube to notes",
    "active recall flashcards",
    "MCQ quiz generator",
    "PDF study guide",
    "citation grounded tutor",
    "Learnloop",
  ],
  openGraph: {
    type: "website",
    title: "Learnloop — Editorial Study Notebook",
    description:
      "Turn lectures, slides, and readings into citation-linked notes, index flashcards, diagnostic quizzes, and grounded Q&A.",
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
    title: "Learnloop — Study Notebook",
    description:
      "Turn YouTube videos, PDFs, PPTX slides, and DOCX into citation-backed study notes and recall drills.",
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
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${newsreader.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} min-h-screen antialiased selection:bg-[var(--ll-term-bg)] selection:text-ink`}
      >
        {process.env.NODE_ENV === "development" && (
          <Script
            src="https://unpkg.com/react-scan/dist/auto.global.js"
            strategy="beforeInteractive"
            crossOrigin="anonymous"
          />
        )}
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
