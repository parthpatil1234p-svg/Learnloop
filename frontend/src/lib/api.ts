"use client";

import { clientEnv } from "./env";
import { DEMO_STUDY_SET_DETAIL, DEMO_STUDY_SET_ID, DEMO_STUDY_SET_SUMMARY } from "./demoFallback";
import { getSupabaseBrowserClient } from "./supabase/client";
import type {
  CitationRef,
  FlashcardConfidence,
  HealthStatus,
  NoteMode,
  QuizDifficulty,
  SourceItem,
  StudyArtifactRecord,
  StudySetDetail,
  StudySetSummary,
} from "./types";

const GUEST_STORAGE_KEY = "learnloop_guest_session";
const BYOK_KEY_STORAGE = "learnloop_byok_api_key";
const BYOK_PROVIDER_STORAGE = "learnloop_byok_provider";

export function getOrCreateGuestToken(): string {
  if (typeof window === "undefined") return "";
  let token = window.localStorage.getItem(GUEST_STORAGE_KEY);
  if (!token || token.length < 8) {
    token = crypto.randomUUID();
    window.localStorage.setItem(GUEST_STORAGE_KEY, token);
  }
  return token;
}

export function getByokSettings(): { apiKey: string; provider: string } {
  if (typeof window === "undefined") return { apiKey: "", provider: "gemini" };
  return {
    apiKey: window.localStorage.getItem(BYOK_KEY_STORAGE) || "",
    provider: window.localStorage.getItem(BYOK_PROVIDER_STORAGE) || "gemini",
  };
}

export function saveByokSettings(apiKey: string, provider: string): void {
  if (typeof window === "undefined") return;
  if (apiKey.trim()) {
    window.localStorage.setItem(BYOK_KEY_STORAGE, apiKey.trim());
    window.localStorage.setItem(BYOK_PROVIDER_STORAGE, provider);
  } else {
    window.localStorage.removeItem(BYOK_KEY_STORAGE);
  }
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const guestToken = getOrCreateGuestToken();
  if (guestToken) {
    headers["X-Guest-Session"] = guestToken;
  }

  const byok = getByokSettings();
  if (byok.apiKey) {
    headers["X-LLM-Api-Key"] = byok.apiKey;
    headers["X-LLM-Provider"] = byok.provider;
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers["Authorization"] = `Bearer ${data.session.access_token}`;
    }
  }
  return headers;
}

export function resolveRequestBaseUrl(rawBaseUrl = clientEnv.NEXT_PUBLIC_API_BASE_URL): {
  baseUrl: string;
  displayUrl: string;
} {
  const clean = rawBaseUrl.replace(/\/$/, "");
  const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean);
  // Route remote browser traffic through our same-origin /api/backend proxy to eliminate
  // cross-origin preflight drops, *.onrender.com network/adblock blocks, and cold-boot hiccups.
  if (
    typeof window !== "undefined" &&
    !isLocalTarget &&
    window.location.origin !== clean &&
    !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(window.location.origin)
  ) {
    return { baseUrl: "/api/backend", displayUrl: clean };
  }
  return { baseUrl: clean, displayUrl: clean };
}

interface ApiRequestInit extends RequestInit {
  retryOnTransient?: boolean;
}

export function isNetworkFetchError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === "AbortError") return true;
  const msg = err.message.toLowerCase();
  return (
    err.name === "TypeError" ||
    msg.includes("failed to fetch") ||
    msg.includes("load failed") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed")
  );
}

