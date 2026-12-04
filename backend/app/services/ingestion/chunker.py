from dataclasses import dataclass


@dataclass(frozen=True)
class SourceSegment:
    locator: str
    text: str


@dataclass(frozen=True)
class TextChunk:
    chunk_index: int
    locator: str
    content: str


def chunk_segments(
    segments: list[SourceSegment],
    *,
    max_chars: int = 2400,
    overlap_chars: int = 350,
) -> list[TextChunk]:
    """
    Split located educational segments (pages, slides, or timestamp windows) into
    overlapping chunks while preserving each chunk's primary source locator.
    """
    chunks: list[TextChunk] = []
    chunk_idx = 0

    for segment in segments:
        cleaned = " ".join(segment.text.split())
        if not cleaned:
            continue

        if len(cleaned) <= max_chars:
            chunks.append(TextChunk(chunk_index=chunk_idx, locator=segment.locator, content=cleaned))
            chunk_idx += 1
            continue

        start = 0
        while start < len(cleaned):
            end = min(start + max_chars, len(cleaned))
            if end < len(cleaned):
                split_at = cleaned.rfind(". ", start + max_chars // 2, end)
                if split_at != -1:
                    end = split_at + 1
            piece = cleaned[start:end].strip()
            if piece:
                chunks.append(TextChunk(chunk_index=chunk_idx, locator=segment.locator, content=piece))
                chunk_idx += 1
            if end >= len(cleaned):
                break
            start = max(end - overlap_chars, start + 1)

    return chunks
