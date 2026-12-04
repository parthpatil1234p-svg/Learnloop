import base64
import io
import re
from dataclasses import dataclass

import pymupdf
from docx import Document
from pptx import Presentation

from app.core.prompts import load_prompt
from app.services.ingestion.chunker import SourceSegment
from app.services.ingestion.youtube import parse_vtt_to_segments
from app.services.llm_router import ByokOverride, ocr_pdf_with_gemini

_OLE2_MAGIC = b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1"
_PAGE_MARKER_RE = re.compile(r"\[Page\s+(\d+)\]", re.IGNORECASE)


class LegacyFormatError(ValueError):
    """Raised for legacy binary formats like Office 97-2003 .ppt requiring export to .pptx/.pdf."""


@dataclass(frozen=True)
class DocumentExtractionResult:
    source_type: str
    segments: list[SourceSegment]
    used_ocr: bool = False


def extract_pptx_segments(data: bytes) -> list[SourceSegment]:
    if data.startswith(_OLE2_MAGIC):
        raise LegacyFormatError(
            "Legacy binary .ppt files (Office 97-2003) are not supported on lightweight cloud workers. "
            "Please save or export the deck as .pptx or .pdf and upload again."
        )

    prs = Presentation(io.BytesIO(data))
    segments: list[SourceSegment] = []
    for idx, slide in enumerate(prs.slides, start=1):
        parts: list[str] = []
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False) and shape.text_frame:
                txt = "\n".join(p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip())
                if txt:
                    parts.append(txt)
            if getattr(shape, "has_table", False) and shape.table:
                for row in shape.table.rows:
                    row_txt = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_txt:
                        parts.append(row_txt)
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes = slide.notes_slide.notes_text_frame.text.strip()
            if notes:
                parts.append(f"Speaker Notes: {notes}")
        combined = "\n".join(parts).strip()
        if combined:
            segments.append(SourceSegment(locator=f"Slide {idx}", text=combined))
    return segments


def extract_docx_segments(data: bytes) -> list[SourceSegment]:
    if data.startswith(_OLE2_MAGIC):
        raise LegacyFormatError(
            "Legacy binary .doc files are not supported. Please export to .docx or .pdf and re-upload."
        )

    doc = Document(io.BytesIO(data))
    blocks: list[str] = []
    for para in doc.paragraphs:
        txt = para.text.strip()
        if txt:
            blocks.append(txt)
    for table in doc.tables:
        for row in table.rows:
            row_txt = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_txt:
                blocks.append(row_txt)

    if not blocks:
        return []

    segments: list[SourceSegment] = []
    section_idx = 1
    current: list[str] = []
    char_acc = 0
    for block in blocks:
        current.append(block)
        char_acc += len(block)
        if char_acc >= 2000:
            segments.append(SourceSegment(locator=f"Section {section_idx}", text="\n".join(current)))
            section_idx += 1
            current = []
            char_acc = 0
    if current:
        segments.append(SourceSegment(locator=f"Section {section_idx}", text="\n".join(current)))
    return segments


async def extract_pdf_segments(
    data: bytes,
    *,
    byok: ByokOverride | None = None,
) -> DocumentExtractionResult:
    doc = pymupdf.open(stream=data, filetype="pdf")
    segments: list[SourceSegment] = []
    total_chars = 0
    page_count = 0
    try:
        page_count = len(doc)
        for idx, page in enumerate(doc, start=1):
            text = (page.get_text("text") or "").strip()
            total_chars += len(text)
            if text:
                segments.append(SourceSegment(locator=f"Page {idx}", text=text))
    finally:
        doc.close()

    avg_chars_per_page = (total_chars / page_count) if page_count > 0 else 0.0
    if avg_chars_per_page >= 50.0 and segments:
        return DocumentExtractionResult(source_type="pdf", segments=segments, used_ocr=False)

    # Scanned / image-only PDF fallback via Gemini Multimodal Vision
    if len(data) > 10 * 1024 * 1024:
        raise ValueError(
            "Scanned PDF detected (>10 MB). Please run OCR or split into smaller chapters under 10 MB."
        )
    b64 = base64.b64encode(data).decode("ascii")
    ocr_prompt = load_prompt("ocr_pdf_v1.md")
    ocr_text = await ocr_pdf_with_gemini(
        f"data:application/pdf;base64,{b64}",
        ocr_prompt,
        byok=byok,
    )
    ocr_segments = _split_ocr_pages(ocr_text)
    return DocumentExtractionResult(source_type="pdf", segments=ocr_segments, used_ocr=True)


def _split_ocr_pages(ocr_text: str) -> list[SourceSegment]:
    matches = list(_PAGE_MARKER_RE.finditer(ocr_text))
    if not matches:
        cleaned = ocr_text.strip()
        return [SourceSegment(locator="Page 1 (OCR)", text=cleaned)] if cleaned else []

    segments: list[SourceSegment] = []
    for i, match in enumerate(matches):
        page_num = match.group(1)
        start = match.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(ocr_text)
        body = ocr_text[start:end].strip()
        if body:
            segments.append(SourceSegment(locator=f"Page {page_num}", text=body))
    return segments


async def extract_uploaded_document(
    filename: str,
    data: bytes,
    *,
    byok: ByokOverride | None = None,
) -> DocumentExtractionResult:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return await extract_pdf_segments(data, byok=byok)
    if lower.endswith((".pptx", ".ppt")):
        return DocumentExtractionResult(source_type="pptx", segments=extract_pptx_segments(data))
    if lower.endswith((".docx", ".doc")):
        return DocumentExtractionResult(source_type="docx", segments=extract_docx_segments(data))
    if lower.endswith((".vtt", ".srt")):
        raw = data.decode("utf-8", errors="ignore")
        return DocumentExtractionResult(source_type="text", segments=parse_vtt_to_segments(raw))
    if lower.endswith((".txt", ".md")):
        raw = data.decode("utf-8", errors="ignore").strip()
        segments = [SourceSegment(locator="Uploaded Text", text=raw)] if raw else []
        return DocumentExtractionResult(source_type="text", segments=segments)

    raise ValueError(
        f"Unsupported file type for '{filename}'. Accepted formats: PDF, PPTX, DOCX, TXT, MD, SRT, VTT."
    )
