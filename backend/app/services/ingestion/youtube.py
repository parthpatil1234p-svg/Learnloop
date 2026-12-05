import re
import tempfile
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import httpx
from youtube_transcript_api import (
    IpBlocked,
    NoTranscriptFound,
    PoTokenRequired,
    RequestBlocked,
    TranscriptsDisabled,
    VideoUnavailable,
    YouTubeRequestFailed,
    YouTubeTranscriptApi,
)
from youtube_transcript_api.proxies import GenericProxyConfig

from app.core.config import get_settings
from app.services.ingestion.chunker import SourceSegment

_YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_VTT_TIMESTAMP_RE = re.compile(r"^(\d{2}:)?\d{2}:\d{2}\.\d{3}\s+-->")
_GEMINI_LINE_RE = re.compile(
    r"^\s*(?:[-*]\s*)?\[(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[-–]\s*\d{1,2}:\d{2}(?::\d{2})?)?)\]\s*(.+)$"
)


@dataclass(frozen=True)
class YouTubeExtractionResult:
    video_id: str
    status: str  # "ready" | "needs_transcript"
    title: str
    segments: list[SourceSegment]
    error_code: str | None = None
    error_message: str | None = None


def extract_youtube_video_id(url: str) -> str | None:
    """Parse standard, youtu.be, shorts, live, and embed YouTube URLs into an 11-char ID."""
    raw = url.strip()
    if _YOUTUBE_ID_RE.match(raw):
        return raw

    parsed = urlparse(raw)
    host = parsed.netloc.lower()
    if "youtu.be" in host:
        candidate = parsed.path.lstrip("/").split("/")[0]
        return candidate if _YOUTUBE_ID_RE.match(candidate) else None

    if "youtube.com" in host or "youtube-nocookie.com" in host:
        qs = parse_qs(parsed.query)
        if "v" in qs and qs["v"]:
            candidate = qs["v"][0]
            return candidate if _YOUTUBE_ID_RE.match(candidate) else None
        parts = [p for p in parsed.path.split("/") if p]
        for idx, part in enumerate(parts):
            if part in {"shorts", "live", "embed", "v"} and idx + 1 < len(parts):
                candidate = parts[idx + 1]
                return candidate if _YOUTUBE_ID_RE.match(candidate) else None
    return None


def _format_mm_ss(seconds: float) -> str:
    total = max(0, int(seconds))
    mins, secs = divmod(total, 60)
    hours, mins = divmod(mins, 60)
    if hours > 0:
        return f"{hours:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def _group_transcript_snippets(snippets: list[dict[str, object]], window_seconds: int = 90) -> list[SourceSegment]:
    """Group granular 3-5 second caption lines into ~90-second timestamped study segments."""
    if not snippets:
        return []
    segments: list[SourceSegment] = []
    bucket_text: list[str] = []
    bucket_start = float(snippets[0].get("start", 0.0))
    last_ts = bucket_start

    for item in snippets:
        start = float(item.get("start", 0.0))
        text = str(item.get("text", "")).replace("\n", " ").strip()
        if not text:
            continue
        if bucket_text and (start - bucket_start) >= window_seconds:
            locator = f"{_format_mm_ss(bucket_start)}–{_format_mm_ss(last_ts)}"
            segments.append(SourceSegment(locator=locator, text=" ".join(bucket_text)))
            bucket_text = []
            bucket_start = start
        bucket_text.append(text)
        last_ts = start

    if bucket_text:
        locator = f"{_format_mm_ss(bucket_start)}–{_format_mm_ss(last_ts)}"
        segments.append(SourceSegment(locator=locator, text=" ".join(bucket_text)))

    return segments


def _try_yt_dlp_subtitles(video_url: str) -> tuple[str | None, list[SourceSegment]]:
    """Fallback metadata & subtitle extractor using yt-dlp without downloading video media."""
    try:
        import yt_dlp
    except ImportError:
        return None, []

    settings = get_settings()
    with tempfile.TemporaryDirectory() as tmpdir:
        ydl_opts: dict[str, object] = {
            "skip_download": True,
            "writesubtitles": True,
            "writeautomaticsub": True,
            "subtitleslangs": ["en", "en-US", "en-GB"],
            "subtitlesformat": "vtt",
            "outtmpl": str(Path(tmpdir) / "%(id)s.%(ext)s"),
            "quiet": True,
            "no_warnings": True,
            "socket_timeout": 4,
            "retries": 0,
            "extractor_retries": 0,
            "fragment_retries": 0,
            "extractor_args": {"youtube": {"player_client": ["android_vr"]}},
        }
        if settings.youtube_proxy_url:
            ydl_opts["proxy"] = settings.youtube_proxy_url
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(video_url, download=True)
            title = info.get("title") if isinstance(info, dict) else None
            vtt_files = list(Path(tmpdir).glob("*.vtt"))
            if not vtt_files:
                return title, []
            segments = parse_vtt_to_segments(vtt_files[0].read_text(encoding="utf-8", errors="ignore"))
            return title, segments
        except Exception:
            return None, []


