from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator, model_validator


# ---------- Retrieval & Prompt Context ----------

class ChunkContextItem(BaseModel):
    ref: int
    source_id: str
    source_title: str
    source_type: str
    locator: str
    content: str


class SourceCitationRef(BaseModel):
    ref: int
    source_title: str
    locator: str
    source_type: str = "text"


# ---------- Structured Notes Schema (notes_v1.md) ----------

NoteMode = Literal[
    "executive_summary",
    "structured_outline",
    "key_concepts",
    "eli5_cheatsheet",
]


class NoteBullet(BaseModel):
    point: str = Field(..., min_length=3)
    citation_refs: list[int] = Field(default_factory=list)


class NoteSection(BaseModel):
    heading: str = Field(..., min_length=2)
    summary: str = Field(..., min_length=3)
    bullets: list[NoteBullet] = Field(..., min_length=1)


class KeyTermItem(BaseModel):
    term: str = Field(..., min_length=1)
    definition: str = Field(..., min_length=3)
    citation_refs: list[int] = Field(default_factory=list)


class StructuredNotesSchema(BaseModel):
    mode: NoteMode
    title: str = Field(..., min_length=2)
    overview: str = Field(..., min_length=10)
    sections: list[NoteSection] = Field(..., min_length=1)
    key_terms: list[KeyTermItem] = Field(default_factory=list)
    exam_takeaways: list[str] = Field(default_factory=list)


# ---------- Flashcards Schema (flashcards_v1.md) ----------

FlashcardDifficulty = Literal["easy", "medium", "hard"]
FlashcardConfidence = Literal["again", "hard", "good", "easy"]


class FlashcardItem(BaseModel):
    id: str = Field(..., min_length=1)
    front: str = Field(..., min_length=3)
    back: str = Field(..., min_length=2)
    hint: str = Field(default="")
    difficulty: FlashcardDifficulty = "medium"
    citation_ref: int = Field(..., ge=1)


class FlashcardDeckSchema(BaseModel):
    deck_title: str = Field(..., min_length=2)
    cards: list[FlashcardItem] = Field(..., min_length=1)


# ---------- Diagnostic MCQ Quiz Schema (quiz_v1.md) ----------

QuizDifficulty = Literal["easy", "medium", "hard"]

BANNED_OPTION_PHRASES = (
    "all of the above",
    "none of the above",
    "both a and b",
    "both b and c",
)


class McqQuestionItem(BaseModel):
    id: str = Field(..., min_length=1)
    question: str = Field(..., min_length=5)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=5)
    option_rationales: list[str] = Field(..., min_length=4, max_length=4)
    topic_tag: str = Field(..., min_length=1)
    citation_ref: int = Field(..., ge=1)

    @field_validator("options")
    @classmethod
    def check_distinct_non_lazy_options(cls, opts: list[str]) -> list[str]:
        normalized = [o.strip().lower() for o in opts]
        if len(set(normalized)) != 4:
            raise ValueError("All 4 MCQ options must be distinct.")
        for opt in normalized:
            for banned in BANNED_OPTION_PHRASES:
                if banned in opt:
                    raise ValueError(f"Lazy distractor phrase prohibited: '{banned}'")
        return [o.strip() for o in opts]

    @model_validator(mode="after")
    def validate_rationales_alignment(self) -> "McqQuestionItem":
        if len(self.option_rationales) != 4:
            raise ValueError("option_rationales must contain exactly 4 items aligned with options.")
        return self


class McqQuizSchema(BaseModel):
    quiz_title: str = Field(..., min_length=2)
    difficulty: QuizDifficulty = "medium"
    questions: list[McqQuestionItem] = Field(..., min_length=1)


# ---------- API Request / Response Contracts ----------

class CreateStudySetRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=140)
    description: str = Field(default="", max_length=500)


class StudySetSummary(BaseModel):
    id: str
    title: str
    description: str
    is_demo: bool = False
    source_count: int = 0
    created_at: str | None = None
    updated_at: str | None = None


class SourceResponse(BaseModel):
    id: str
    study_set_id: str
    source_type: Literal["youtube", "pdf", "pptx", "docx", "text"]
    title: str
    origin_url: str | None = None
    status: Literal["queued", "processing", "ready", "needs_transcript", "failed"]
    error_code: str | None = None
    error_message: str | None = None
    char_count: int = 0
    token_estimate: int = 0
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: str | None = None


class YouTubeIngestRequest(BaseModel):
    url: str = Field(..., min_length=5)
    title: str | None = None


class TextIngestRequest(BaseModel):
    title: str = Field(default="Pasted Study Notes", min_length=1, max_length=180)
    content: str = Field(..., min_length=30)
    source_id_to_complete: str | None = None


class GenerateNotesRequest(BaseModel):
    mode: NoteMode = "structured_outline"
    focus_topic: str = Field(default="", max_length=200)


class GenerateFlashcardsRequest(BaseModel):
    card_count: Literal[8, 12, 16] = 8
    focus_topic: str = Field(default="", max_length=200)


class FlashcardProgressRequest(BaseModel):
    artifact_id: str
    card_id: str
    confidence: FlashcardConfidence


class GenerateQuizRequest(BaseModel):
    question_count: Literal[5, 10, 15] = 5
    difficulty: QuizDifficulty = "medium"
    focus_topic: str = Field(default="", max_length=200)


class SubmitQuizAttemptRequest(BaseModel):
    artifact_id: str
    answers: dict[str, int]


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    allow_general_knowledge: bool = False
    socratic_mode: bool = False
