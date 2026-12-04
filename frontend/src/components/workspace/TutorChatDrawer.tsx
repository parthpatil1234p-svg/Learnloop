"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { Loader2, Send, Sparkles } from "lucide-react";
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
    <aside className="flex h-full flex-col border-l border-slate-200 bg-white dark:border-slate-800/70 dark:bg-[#121826]">
      <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">AI Study Tutor</h2>
          </div>
          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            {streaming ? "Streaming…" : allowGeneral ? "Hybrid Mode" : "Strict Grounded"}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">Allow General Knowledge</span>
            <input
              type="checkbox"
              checked={allowGeneral}
              onChange={(e) => setAllowGeneral(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">Socratic Tutor Mode</span>
            <input
              type="checkbox"
              checked={socraticMode}
              onChange={(e) => setSocraticMode(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-3 pt-4">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Ask questions strictly grounded in your uploaded video & documents. Toggle{" "}
              <strong className="text-slate-700 dark:text-slate-200">Socratic Mode</strong> for guided hints instead of direct answers.
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!hasReadySources}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-[#181f2e] dark:text-slate-300"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col gap-1.5", msg.role === "user" ? "items-end" : "items-start")}
          >
            <div
              className={cn(
                "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                msg.role === "user"
                  ? "rounded-tr-sm border border-indigo-500/30 bg-indigo-500/15 text-slate-900 dark:text-white"
                  : "rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#181f2e] dark:text-slate-200"
              )}
            >
              {msg.content ? (
                <div className="prose prose-xs max-w-none dark:prose-invert prose-p:my-1 prose-ul:my-1">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Retrieving sources…
                </span>
              )}

              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1 border-t border-slate-200/70 pt-2 dark:border-slate-700/60">
                  {msg.citations.slice(0, 4).map((cit) => (
                    <button
                      key={cit.ref}
                      type="button"
                      onClick={() => onCitationClick(cit)}
                      className="rounded border border-cyan-500/30 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-700 hover:bg-cyan-500/25 dark:text-cyan-300"
                    >
                      [{cit.ref}] {cit.locator}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-slate-200 p-3 dark:border-slate-800/70"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 dark:border-slate-700 dark:bg-[#181f2e]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasReadySources || streaming}
            placeholder={hasReadySources ? "Ask about your study sources..." : "Add a source first..."}
            className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          <button
            type="submit"
            disabled={!input.trim() || !hasReadySources || streaming}
            aria-label="Send message"
            className="rounded-lg bg-indigo-600 p-1.5 text-white transition hover:bg-indigo-500 disabled:opacity-40"
          >
            {streaming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
      </form>
    </aside>
  );
}