def parse_vtt_to_segments(raw_vtt: str) -> list[SourceSegment]:
    """Parse WebVTT / SRT subtitle text into clean deduplicated segments."""
    lines: list[str] = []
    seen_recent: set[str] = set()
    for raw_line in raw_vtt.splitlines():
        line = raw_line.strip()
        if not line or line.startswith(("WEBVTT", "Kind:", "Language:", "NOTE")) or line.isdigit():
            continue
        if _VTT_TIMESTAMP_RE.match(line) or "-->" in line:
            continue
        cleaned = re.sub(r"<[^>]+>", "", line).strip()
        if cleaned and cleaned not in seen_recent:
            lines.append(cleaned)
            seen_recent.add(cleaned)
            if len(seen_recent) > 10:
                seen_recent.clear()
    text = " ".join(lines)
    return [SourceSegment(locator="Video Transcript", text=text)] if text else []


def extract_youtube_transcript(url: str, custom_title: str | None = None) -> YouTubeExtractionResult:
    """
    Multi-tier YouTube extraction cascade:
    1. youtube-transcript-api v1.x instance fetch (with optional proxy)
    2. yt-dlp subtitle-only fallback
    3. Graceful `needs_transcript` status on cloud IP blocks / disabled captions
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("Invalid YouTube URL. Supported formats: youtube.com/watch?v=..., youtu.be/..., /shorts/...")

    settings = get_settings()
    proxy_cfg = (
        GenericProxyConfig(http_url=settings.youtube_proxy_url, https_url=settings.youtube_proxy_url)
        if settings.youtube_proxy_url
        else None
    )

    title = custom_title or f"YouTube Lecture ({video_id})"
    try:
        ytt_api = YouTubeTranscriptApi(proxy_config=proxy_cfg)
        fetched = ytt_api.fetch(video_id, languages=("en", "en-US", "en-GB", "hi"))
        raw_snippets: list[dict[str, object]] = []
        for item in fetched:
            if isinstance(item, dict):
                raw_snippets.append(item)
            else:
                raw_snippets.append({"text": getattr(item, "text", ""), "start": getattr(item, "start", 0.0)})
        segments = _group_transcript_snippets(raw_snippets)
        if segments:
            return YouTubeExtractionResult(
                video_id=video_id,
                status="ready",
                title=title,
                segments=segments,
            )
    except VideoUnavailable:
        return YouTubeExtractionResult(
            video_id=video_id,
            status="needs_transcript",
            title=title,
            segments=[],
            error_code="VIDEO_UNAVAILABLE",
            error_message=(
                "This YouTube video appears private, deleted, or unavailable. "
                "Verify the link or paste the transcript manually below."
            ),
        )
    except (IpBlocked, RequestBlocked, PoTokenRequired) as exc:
        yt_title, fallback_segments = _try_yt_dlp_subtitles(
            f"https://www.youtube.com/watch?v={video_id}"
        )
        if fallback_segments:
            return YouTubeExtractionResult(
                video_id=video_id,
                status="ready",
                title=custom_title or yt_title or title,
                segments=fallback_segments,
            )
        return YouTubeExtractionResult(
            video_id=video_id,
            status="needs_transcript",
            title=custom_title or yt_title or title,
            segments=[],
            error_code="YOUTUBE_IP_BLOCKED",
            error_message=(
                f"YouTube blocked automated caption fetching from the cloud server ({type(exc).__name__}). "
                "Paste the video transcript or upload an .srt/.vtt caption file below to continue immediately."
            ),
        )
    except (TranscriptsDisabled, NoTranscriptFound) as exc:
        return YouTubeExtractionResult(
            video_id=video_id,
            status="needs_transcript",
            title=title,
            segments=[],
            error_code="NO_CAPTIONS",
            error_message=(
                f"No captions were available for this video ({type(exc).__name__}). "
                "Paste a transcript or lecture notes below to generate study materials."
            ),
        )
    except YouTubeRequestFailed as exc:
        return YouTubeExtractionResult(
            video_id=video_id,
            status="needs_transcript",
            title=title,
            segments=[],
            error_code="YOUTUBE_REQUEST_FAILED",
            error_message=(
                f"YouTube returned an error while fetching captions: {exc.reason}. "
                "You can paste the transcript manually to continue."
            ),
        )

    return YouTubeExtractionResult(
        video_id=video_id,
        status="needs_transcript",
        title=title,
        segments=[],
        error_code="EMPTY_TRANSCRIPT",
        error_message="Transcript came back empty. Paste the transcript text to proceed.",
    )


def parse_gemini_timestamped_transcript(raw_text: str) -> list[SourceSegment]:
    """Parse Gemini `[MM:SS-MM:SS] ...` study transcript output into citation-ready SourceSegments."""
    segments: list[SourceSegment] = []
    current_locator: str | None = None
    buffer: list[str] = []

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        match = _GEMINI_LINE_RE.match(line)
        if match:
            if current_locator and buffer:
                segments.append(SourceSegment(locator=current_locator, text=" ".join(buffer)))
            current_locator = match.group(1).replace(" ", "")
            buffer = [match.group(2).strip()]
        elif current_locator:
            buffer.append(line)
        else:
            buffer.append(line)

    if buffer:
        segments.append(SourceSegment(locator=current_locator or "Video Lecture", text=" ".join(buffer)))

    return [seg for seg in segments if seg.text.strip()]


async def fetch_youtube_oembed(video_id: str) -> tuple[str | None, bool]:
    """Check public video availability and fetch exact YouTube title via oEmbed."""
    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            resp = await client.get(
                "https://www.youtube.com/oembed",
                params={"url": f"https://www.youtube.com/watch?v={video_id}", "format": "json"},
            )
        if resp.status_code in {401, 403, 404}:
            return None, True
        if resp.status_code == 200:
            data = resp.json()
            title = str(data.get("title") or "").strip() or None
            return title, False
    except Exception:
        pass
    return None, False


async def _transcribe_youtube_with_gemini(
    video_id: str,
    *,
    api_key: str,
    model: str = "gemini-3.5-flash-lite",
) -> tuple[list[SourceSegment], bool]:
    """
    Use Gemini's native public YouTube URL understanding (`fileData.fileUri`) inside Google's
    network as a free server-side fallback when cloud datacenter IPs trigger `IpBlocked`.
    """
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "fileData": {"fileUri": f"https://www.youtube.com/watch?v={video_id}"},
                        "videoMetadata": {"fps": 0.05, "startOffset": "0s", "endOffset": "1200s"},
                    },
                    {
                        "text": (
                            "Extract detailed, chronological study transcript notes from the spoken audio and key visual "
                            "formulas/slides in this lecture. Format each 1-2 minute section on its own line starting strictly with:\n"
                            "[MM:SS-MM:SS] <detailed explanation, definitions, equations, and examples covered in that span>"
                        )
                    },
                ]
            }
        ],
        "generationConfig": {
            "mediaResolution": "MEDIA_RESOLUTION_LOW",
            "temperature": 0.1,
            "maxOutputTokens": 4096,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(endpoint, params={"key": api_key}, json=payload)
        if resp.status_code == 403:
            return [], True
        if resp.status_code != 200:
            return [], False
        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            return [], False
        parts = (candidates[0].get("content") or {}).get("parts") or []
        raw_text = "\n".join(str(p.get("text") or "") for p in parts if isinstance(p, dict)).strip()
        if not raw_text:
            return [], False
        return parse_gemini_timestamped_transcript(raw_text), False
    except Exception:
        return [], False


async def fallback_youtube_with_gemini(
    result: YouTubeExtractionResult,
    *,
    custom_title: str | None = None,
    byok_api_key: str | None = None,
) -> YouTubeExtractionResult:
    """
    Enrich blocked/captionless public YouTube results via oEmbed availability + Gemini native
    YouTube URL transcription so public lectures succeed on cloud hosts without paid proxies.
    """
    if result.status == "ready" or result.error_code == "VIDEO_UNAVAILABLE":
        return result

    oembed_title, oembed_unavailable = await fetch_youtube_oembed(result.video_id)
    resolved_title = custom_title or oembed_title or result.title
    if oembed_unavailable:
        return YouTubeExtractionResult(
            video_id=result.video_id,
            status="needs_transcript",
            title=resolved_title,
            segments=[],
            error_code="VIDEO_UNAVAILABLE",
            error_message=(
                "This YouTube video appears private, deleted, or unavailable. "
                "Verify the link or paste the transcript manually below."
            ),
        )

    settings = get_settings()
    api_key = byok_api_key or settings.gemini_api_key
    if not api_key:
        return YouTubeExtractionResult(
            video_id=result.video_id,
            status=result.status,
            title=resolved_title,
            segments=result.segments,
            error_code=result.error_code,
            error_message=result.error_message,
        )

    gemini_model = (
        settings.primary_llm_model.split("/", 1)[1]
        if settings.primary_llm_model.startswith("gemini/")
        else "gemini-3.5-flash-lite"
    )
    segments, gem_unavailable = await _transcribe_youtube_with_gemini(
        result.video_id,
        api_key=api_key,
        model=gemini_model,
    )
    if gem_unavailable:
        return YouTubeExtractionResult(
            video_id=result.video_id,
            status="needs_transcript",
            title=resolved_title,
            segments=[],
            error_code="VIDEO_UNAVAILABLE",
            error_message=(
                "This YouTube video is private, age/region-restricted, or unavailable to Gemini. "
                "Paste the transcript or upload captions manually below."
            ),
        )
    if segments:
        return YouTubeExtractionResult(
            video_id=result.video_id,
            status="ready",
            title=resolved_title,
            segments=segments,
        )

    return YouTubeExtractionResult(
        video_id=result.video_id,
        status=result.status,
        title=resolved_title,
        segments=result.segments,
        error_code=result.error_code,
        error_message=result.error_message,
    )