export function formatNetworkError(baseUrl: string, err: unknown): Error {
  if (err instanceof Error && err.name === "AbortError") {
    return new Error(
      `Request to Learnloop API (${baseUrl}) timed out. The server may still be waking up or processing a large source — please try again.`
    );
  }
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(baseUrl);
  if (isLocal) {
    return new Error(
      `Cannot reach Learnloop API at ${baseUrl}. Start the FastAPI backend on port 8000 or set NEXT_PUBLIC_API_BASE_URL in frontend/.env.local.`
    );
  }
  return new Error(
    `Could not connect to Learnloop API (${baseUrl}). The server may be waking from sleep or temporarily unreachable — please retry in a moment.`
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 90_000
): Promise<Response> {
  if (init.signal) {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function apiFetch<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  const { retryOnTransient = false, ...fetchInit } = init;
  const authHeaders = await buildAuthHeaders();
  const { baseUrl, displayUrl } = resolveRequestBaseUrl();
  const isFormData = typeof FormData !== "undefined" && fetchInit.body instanceof FormData;
  const method = (fetchInit.method || "GET").toUpperCase();
  const canRetry = retryOnTransient || method === "GET" || method === "HEAD";

  const requestInit: RequestInit = {
    ...fetchInit,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...authHeaders,
      ...(fetchInit.headers || {}),
    },
  };

  const isTransientHttpStatus = (status: number) =>
    status === 502 || status === 503 || status === 504;

  let res: Response;
  try {
    res = await fetchWithTimeout(`${baseUrl}${path}`, requestInit);
    if (canRetry && isTransientHttpStatus(res.status)) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      res = await fetchWithTimeout(`${baseUrl}${path}`, requestInit);
    }
  } catch (err) {
    if (canRetry && isNetworkFetchError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      try {
        res = await fetchWithTimeout(`${baseUrl}${path}`, requestInit);
      } catch (retryErr) {
        if (isNetworkFetchError(retryErr)) {
          throw formatNetworkError(displayUrl, retryErr);
        }
        throw retryErr;
      }
    } else if (isNetworkFetchError(err)) {
      throw formatNetworkError(displayUrl, err);
    } else {
      throw err;
    }
  }

  if (!res.ok) {
    let message = isTransientHttpStatus(res.status)
      ? `Learnloop API (${displayUrl}) returned HTTP ${res.status} while waking up or timing out. Please try again in a few seconds.`
      : `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { detail?: unknown };
      if (errBody?.detail) {
        message = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      // keep status text
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function checkBackendHealth(): Promise<HealthStatus | null> {
  const { baseUrl } = resolveRequestBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/health`, { cache: "no-store" }, 8000);
    if (!res.ok) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export async function listStudySets(): Promise<{ sets: StudySetSummary[]; offline: boolean }> {
  try {
    const sets = await apiFetch<StudySetSummary[]>("/api/v1/study-sets");
    if (sets.length === 0) {
      return { sets: [DEMO_STUDY_SET_SUMMARY], offline: false };
    }
    return { sets, offline: false };
  } catch {
    return { sets: [DEMO_STUDY_SET_SUMMARY], offline: true };
  }
}

export async function createStudySet(title: string, description = ""): Promise<StudySetSummary> {
  return apiFetch<StudySetSummary>("/api/v1/study-sets", {
    method: "POST",
    retryOnTransient: true,
    body: JSON.stringify({ title, description }),
  });
}

export async function deleteStudySet(studySetId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/study-sets/${studySetId}`, {
    method: "DELETE",
  });
}

export async function getStudySetDetail(studySetId: string): Promise<StudySetDetail> {
  try {
    return await apiFetch<StudySetDetail>(`/api/v1/study-sets/${studySetId}`);
  } catch (err) {
    if (studySetId === DEMO_STUDY_SET_ID) {
      return DEMO_STUDY_SET_DETAIL;
    }
    throw err;
  }
}

export async function claimGuestStudySets(): Promise<{ migrated_count: number }> {
  return apiFetch<{ migrated_count: number }>("/api/v1/study-sets/claim", {
    method: "POST",
    retryOnTransient: true,
  });
}

export async function ingestYouTubeSource(studySetId: string, url: string, title?: string): Promise<SourceItem> {
  return apiFetch<SourceItem>(`/api/v1/study-sets/${studySetId}/sources/youtube`, {
    method: "POST",
    body: JSON.stringify({ url, title }),
  });
}

export async function ingestFileSource(studySetId: string, file: File): Promise<SourceItem> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<SourceItem>(`/api/v1/study-sets/${studySetId}/sources/file`, {
    method: "POST",
    body: formData,
  });
}

export async function ingestTextSource(
  studySetId: string,
  title: string,
  content: string,
  sourceIdToComplete?: string
): Promise<SourceItem> {
  return apiFetch<SourceItem>(`/api/v1/study-sets/${studySetId}/sources/text`, {
    method: "POST",
    body: JSON.stringify({
      title,
      content,
      source_id_to_complete: sourceIdToComplete || null,
    }),
  });
}

export async function deleteSource(studySetId: string, sourceId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/study-sets/${studySetId}/sources/${sourceId}`, {
    method: "DELETE",
  });
}

