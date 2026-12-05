import io

import pymupdf
import pytest
from docx import Document
from pptx import Presentation

from app.services.ingestion.chunker import SourceSegment, chunk_segments
from app.services.ingestion.documents import (
    LegacyFormatError,
    extract_docx_segments,
    extract_pdf_segments,
    extract_pptx_segments,
    extract_uploaded_document,
)
from app.services.ingestion.youtube import (
    extract_youtube_transcript,
    extract_youtube_video_id,
    parse_vtt_to_segments,
)


@pytest.mark.parametrize(
    ("url", "expected_id"),
    [
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://youtu.be/dQw4w9WgXcQ?t=42", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/shorts/abcDEF12345", "abcDEF12345"),
        ("https://www.youtube.com/live/xyz_987-654", "xyz_987-654"),
        ("https://example.com/not-youtube", None),
    ],
)
def test_extract_youtube_video_id(url: str, expected_id: str | None) -> None:
    assert extract_youtube_video_id(url) == expected_id


def test_parse_vtt_deduplicates_and_strips_tags() -> None:
    raw_vtt = """WEBVTT
Kind: captions
Language: en

00:00:01.000 --> 00:00:03.000
<c>Attention</c> replaces recurrence.

00:00:03.000 --> 00:00:05.000
Attention replaces recurrence.

00:00:05.500 --> 00:00:08.000
Dividing by sqrt(d_k) keeps gradients stable.
"""
    segments = parse_vtt_to_segments(raw_vtt)
    assert len(segments) == 1
    assert "Attention replaces recurrence." in segments[0].text
    assert "<c>" not in segments[0].text


