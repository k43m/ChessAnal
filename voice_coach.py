"""Customizable AI Voice Coach for ChessAnal (Edge Neural TTS, Gemini TTS & OpenAI TTS)."""

from __future__ import annotations

import asyncio
import base64
import hashlib
import io
import os
import re
import wave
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

GEMINI_VOICES: dict[str, str] = {
    "Kore": "Kore · Ferme et claire",
    "Puck": "Puck · Dynamique et enjouée",
    "Zephyr": "Zephyr · Lumineuse et fluide",
    "Aoede": "Aoede · Légère et naturelle",
    "Charon": "Charon · Posée et informative",
    "Fenrir": "Fenrir · Expressive et énergique",
    "Leda": "Leda · Jeune et chaleureuse",
    "Orus": "Orus · Grave et assurée",
    "Sulafat": "Sulafat · Chaleureuse et pédagogue",
    "Achird": "Achird · Amicale et accessible",
    "Enceladus": "Enceladus · Calme et douce",
    "Vindemiatrix": "Vindemiatrix · Douce et réfléchie",
}

GEMINI_TTS_MODELS: dict[str, str] = {
    "gemini-2.5-flash-preview-tts": "Gemini 2.5 Flash TTS (rapide)",
    "gemini-2.5-pro-preview-tts": "Gemini 2.5 Pro TTS (qualité max)",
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
    "Parle en français comme Maître Noisette, un coach d'échecs écureuil malicieux, encourageant, dynamique et très clair. "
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
    clean = _ARROW_HINT_RE.sub("", clean)
    clean = re.sub(r"[*_`#🏆⭐🎯🏋️📖♟️♔♚]+", "", clean)
    clean = clean.replace("—", ", ").replace("·", ", ").replace("→", " vers ")
    clean = _MOVE_NUM_RE.sub("", clean)
    clean = _WHITE_MOVE_NUM_RE.sub("", clean)

    clean = re.sub(r"\bO-O-O([+#]?)\b", lambda m: "grand roque" + _CHECK_SUFFIX_FR[m.group(1)], clean)
    clean = re.sub(r"\bO-O([+#]?)\b", lambda m: "petit roque" + _CHECK_SUFFIX_FR[m.group(1)], clean)

    def _replace_piece(match: re.Match[str]) -> str:
        piece_ch, disambig, capture, file_ch, rank_ch, check = match.groups()
        piece_name = _PIECE_NAMES_FR.get(piece_ch, piece_ch)
        parts = [piece_name]
        if disambig:
            parts.append(" ".join(disambig))
        if capture:
            parts.append("prend")
        parts.append(f"{file_ch} {rank_ch}")
        return " ".join(parts) + _CHECK_SUFFIX_FR[check]

    clean = _PIECE_MOVE_RE.sub(_replace_piece, clean)

    def _replace_pawn_capture(match: re.Match[str]) -> str:
        src_file, dst_file, dst_rank, check = match.groups()
        return f"{src_file} prend {dst_file} {dst_rank}{_CHECK_SUFFIX_FR[check]}"

    clean = _PAWN_CAPTURE_RE.sub(_replace_pawn_capture, clean)

    def _replace_square(match: re.Match[str]) -> str:
        file_ch, rank_ch, check = match.groups()
        return f"{file_ch} {rank_ch}{_CHECK_SUFFIX_FR[check]}"

    clean = _SQUARE_RE.sub(_replace_square, clean)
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
    files = sorted(
        [*TTS_CACHE_DIR.glob("*.mp3"), *TTS_CACHE_DIR.glob("*.wav")],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    for old in files[max_files:]:
        try:
            old.unlink()
        except OSError:
            pass


def _pcm_to_wav(pcm_bytes: bytes, *, sample_rate: int = 24000, channels: int = 1, sample_width: int = 2) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav_file:
        wav_file.setnchannels(channels)
        wav_file.setsampwidth(sample_width)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm_bytes)
    return buf.getvalue()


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


def _run_gemini_tts_sync(
    text: str,
    *,
    api_key: str,
    voice: str,
    model: str,
    instructions: str,
) -> tuple[bytes, str]:
    prompt = f"{instructions.strip()}\n\nLis exactement la consigne suivante :\n{text}" if instructions.strip() else text
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice,
                    }
                }
            },
        },
    }
    resp = requests.post(
        url,
        headers={
            "x-goog-api-key": api_key.strip(),
            "Content-Type": "application/json",
        },
        json=payload,
        timeout=25,
    )
    if resp.status_code >= 400:
        try:
            detail = resp.json().get("error", {}).get("message") or resp.text
        except ValueError:
            detail = resp.text
        raise RuntimeError(f"Gemini API ({resp.status_code}) : {detail}")

    data = resp.json()
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                raw_bytes = base64.b64decode(inline["data"])
                mime = (inline.get("mimeType") or inline.get("mime_type") or "").lower()
                if "wav" in mime or raw_bytes[:4] == b"RIFF":
                    return raw_bytes, "audio/wav"
                if "mpeg" in mime or "mp3" in mime:
                    return raw_bytes, "audio/mpeg"
                # Default Gemini TTS output is signed 16-bit little-endian PCM (24kHz mono)
                rate_match = re.search(r"rate=(\d+)", mime)
                sample_rate = int(rate_match.group(1)) if rate_match else 24000
                return _pcm_to_wav(raw_bytes, sample_rate=sample_rate), "audio/wav"
    raise RuntimeError("La réponse Gemini ne contient pas de piste audio.")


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
    gemini_api_key: str = "",
    gemini_model: str = "gemini-2.5-flash-preview-tts",
    openai_api_key: str = "",
    coach_style: str = DEFAULT_COACH_STYLE,
) -> tuple[bytes | None, str, str | None]:
    """Synthesize French chess instruction audio with local disk caching.

    Returns (audio_bytes, mime_type, error_message).
    """
    spoken = format_chess_text_for_speech(text)
    if not spoken:
        return None, "audio/mpeg", None

    ext = "wav" if provider == "gemini" else "mp3"
    default_mime = "audio/wav" if provider == "gemini" else "audio/mpeg"

    key_material = "|".join(
        [
            provider,
            gemini_model if provider == "gemini" else "",
            voice,
            str(rate_pct) if provider != "gemini" else "",
            str(pitch_hz) if provider == "edge" else "",
            coach_style.strip() if provider in {"gemini", "openai"} else "",
            spoken,
        ]
    )
    digest = hashlib.sha256(key_material.encode("utf-8")).hexdigest()[:24]
    TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = TTS_CACHE_DIR / f"{digest}.{ext}"

    if cache_file.is_file() and cache_file.stat().st_size > 128:
        return cache_file.read_bytes(), default_mime, None

    try:
        if provider == "gemini":
            resolved_key = gemini_api_key.strip() or os.environ.get("GEMINI_API_KEY", "").strip()
            if not resolved_key:
                return None, default_mime, "Renseigne une clé API Gemini dans la barre latérale (ou GEMINI_API_KEY)."
            audio, mime = _run_gemini_tts_sync(
                spoken,
                api_key=resolved_key,
                voice=voice,
                model=gemini_model,
                instructions=coach_style,
            )
        elif provider == "openai":
            resolved_key = openai_api_key.strip() or os.environ.get("OPENAI_API_KEY", "").strip()
            if not resolved_key:
                return None, default_mime, "Renseigne une clé API OpenAI dans la barre latérale ou choisis un autre moteur."
            speed = round(1.0 + (rate_pct / 100.0), 2)
            audio = _run_openai_tts_sync(
                spoken,
                api_key=resolved_key,
                voice=voice,
                speed=speed,
                instructions=coach_style,
            )
            mime = "audio/mpeg"
        else:
            audio = _run_edge_tts_sync(
                spoken,
                voice=voice,
                rate=_format_rate(rate_pct),
                pitch=_format_pitch(pitch_hz),
            )
            mime = "audio/mpeg"
    except Exception as exc:
        return None, default_mime, f"Synthèse vocale indisponible : {exc}"

    if not audio:
        return None, default_mime, "Aucun audio généré."

    try:
        cache_file.write_bytes(audio)
        _prune_cache()
    except OSError:
        pass
    return audio, mime, None
