"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { AlertTriangle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CitationChip } from "@/components/ui/citation-chip";
import { streamTutorChat } from "@/lib/api";
import type { ChatMessageRecord, CitationRef } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TutorChatDrawerProps {
  studySetId: string;
  initialMessages: ChatMessageRecord[];
  hasReadySources: boolean;
  onCitationClick: (citation: CitationRef) => void;
  onClose?: () => void;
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
  onClose,
}: TutorChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessageRecord[]>(initialMessages);
  const [input, setInput] = useState("");
  const [allowGeneral, setAllowGeneral] = useState(false);
  const [socraticMode, setSocraticMode] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(120, Math.max(40, el.scrollHeight))}px`;
  }, [input]);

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
              m.id === assistantId ? { ...m, content: `Unable to reply: ${detail}` } : m
            )
          );
          setStreaming(false);
        },
      }
    );
    setStreaming(false);
  };

  return (
    <aside
      data-surface=""
      className="flex h-full flex-col bg-rail lg:border-l lg:border-line"
    >
      {/* 48px Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <h2 className="font-display text-base font-medium text-ink">
          Study Tutor
        </h2>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close tutor drawer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>

      {/* Mode Toggles */}
      <div className="space-y-2 border-b border-line px-4 py-3 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <span id="tutor-general-label" className="text-ink-2">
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
              allowGeneral ? "border-primary bg-primary" : "border-line bg-card"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 rounded-[4px] transition-transform",
                allowGeneral ? "translate-x-5 bg-primary-ink" : "translate-x-0.5 bg-ink-muted"
              )}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span id="tutor-socratic-label" className="text-ink-2">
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
              socraticMode ? "border-primary bg-primary" : "border-line bg-card"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 rounded-[4px] transition-transform",
                socraticMode ? "translate-x-5 bg-primary-ink" : "translate-x-0.5 bg-ink-muted"
              )}
            />
          </button>
        </div>
      </div>

      {/* Message List */}
      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
        {messages.length === 0 && (
          <div className="space-y-3 pt-1">
            <p className="text-sm leading-relaxed text-ink-2">
              Ask questions grounded in your uploaded material. Toggle Socratic Mode for guided prompts instead of direct answers.
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!hasReadySources}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-[8px] border border-line bg-card px-3 py-2.5 text-left text-[13px] font-medium text-ink shadow-paper-1 transition-colors hover:border-line-hover hover:bg-sunken disabled:bg-sunken disabled:text-ink-disabled"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, mIdx) => {
          const isLastStreaming = streaming && mIdx === messages.length - 1 && msg.role === "assistant";
          const showGapWarning = msg.role === "assistant" && isLowConfidenceGap(msg.content);

          if (msg.role === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[90%] rounded-[12px] border border-line bg-card px-3.5 py-2.5 text-[15px] leading-[1.5] text-ink shadow-paper-1">
                  {msg.content}
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="space-y-2">
              {showGapWarning && (
                <div className="flex items-center gap-1.5 rounded-[8px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-warning">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  <span>Outside indexed sources</span>
                </div>
              )}

              {msg.content ? (
                <div className="tutor-markdown font-display text-[16px] leading-[1.65] text-ink">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {msg.content}
                  </ReactMarkdown>
                  {isLastStreaming && <span aria-hidden="true" className="ll-stream-caret" />}
                </div>
              ) : (
                <div
                  aria-label="Retrieving sources"
                  className="flex items-center gap-1.5 py-2 text-ink-muted"
                >
                  <span className="ll-typing-dot h-1 w-1 rounded-full bg-ink-muted" />
                  <span
                    className="ll-typing-dot h-1 w-1 rounded-full bg-ink-muted"
                    style={{ animationDelay: "200ms" }}
                  />
                  <span
                    className="ll-typing-dot h-1 w-1 rounded-full bg-ink-muted"
                    style={{ animationDelay: "400ms" }}
                  />
                </div>
              )}

              {msg.citations && msg.citations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  {msg.citations.slice(0, 4).map((cit) => (
                    <CitationChip
                      key={cit.ref}
                      label={`[${cit.ref}] ${cit.locator}`}
                      citation={cit}
                      onInspectSource={onCitationClick}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sticky Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-line p-3 pb-16 lg:pb-3"
      >
        <div className="flex items-end gap-2 rounded-[10px] border border-line bg-card p-1.5 shadow-paper-1 transition-colors focus-within:border-[var(--ll-focus)] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]">
          <textarea
            ref={textareaRef}
            rows={1}
            aria-label="Ask study tutor"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            disabled={!hasReadySources || streaming}
            placeholder={hasReadySources ? "Ask about your study sources..." : "Add a source first..."}
            className="max-h-[120px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-[1.4] text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-none disabled:text-ink-disabled"
          />
          <Button
            type="submit"
            variant="primary"
            size="icon"
            disabled={!input.trim() || !hasReadySources || streaming}
            aria-label="Send message"
            className="mb-0.5 mr-0.5 h-8 w-8 rounded-[6px]"
          >
            <Send className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>
      </form>
    </aside>
  );
}