def test_youtube_ip_block_returns_needs_transcript(monkeypatch: pytest.MonkeyPatch) -> None:
    from youtube_transcript_api import IpBlocked

    class FakeYttApi:
        def __init__(self, proxy_config=None) -> None:
            pass

        def fetch(self, video_id: str, languages=None):
            raise IpBlocked(video_id)

    monkeypatch.setattr("app.services.ingestion.youtube.YouTubeTranscriptApi", FakeYttApi)
    monkeypatch.setattr("app.services.ingestion.youtube._try_yt_dlp_subtitles", lambda _: ("Demo Video", []))

    res = extract_youtube_transcript("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    assert res.status == "needs_transcript"
    assert res.error_code == "YOUTUBE_IP_BLOCKED"
    assert res.title == "Demo Video"


async def test_gemini_youtube_fallback_recovers_blocked_public_video(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.services.ingestion.youtube import (
        YouTubeExtractionResult,
        fallback_youtube_with_gemini,
        parse_gemini_timestamped_transcript,
    )

    parsed = parse_gemini_timestamped_transcript(
        "[00:00-01:20] Neurons take weighted inputs.\nAdditional line.\n[01:20-03:00] Backpropagation updates weights."
    )
    assert len(parsed) == 2
    assert parsed[0].locator == "00:00-01:20"
    assert "Additional line." in parsed[0].text
    assert parsed[1].locator == "01:20-03:00"

    blocked = YouTubeExtractionResult(
        video_id="aircAruvnKk",
        status="needs_transcript",
        title="YouTube Lecture (aircAruvnKk)",
        segments=[],
        error_code="YOUTUBE_IP_BLOCKED",
        error_message="Blocked",
    )

    async def fake_oembed(_vid: str) -> tuple[str | None, bool]:
        return "But what is a neural network?", False

    async def fake_gemini(_vid: str, *, api_key: str, model: str = "gemini-3.5-flash-lite"):  # type: ignore[no-untyped-def]
        assert api_key == "test-gemini-key"
        return [SourceSegment(locator="00:00-02:00", text="Weighted sums feeding into sigmoid activations.")], False

    monkeypatch.setattr("app.services.ingestion.youtube.fetch_youtube_oembed", fake_oembed)
    monkeypatch.setattr("app.services.ingestion.youtube._transcribe_youtube_with_gemini", fake_gemini)

    recovered = await fallback_youtube_with_gemini(blocked, byok_api_key="test-gemini-key")
    assert recovered.status == "ready"
    assert recovered.title == "But what is a neural network?"
    assert len(recovered.segments) == 1
    assert recovered.error_code is None

    async def fake_oembed_missing(_vid: str) -> tuple[str | None, bool]:
        return None, True

    monkeypatch.setattr("app.services.ingestion.youtube.fetch_youtube_oembed", fake_oembed_missing)
    unavailable = await fallback_youtube_with_gemini(blocked, byok_api_key="test-gemini-key")
    assert unavailable.status == "needs_transcript"
    assert unavailable.error_code == "VIDEO_UNAVAILABLE"


def test_pptx_extraction_reads_slides_and_speaker_notes() -> None:
    prs = Presentation()
    slide = prs.slides.add_slide(prs.slide_layouts[1])
    slide.shapes.title.text = "Gradient Descent"
    slide.placeholders[1].text = "Updates weights opposite the gradient."
    slide.notes_slide.notes_text_frame.text = "Remind class about learning rate alpha."

    buf = io.BytesIO()
    prs.save(buf)

    segments = extract_pptx_segments(buf.getvalue())
    assert len(segments) == 1
    assert segments[0].locator == "Slide 1"
    assert "Gradient Descent" in segments[0].text
    assert "Speaker Notes: Remind class about learning rate alpha." in segments[0].text


def test_legacy_binary_ppt_rejected_with_actionable_error() -> None:
    ole2_bytes = b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1" + b"\x00" * 64
    with pytest.raises(LegacyFormatError, match=r"\.pptx"):
        extract_pptx_segments(ole2_bytes)


def test_docx_extraction_reads_paragraphs_and_tables() -> None:
    doc = Document()
    doc.add_paragraph("Bayes theorem connects prior and posterior beliefs.")
    table = doc.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text = "Prior"
    table.rows[0].cells[1].text = "P(H)"

    buf = io.BytesIO()
    doc.save(buf)

    segments = extract_docx_segments(buf.getvalue())
    assert len(segments) == 1
    assert "Bayes theorem" in segments[0].text
    assert "Prior | P(H)" in segments[0].text


async def test_pdf_text_extraction_and_ocr_trigger(monkeypatch: pytest.MonkeyPatch) -> None:
    # 1. Text PDF bypasses OCR
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Neural networks optimize differentiable loss functions via backpropagation across layers.")
    pdf_bytes = doc.tobytes()
    doc.close()

    res = await extract_pdf_segments(pdf_bytes)
    assert res.used_ocr is False
    assert res.segments[0].locator == "Page 1"

    # 2. Blank / scanned PDF triggers Gemini OCR fallback
    blank_doc = pymupdf.open()
    blank_doc.new_page()
    blank_bytes = blank_doc.tobytes()
    blank_doc.close()

    async def fake_ocr(*args, **kwargs) -> str:
        return "[Page 1]\nScanned handwritten notes on eigenvalues."

    monkeypatch.setattr("app.services.ingestion.documents.ocr_pdf_with_gemini", fake_ocr)
    ocr_res = await extract_pdf_segments(blank_bytes)
    assert ocr_res.used_ocr is True
    assert ocr_res.segments[0].locator == "Page 1"
    assert "eigenvalues" in ocr_res.segments[0].text


async def test_unsupported_extension_raises_value_error() -> None:
    with pytest.raises(ValueError, match="Unsupported file type"):
        await extract_uploaded_document("lecture.exe", b"binary")


def test_chunker_preserves_locator_and_splits_long_segments() -> None:
    long_text = " ".join(["Tokenization splits text into subword units."] * 120)
    chunks = chunk_segments([SourceSegment(locator="Page 3", text=long_text)], max_chars=500, overlap_chars=80)
    assert len(chunks) > 2
    assert all(c.locator == "Page 3" for c in chunks)
    assert [c.chunk_index for c in chunks] == list(range(len(chunks)))
