export type SourceType = "youtube" | "pdf" | "pptx" | "docx" | "text";
export type SourceStatus = "queued" | "processing" | "ready" | "needs_transcript" | "failed";
export type NoteMode = "executive_summary" | "structured_outline" | "key_concepts" | "eli5_cheatsheet";
export type FlashcardDifficulty = "easy" | "medium" | "hard";
export type FlashcardConfidence = "again" | "hard" | "good" | "easy";
export type QuizDifficulty = "easy" | "medium" | "hard";

export interface StudySetSummary {
  id: string;
  title: string;
  description: string;
  is_demo: boolean;
  source_count: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SourceItem {
  id: string;
  study_set_id: string;
  source_type: SourceType;
  title: string;
  origin_url?: string | null;
  status: SourceStatus;
  error_code?: string | null;
  error_message?: string | null;
  char_count: number;
  token_estimate: number;
  metadata?: Record<string, unknown>;
  created_at?: string | null;
}

export interface CitationRef {
  ref: number;
  source_title: string;
  locator: string;
  source_type: string;
}

export interface NoteBullet {
  point: string;
  citation_refs: number[];
}

export interface NoteSection {
  heading: string;
  summary: string;
  bullets: NoteBullet[];
}

export interface KeyTermItem {
  term: string;
  definition: string;
  citation_refs: number[];
}

export interface StructuredNotesContent {
  mode: NoteMode;
  title: string;
  overview: string;
  sections: NoteSection[];
  key_terms: KeyTermItem[];
  exam_takeaways: string[];
  source_map?: CitationRef[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
  difficulty: FlashcardDifficulty;
  citation_ref: number;
}

export interface FlashcardDeckContent {
  deck_title: string;
  cards: FlashcardItem[];
  source_map?: CitationRef[];
}

export interface McqQuestionItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  option_rationales: [string, string, string, string];
  topic_tag: string;
  citation_ref: number;
}

export interface McqQuizContent {
  quiz_title: string;
  difficulty: QuizDifficulty;
  questions: McqQuestionItem[];
  source_map?: CitationRef[];
}

export interface StudyArtifactRecord {
  id: string;
  study_set_id: string;
  artifact_type: "notes" | "flashcards" | "quiz";
  variant: string;
  prompt_version: string;
  model_used: string;
  content: StructuredNotesContent | FlashcardDeckContent | McqQuizContent;
  created_at?: string;
}

export interface FlashcardProgressRecord {
  id: string;
  artifact_id: string;
  card_id: string;
  confidence: FlashcardConfidence;
  review_count: number;
}

export interface ChatMessageRecord {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: CitationRef[];
  grounding_mode: "strict" | "general_allowed";
  socratic_mode: boolean;
  model_used?: string;
  created_at?: string;
}

export interface StudySetDetail {
  study_set: StudySetSummary;
  sources: SourceItem[];
  artifacts: StudyArtifactRecord[];
  flashcard_progress: FlashcardProgressRecord[];
  chat_messages: ChatMessageRecord[];
  offline_preview?: boolean;
}

export interface HealthStatus {
  status: string;
  service: string;
  db_ok: boolean;
  providers_configured: {
    gemini: boolean;
    groq: boolean;
    openai: boolean;
  };
}
