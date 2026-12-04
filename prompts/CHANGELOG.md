# Prompt Changelog

## `v1.0.0` — Initial Production Baseline
- Created `notes_v1.md`, `flashcards_v1.md`, `quiz_v1.md`, `tutor_chat_v1.md`, and `ocr_pdf_v1.md`.
- Enforced strict `<source_corpus>` XML anti-injection delimiters across all synthesis and chat prompts.
- Added 1-to-1 `option_rationales` constraint in `quiz_v1.md` and `allow_general_knowledge` / `socratic_mode` switches in `tutor_chat_v1.md`.
- Added automated prompt regression suite in `prompts/tests/test_prompts.py`.
