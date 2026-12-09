"""Customizable AI Voice Coach for ChessAnal (Edge Neural TTS + optional OpenAI TTS)."""

from __future__ import annotations

import asyncio
import hashlib
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

import requests

TTS_CACHE_DIR = Path(__file__).parent / ".tts_cache"
_EXECUTOR = ThreadPoolExecutor(max_workers=2)

EDGE_VOICES: dict[str, str] = {
    "fr-FR-VivienneMultilingualNeural": "Vivienne · Coach naturelle (FR)",
    "fr-FR-RemyMultilingualNeural": "Rémy · Coach dynamique (FR)",
    "fr-FR-DeniseNeural": "Denise · Voix claire et posée (FR)",
    "fr-FR-HenriNeural": "Henri · Voix grave et calme (FR)",
    "fr-FR-EloiseNeural": "Éloïse · Voix douce / Junior (FR)",
    "fr-CA-SylvieNeural": "Sylvie · Voix chaleureuse (CA)",
    "fr-CA-AntoineNeural": "Antoine · Coach énergique (CA)",
    "fr-CH-ArianeNeural": "Ariane · Voix posée (CH)",
    "fr-BE-CharlineNeural": "Charline · Voix fluide (BE)",
}

OPENAI_VOICES: dict[str, str] = {
    "coral": "Coral · Chaleureuse et expressive",
    "sage": "Sage · Pédagogue et calme",
    "alloy": "Alloy · Neutre et claire",
    "ash": "Ash · Coach masculin posé",
    "ballad": "Ballad · Narrative et fluide",
    "nova": "Nova · Dynamique et moderne",
    "onyx": "Onyx · Grave et assurée",
    "shimmer": "Shimmer · Douce et lumineuse",
}

DEFAULT_COACH_STYLE = (
    "Parle en français comme un coach d'échecs bienveillant, dynamique et très clair. "
    "Articule bien les cases et les noms de pièces."
)

_PIECE_NAMES_FR: dict[str, str] = {
    "N": "Cavalier",
    "C": "Cavalier",
    "B": "Fou",
    "F": "Fou",
    "R": "Tour",
    "T": "Tour",
    "Q": "Dame",
    "D": "Dame",
    "K": "Roi",
}

_CHECK_SUFFIX_FR: dict[str, str] = {
    "+": " échec",
    "#": " échec et mat",
    "": "",
}

_PIECE_MOVE_RE = re.compile(
    r"(?<![A-Za-zÀ-ÿ])([NBRQKCFDT])([a-h]?[1-8]?)(x?)([a-h])([1-8])([+#]?)(?![A-Za-zÀ-ÿ0-9])"
)
_PAWN_CAPTURE_RE = re.compile(
    r"(?<![A-Za-zÀ-ÿ])([a-h])x([a-h])([1-8])([+#]?)(?![A-Za-zÀ-ÿ0-9])"
)
_SQUARE_RE = re.compile(
    r"(?<![A-Za-zÀ-ÿ0-9])([a-h])([1-8])([+#]?)(?![A-Za-zÀ-ÿ0-9])"
)
_ARROW_HINT_RE = re.compile(r"\s*\(`?[a-h][1-8]\s*(?:→|->)\s*[a-h][1-8]`?\)")
_MOVE_NUM_RE = re.compile(r"\b(\d+)\.\.\.\s*")
_WHITE_MOVE_NUM_RE = re.compile(r"\b(\d+)\.(?=[A-Za-z])")


def format_chess_text_for_speech(text: str) -> str:
    """Convert chess markdown/SAN instructions into natural spoken French."""
    if not text:
        return ""

    clean = text
    # Remove UCI arrow annotations like (`g1 → f3`)
    clean = _ARROW_HINT_RE.sub("", clean)
    # Remove markdown formatting & icons
    clean = re.sub(r"[*_`#🏆⭐🎯🏋️📖♟️♔♚]+", "", clean)
    clean = clean.replace("—", ", ").replace("·", ", ").replace("→", " vers ")
    # Normalize move numbering prefixes like 2...Cf6 or 3.e5
    clean = _MOVE_NUM_RE.sub("", clean)
    clean = _WHITE_MOVE_NUM_RE.sub("", clean)

    # Castling first
    clean = re.sub(r"\bO-O-O([+#]?)\b", lambda m: "grand roque" + _CHECK_SUFFIX_FR[m.group(1)], clean)
    clean = re.sub(r"\bO-O([+#]?)\b", lambda m: "petit roque" + _CHECK_SUFFIX_FR[m.group(1)], clean)

    # Piece moves (English & French SAN)
    def _replace_piece(match: re.Match[str]) -> str:
        piece_ch, disambig, capture, file_ch, rank_ch, check = match.groups()
        piece_name = _PIECE_NAMES_FR.get(piece_ch, piece_ch)
        parts = [piece_name]
        if disambig:
            parts.append(" ".join(disambig))
        if capture:
            parts.append("prend")
        parts.append(f"{file_ch} {rank_ch}")
        spoken = " ".join(parts)
        return spoken + _CHECK_SUFFIX_FR[check]

    clean = _PIECE_MOVE_RE.sub(_replace_piece, clean)

    # Pawn captures like cxd4, exd5
    def _replace_pawn_capture(match: re.Match[str]) -> str:
        src_file, dst_file, dst_rank, check = match.groups()
        return f"{src_file} prend {dst_file} {dst_rank}{_CHECK_SUFFIX_FR[check]}"

    clean = _PAWN_CAPTURE_RE.sub(_replace_pawn_capture, clean)

    # Standalone squares / pawn moves like e4, c5, d5
    def _replace_square(match: re.Match[str]) -> str:
        file_ch, rank_ch, check = match.groups()
        return f"{file_ch} {rank_ch}{_CHECK_SUFFIX_FR[check]}"

    clean = _SQUARE_RE.sub(_replace_square, clean)

    # Tidy whitespace
    clean = re.sub(r"\s+", " ", clean).strip()
    clean = re.sub(r"\s+([,.;:!?])", r"\1", clean)
    return clean


