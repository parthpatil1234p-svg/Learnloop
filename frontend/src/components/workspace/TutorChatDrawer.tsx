"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { AlertTriangle, Loader2, MessageSquareQuote, Send } from "lucide-react";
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-4 w-4 text-primary" strokeWidth={1.5} />
            <h2 className="font-serif text-base font-semibold text-on-surface">AI Study Tutor</h2>
          </div>
          <span
            className={cn(
              "rounded-[4px] border px-2 py-0.5 font-mono text-[11px]",
              allowGeneral
                ? "border-warning/35 bg-warning-container text-warning"
                : "border-tertiary/35 bg-tertiary-container text-tertiary"
            )}
          >
            {streaming ? "Streaming…" : allowGeneral ? "Hybrid Mode" : "Strict Grounded"}
          </span>
        </div>

        <div className="space-y-2 text-xs">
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
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-[6px] border transition-colors",
                allowGeneral
                  ? "border-primary bg-primary-container"
                  : "border-outline-variant bg-surface-container"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-[4px] transition-transform",
                  allowGeneral
                    ? "translate-x-5 bg-on-primary"
                    : "translate-x-0.5 bg-on-surface-variant"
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
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-[6px] border transition-colors",
                socraticMode
                  ? "border-primary bg-primary-container"
                  : "border-outline-variant bg-surface-container"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-[4px] transition-transform",
                  socraticMode
                    ? "translate-x-5 bg-on-primary"
                    : "translate-x-0.5 bg-on-surface-variant"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-3 pt-2">
            <p className="text-sm leading-relaxed text-on-surface-variant">
              Ask questions grounded strictly in your uploaded video and readings. Enable{" "}
              <strong className="font-medium text-on-surface">Socratic Mode</strong> for guided hints instead of direct solutions.
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!hasReadySources}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-[6px] border border-outline-variant bg-surface-container px-3 py-2.5 text-left text-xs font-medium text-on-surface transition hover:bg-surface-container-high disabled:text-disabled"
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
                  "max-w-[92%] rounded-[8px] border px-3.5 py-2.5 text-sm leading-[1.6]",
                  msg.role === "user"
                    ? "border-primary bg-primary-container text-on-primary"
                    : showGapWarning
                      ? "border-warning border-l-[3px] bg-warning-container text-on-surface"
                      : "border-outline-variant bg-surface-container text-on-surface"
                )}
              >
                {showGapWarning && (
                  <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase text-warning">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                    <span>Not Found in Uploaded Material</span>
                  </div>
                )}

                {msg.content ? (
                  <div className="tutor-markdown max-w-none text-inherit">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                    Retrieving sources…
                  </span>
                )}

                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-outline-variant pt-2">
                    {msg.citations.slice(0, 4).map((cit) => (
                      <button
                        key={cit.ref}
                        type="button"
                        onClick={() => onCitationClick(cit)}
                        className="citation-chip inline-flex items-center px-2 py-0.5 transition"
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
        <div className="flex items-center gap-2 rounded-[6px] border border-outline-variant bg-surface-container px-3 py-1.5 focus-within:border-focus-ring focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-focus-ring">
          <input
            type="text"
            aria-label="Ask AI study tutor"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasReadySources || streaming}
            placeholder={hasReadySources ? "Ask about your study sources..." : "Add a source first..."}
            className="min-h-8 flex-1 bg-transparent py-1 text-sm text-on-surface outline-none placeholder:text-on-surface-variant disabled:text-disabled"
          />
          <button
            type="submit"
            disabled={!input.trim() || !hasReadySources || streaming}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-primary bg-primary-container text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
          >
            {streaming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}
