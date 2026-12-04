"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { AlertTriangle, Loader2, Send, Sparkles } from "lucide-react";
import { streamTutorChat } from "@/lib/api";
import type { ChatMessageRecord, CitationRef } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TutorChatDrawerProps {
  studySetId: string;
  initialMessages: ChatMessageRecord[];
  hasReadySources: boolean;
  onCitationClick: (citation: CitationRef) => void;
}

const STARTER_PROMPTS = [
  "Explain the core formula step-by-step",
  "What exam traps should I watch for?",
  "Give me a 2-question Socratic check",
];

function isLowConfidenceGap(content: string): boolean {
  const lower = content.toLowerCase();
  return (
    lower.includes("don't cover") ||
    lower.includes("do not cover") ||
    lower.includes("not found in your") ||
    lower.includes("not covered in")
  );
}

export function TutorChatDrawer({
  studySetId,
  initialMessages,
  hasReadySources,
  onCitationClick,
}: TutorChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessageRecord[]>(initialMessages);
  const [input, setInput] = useState("");
  const [allowGeneral, setAllowGeneral] = useState(false);
  const [socraticMode, setSocraticMode] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || streaming || !hasReadySources) return;

    const userMsg: ChatMessageRecord = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      citations: [],
      grounding_mode: allowGeneral ? "general_allowed" : "strict",
      socratic_mode: socraticMode,
    };
    const assistantId = `assistant-${Date.now()}`;
    const placeholder: ChatMessageRecord = {
      id: assistantId,
      role: "assistant",
      content: "",
      citations: [],
      grounding_mode: allowGeneral ? "general_allowed" : "strict",
      socratic_mode: socraticMode,
    };

    setMessages((prev) => [...prev, userMsg, placeholder]);
    setInput("");
    setStreaming(true);

    await streamTutorChat(
      studySetId,
      {
        message: trimmed,
        allow_general_knowledge: allowGeneral,
        socratic_mode: socraticMode,
      },
      {
        onCitations: (citations) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, citations } : m))
          );
        },
        onToken: (delta) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + delta } : m))
          );
        },
        onDone: (modelUsed) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, model_used: modelUsed } : m))
          );
          setStreaming(false);
        },
        onError: (detail) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Unable to reply: ${detail}` }
                : m
            )
          );
          setStreaming(false);
        },
      }
    );
    setStreaming(false);
  };

  return (
    <aside className="flex h-full flex-col bg-surface-container-low lg:border-l lg:border-outline-variant">
      <div className="space-y-3 border-b border-outline-variant p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-on-surface">AI Study Tutor</h2>
          </div>
          <span
            className={cn(
              "font-mono text-[11px]",
              allowGeneral ? "text-warning" : "text-tertiary"
            )}
          >
            {streaming ? "Streaming…" : allowGeneral ? "Hybrid Mode" : "Strict Grounded"}
          </span>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="flex min-h-8 items-center justify-between gap-3">
            <span id="tutor-general-label" className="text-on-surface-variant">
              Allow General Knowledge
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={allowGeneral}
              aria-labelledby="tutor-general-label"
              onClick={() => setAllowGeneral((prev) => !prev)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                allowGeneral
                  ? "border-primary bg-primary-container"
                  : "border-outline-variant bg-surface-container-highest"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                  allowGeneral ? "translate-x-5" : "translate-x-1"
                )}
              />
            </button>
          </div>
          <div className="flex min-h-8 items-center justify-between gap-3">
            <span id="tutor-socratic-label" className="text-on-surface-variant">
              Socratic Tutor Mode
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={socraticMode}
              aria-labelledby="tutor-socratic-label"
              onClick={() => setSocraticMode((prev) => !prev)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                socraticMode
                  ? "border-secondary bg-secondary-container"
                  : "border-outline-variant bg-surface-container-highest"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-full shadow-sm transition-transform",
                  socraticMode ? "translate-x-5 bg-secondary" : "translate-x-1 bg-on-surface-variant"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-3 pt-4">
            <p className="text-xs leading-relaxed text-on-surface-variant">
              Ask questions strictly grounded in your uploaded video & documents. Toggle{" "}
              <strong className="text-on-surface">Socratic Mode</strong> for guided hints instead of direct answers.
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!hasReadySources}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-left text-xs text-on-surface transition hover:bg-surface-container-high disabled:text-disabled"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const showGapWarning = msg.role === "assistant" && isLowConfidenceGap(msg.content);
          return (
            <div
              key={msg.id}
              className={cn("flex flex-col gap-1.5", msg.role === "user" ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                  msg.role === "user"
                    ? "rounded-tr-sm border border-primary/35 bg-primary-container text-on-primary"
                    : showGapWarning
                      ? "rounded-tl-sm border border-warning/40 bg-warning-container text-on-surface"
                      : "rounded-tl-sm border border-outline-variant bg-surface-container text-on-surface"
                )}
              >
                {showGapWarning && (
                  <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-warning">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Not Found in Uploaded Material</span>
                  </div>
                )}

                {msg.content ? (
                  <div className="prose prose-xs max-w-none text-inherit dark:prose-invert prose-p:my-1 prose-ul:my-1">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Retrieving sources…
                  </span>
                )}

                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1 border-t border-outline-variant pt-2">
                    {msg.citations.slice(0, 4).map((cit) => (
                      <button
                        key={cit.ref}
                        type="button"
                        onClick={() => onCitationClick(cit)}
                        className="inline-flex min-h-7 items-center rounded border border-secondary/35 bg-secondary-container px-2 py-0.5 font-mono text-[10px] text-secondary transition hover:opacity-80"
                      >
                        [{cit.ref}] {cit.locator}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-outline-variant p-3"
      >
        <div className="flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 focus-within:border-focus-ring">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasReadySources || streaming}
            placeholder={hasReadySources ? "Ask about your study sources..." : "Add a source first..."}
            className="flex-1 bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none disabled:text-disabled"
          />
          <button
            type="submit"
            disabled={!input.trim() || !hasReadySources || streaming}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-75"
          >
            {streaming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
      </form>
    </aside>
  );
}