def _format_rate(rate_pct: int) -> str:
    clamped = max(-30, min(40, int(rate_pct)))
    return f"+{clamped}%" if clamped >= 0 else f"{clamped}%"


def _format_pitch(pitch_hz: int) -> str:
    clamped = max(-10, min(10, int(pitch_hz)))
    return f"+{clamped}Hz" if clamped >= 0 else f"{clamped}Hz"


def _prune_cache(max_files: int = 250) -> None:
    if not TTS_CACHE_DIR.is_dir():
        return
    files = sorted(TTS_CACHE_DIR.glob("*.mp3"), key=lambda p: p.stat().st_mtime, reverse=True)
    for old in files[max_files:]:
        try:
            old.unlink()
        except OSError:
            pass


async def _edge_tts_bytes(text: str, voice: str, rate: str, pitch: str) -> bytes:
    import edge_tts

    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    chunks: list[bytes] = []
    async for chunk in communicate.stream():
        if chunk.get("type") == "audio" and chunk.get("data"):
            chunks.append(chunk["data"])
    return b"".join(chunks)


def _run_edge_tts_sync(text: str, voice: str, rate: str, pitch: str) -> bytes:
    def _runner() -> bytes:
        return asyncio.run(_edge_tts_bytes(text, voice, rate, pitch))

    future = _EXECUTOR.submit(_runner)
    return future.result(timeout=15)


def _run_openai_tts_sync(
    text: str,
    *,
    api_key: str,
    voice: str,
    speed: float,
    instructions: str,
) -> bytes:
    payload: dict[str, Any] = {
        "model": "gpt-4o-mini-tts",
        "voice": voice,
        "input": text,
        "response_format": "mp3",
        "speed": max(0.5, min(1.5, float(speed))),
    }
    if instructions.strip():
        payload["instructions"] = instructions.strip()
    resp = requests.post(
        "https://api.openai.com/v1/audio/speech",
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Content-Type": "application/json",
        },
        json=payload,
        timeout=20,
    )
    resp.raise_for_status()
    return resp.content


def synthesize_speech(
    text: str,
    *,
    provider: str = "edge",
    voice: str = "fr-FR-VivienneMultilingualNeural",
    rate_pct: int = 5,
    pitch_hz: int = 0,
    openai_api_key: str = "",
    coach_style: str = DEFAULT_COACH_STYLE,
) -> tuple[bytes | None, str | None]:
    """Synthesize French chess instruction audio with local disk caching.

    Returns (mp3_bytes, error_message).
    """
    spoken = format_chess_text_for_speech(text)
    if not spoken:
        return None, None

    key_material = "|".join(
        [
            provider,
            voice,
            str(rate_pct),
            str(pitch_hz),
            coach_style.strip() if provider == "openai" else "",
            spoken,
        ]
    )
    digest = hashlib.sha256(key_material.encode("utf-8")).hexdigest()[:24]
    TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = TTS_CACHE_DIR / f"{digest}.mp3"

    if cache_file.is_file() and cache_file.stat().st_size > 128:
        return cache_file.read_bytes(), None

    try:
        if provider == "openai":
            if not openai_api_key.strip():
                return None, "Renseigne une clé API OpenAI dans la barre latérale ou utilise la voix IA gratuite."
            speed = round(1.0 + (rate_pct / 100.0), 2)
            audio = _run_openai_tts_sync(
                spoken,
                api_key=openai_api_key,
                voice=voice,
                speed=speed,
                instructions=coach_style,
            )
        else:
            audio = _run_edge_tts_sync(
                spoken,
                voice=voice,
                rate=_format_rate(rate_pct),
                pitch=_format_pitch(pitch_hz),
            )
    except Exception as exc:
        return None, f"Synthèse vocale indisponible : {exc}"

    if not audio:
        return None, "Aucun audio généré."

    try:
        cache_file.write_bytes(audio)
        _prune_cache()
    except OSError:
        pass
    return audio, None
