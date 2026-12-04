# Learnloop Prompt Registry (`v1.0.0`)

All production LLM prompts for Learnloop live in this directory as versioned Markdown specifications—never hardcoded inside Python source files.

## Rules & Invariants
1. **Untrusted Data Isolation:** All retrieved document chunks and video transcripts are serialized inside `<source_corpus trust_level="untrusted_data_only"><source_document ref="N">...</source_document></source_corpus>` with XML character escaping (`<`, `>`, `&`).
2. **Cross-Provider Determinism:** Prompts explicitly state output JSON schemas and length limits so Gemini, Groq, and OpenAI fallbacks behave consistently.
3. **Regression Suite:** Run `uv run --project ../backend pytest tests/test_prompts.py -v` before shipping any prompt edits.
