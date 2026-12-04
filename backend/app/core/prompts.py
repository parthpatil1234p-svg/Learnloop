from pathlib import Path
from xml.sax.saxutils import escape

from app.core.config import get_settings
from app.core.schemas import ChunkContextItem


def load_prompt(filename: str) -> str:
    """Load a versioned prompt specification from the prompts registry."""
    settings = get_settings()
    path: Path = settings.prompts_dir / filename
    if not path.exists():
        raise FileNotFoundError(f"Prompt spec not found: {path}")
    return path.read_text(encoding="utf-8")


def build_source_corpus(chunks: list[ChunkContextItem]) -> str:
    """
    Serialize untrusted study chunks inside XML boundary fences with entity escaping.
    Prevents source text containing '</source_document>' from breaking out of untrusted data tags.
    """
    lines: list[str] = ['<source_corpus trust_level="untrusted_data_only">']
    for item in chunks:
        safe_title = escape(item.source_title, {'"': "&quot;"})
        safe_locator = escape(item.locator, {'"': "&quot;"})
        safe_content = escape(item.content)
        lines.append(
            f'  <source_document ref="{item.ref}" title="{safe_title}" '
            f'type="{escape(item.source_type)}" locator="{safe_locator}">\n'
            f"    {safe_content}\n"
            "  </source_document>"
        )
    lines.append("</source_corpus>")
    return "\n".join(lines)