export async function generateNotes(
  studySetId: string,
  mode: NoteMode,
  focusTopic = ""
): Promise<StudyArtifactRecord> {
  return apiFetch<StudyArtifactRecord>(`/api/v1/study-sets/${studySetId}/generate/notes`, {
    method: "POST",
    body: JSON.stringify({ mode, focus_topic: focusTopic }),
  });
}

export async function generateFlashcards(
  studySetId: string,
  cardCount: 8 | 12 | 16 = 8,
  focusTopic = ""
): Promise<StudyArtifactRecord> {
  return apiFetch<StudyArtifactRecord>(`/api/v1/study-sets/${studySetId}/generate/flashcards`, {
    method: "POST",
    body: JSON.stringify({ card_count: cardCount, focus_topic: focusTopic }),
  });
}

export async function recordFlashcardProgress(
  studySetId: string,
  artifactId: string,
  cardId: string,
  confidence: FlashcardConfidence
): Promise<void> {
  await apiFetch(`/api/v1/study-sets/${studySetId}/flashcards/progress`, {
    method: "POST",
    body: JSON.stringify({ artifact_id: artifactId, card_id: cardId, confidence }),
  });
}

export async function generateQuiz(
  studySetId: string,
  questionCount: 5 | 10 | 15 = 5,
  difficulty: QuizDifficulty = "medium",
  focusTopic = ""
): Promise<StudyArtifactRecord> {
  return apiFetch<StudyArtifactRecord>(`/api/v1/study-sets/${studySetId}/generate/quiz`, {
    method: "POST",
    body: JSON.stringify({ question_count: questionCount, difficulty, focus_topic: focusTopic }),
  });
}

export async function submitQuizAttempt(
  studySetId: string,
  artifactId: string,
  answers: Record<string, number>
): Promise<{ score: number; total: number; missed_question_ids: string[] }> {
  return apiFetch(`/api/v1/study-sets/${studySetId}/quiz/attempt`, {
    method: "POST",
    body: JSON.stringify({ artifact_id: artifactId, answers }),
  });
}

export async function streamTutorChat(
  studySetId: string,
  payload: {
    message: string;
    allow_general_knowledge: boolean;
    socratic_mode: boolean;
  },
  callbacks: {
    onCitations: (citations: CitationRef[]) => void;
    onToken: (text: string) => void;
    onDone: (modelUsed: string) => void;
    onError: (detail: string) => void;
  }
): Promise<void> {
  const authHeaders = await buildAuthHeaders();
  const { baseUrl, displayUrl } = resolveRequestBaseUrl();
  let res: Response;
  try {
    res = await fetchWithTimeout(`${baseUrl}/api/v1/study-sets/${studySetId}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    callbacks.onError(
      isNetworkFetchError(err)
        ? formatNetworkError(displayUrl, err).message
        : err instanceof Error
          ? err.message
          : "Tutor chat connection failed"
    );
    return;
  }

  if (!res.ok || !res.body) {
    let message = `Tutor chat failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { detail?: unknown };
      if (errJson?.detail) {
        message = typeof errJson.detail === "string" ? errJson.detail : JSON.stringify(errJson.detail);
      }
    } catch {
      // ignore
    }
    callbacks.onError(message);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";

    for (const block of blocks) {
      let eventType = "message";
      let dataLine = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLine += line.slice(5).trim();
        }
      }
      if (!dataLine) continue;
      try {
        const parsed = JSON.parse(dataLine);
        if (eventType === "citations") {
          callbacks.onCitations(parsed as CitationRef[]);
        } else if (eventType === "token") {
          callbacks.onToken(String(parsed.text || ""));
        } else if (eventType === "done") {
          callbacks.onDone(String(parsed.model_used || ""));
        } else if (eventType === "error") {
          callbacks.onError(String(parsed.detail || "Streaming error"));
        }
      } catch {
        // ignore malformed partial frame
      }
    }
  }
}
