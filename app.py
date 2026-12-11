"""Local Chess.com performance dashboard."""

from __future__ import annotations

import io
import random
import re
import threading
from collections import Counter, defaultdict
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse
from uuid import uuid4

import chess
import chess.engine
import chess.pgn
import chess.svg
import pandas as pd
import requests
import streamlit as st
import streamlit.components.v1 as components

from academy_ui import render_academy_ui
from achievements import (
    CHESSNUTS_SHOP,
    buy_or_equip_shop_item,
    evaluate_gamification,
    record_chessnuts_event,
)
from blunder_radar import fetch_lichess_games, run_blunder_radar
from chessly_course_ui import chessnuts_course_navigator
from gist_sync import (
    DEFAULT_PROFILE,
    get_last_bg_status,
    load_sync_config,
    save_sync_config,
    sync_with_gist,
)
from voice_coach import (
    DEFAULT_COACH_STYLE,
    EDGE_VOICES,
    GEMINI_TTS_MODELS,
    GEMINI_VOICES,
    OPENAI_VOICES,
    synthesize_speech,
)
from opening_trainer import (
    HISTORY_PATH,
    LIBRARY_PATH,
    build_course_view_data,
    choose_opponent_reply,
    clear_history,
    delete_mistake,
    detect_variation,
    elo_mode_description,
    evaluate_user_move,
    fen_key,
    get_chapter_by_id,
    get_chapter_progress,
    get_chapters,
    get_opening_by_id,
    get_study_by_id,
    get_unmastered_mistakes,
    get_weak_openings_summary,
    load_history,
    load_opening_library,
    mark_chapter_quiz,
    mark_mistake_mastered,
    mark_study_step,
    pick_stockfish_elo_move,
    record_mistake,
    record_rework_success,
    record_session,
    save_history,
)

API_ROOT = "https://api.chess.com/pub/player"
HEADERS = {"User-Agent": "ChessNuts-local/1.0 (personal chess analysis)"}
DEFAULT_STOCKFISH = Path(__file__).parent / "stockfish-windows-x86-64-universal" / "stockfish" / "stockfish-windows-x86-64-universal.exe"
DEFAULT_USERNAME = "HK43M"
LOGO_PATH = Path(__file__).parent / "mobile" / "logo.png"


@st.cache_data(ttl=3600, show_spinner=False)
def fetch_archives(username: str) -> list[str]:
    response = requests.get(f"{API_ROOT}/{username}/games/archives", headers=HEADERS, timeout=20)
    if response.status_code == 404:
        raise ValueError("Pseudo Chess.com introuvable, ou profil inaccessible.")
    response.raise_for_status()
    return response.json().get("archives", [])


@st.cache_data(ttl=3600, show_spinner=False)
def fetch_month(url: str) -> str:
    response = requests.get(f"{url}/pgn", headers=HEADERS, timeout=30)
    response.raise_for_status()
    return response.text


def load_games(username: str, months: int, max_games: int) -> list[chess.pgn.Game]:
    archives = fetch_archives(username)
    selected = archives[-months:] if months else archives
    all_games: list[chess.pgn.Game] = []
    for url in reversed(selected):
        pgn = fetch_month(url)
        stream = io.StringIO(pgn)
        while game := chess.pgn.read_game(stream):
            all_games.append(game)
    all_games.sort(key=lambda g: g.headers.get("Date", "0000.00.00"), reverse=True)
    return all_games[:max_games]


def player_result(game: chess.pgn.Game, username: str) -> str:
    white = game.headers.get("White", "").casefold() == username.casefold()
    result = game.headers.get("Result", "*")
    if result == "*":
        return "En cours"
    if result == "1/2-1/2":
        return "Nulle"
    won = (result == "1-0") == white
    return "Victoire" if won else "Défaite"


def get_opening_name(headers: chess.pgn.Headers) -> str:
    """Chess.com PGNs often provide ECOUrl instead of an Opening header."""
    name = headers.get("Opening", "").strip()
    if name:
        return name

    eco_url = headers.get("ECOUrl", "").strip()
    if eco_url:
        slug = unquote(urlparse(eco_url).path.rstrip("/").split("/")[-1])
        # Chess.com sometimes appends the move that defines a variation.
        slug = re.sub(r"-\d+\.{1,3}.*$", "", slug)
        readable = re.sub(r"\s+", " ", slug.replace("-", " ")).strip()
        if readable:
            return readable.title()

    eco = headers.get("ECO", "").strip()
    return f"Ouverture ECO {eco}" if eco else "Ouverture inconnue"


def game_rows(games: list[chess.pgn.Game], username: str) -> pd.DataFrame:
    rows = []
    for game in games:
        headers = game.headers
        white = headers.get("White", "").casefold() == username.casefold()
        rating = headers.get("WhiteElo" if white else "BlackElo", "")
        rows.append({
            "Date": headers.get("Date", "????.??.??").replace(".", "-"),
            "Cadence": headers.get("TimeControl", "Inconnue"),
            "Couleur": "Blancs" if white else "Noirs",
            "Résultat": player_result(game, username),
            "Elo": int(rating) if rating.isdigit() else None,
            "Ouverture": (f"{headers.get('ECO')} · " if headers.get("ECO") and get_opening_name(headers) != f"Ouverture ECO {headers.get('ECO')}" else "") + get_opening_name(headers),
            "Coups": game.end().board().fullmove_number,
        })
    return pd.DataFrame(rows)


def engine_review(games: list[chess.pgn.Game], username: str, engine_path: str, depth: int, count: int):
    engine = chess.engine.SimpleEngine.popen_uci(engine_path)
    reviewed, losses, blunders = 0, [], []
    try:
        for game in games[:count]:
            board = game.board()
            is_white = game.headers.get("White", "").casefold() == username.casefold()
            previous_cp = None
            for ply, move in enumerate(game.mainline_moves()):
                mover_is_user = board.turn == (chess.WHITE if is_white else chess.BLACK)
                before = board.copy()
                info_before = engine.analyse(board, chess.engine.Limit(depth=depth))
                score_before = info_before["score"].pov(board.turn).score(mate_score=10000)
                board.push(move)
                info_after = engine.analyse(board, chess.engine.Limit(depth=depth))
                score_after = info_after["score"].pov(before.turn).score(mate_score=10000)
                if mover_is_user:
                    loss = max(0, score_before - score_after)
                    losses.append(loss)
                    if loss >= 250:
                        san = before.san(move)
                        best_move = info_before.get("pv", [None])[0]
                        best_san = before.san(best_move) if best_move else "Inconnu"
                        blunders.append({"Date": game.headers.get("Date", ""), "Couleur": "Blancs" if is_white else "Noirs", "Coup joué": f"{before.fullmove_number}{'.' if is_white else '...'}{san}", "Meilleur coup moteur": best_san, "Perte estimée": f"{loss / 100:.1f} pions", "FEN": before.fen()})
                reviewed += 1
    finally:
        engine.quit()
    return reviewed, losses, blunders


@st.cache_data(show_spinner=False)
def _load_cached_library(_mtime_ns: int) -> dict:
    return load_opening_library()


def cached_opening_library() -> dict:
    mtime = LIBRARY_PATH.stat().st_mtime_ns if LIBRARY_PATH.exists() else 0
    return _load_cached_library(mtime)


def _pick_fallback_move(board: chess.Board) -> chess.Move | None:
    """Lightweight heuristic move picker when Stockfish is not configured."""
    legal = list(board.legal_moves)
    if not legal:
        return None
    piece_val = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
    center = {chess.D4, chess.E4, chess.D5, chess.E5}
    scored: list[tuple[int, chess.Move]] = []
    for mv in legal:
        score = 0
        captured = board.piece_at(mv.to_square)
        if captured:
            attacker = board.piece_at(mv.from_square)
            score += 10 * piece_val.get(captured.piece_type, 0) - piece_val.get(attacker.piece_type if attacker else chess.PAWN, 0)
        if mv.to_square in center:
            score += 3
        if board.gives_check(mv):
            score += 4
        if board.is_castling(mv):
            score += 6
        scored.append((score, mv))
    scored.sort(key=lambda item: item[0], reverse=True)
    top = [mv for _, mv in scored[:3]]
    return random.choice(top)


def _format_move_san(board: chess.Board, move: chess.Move) -> str:
    prefix = f"{board.fullmove_number}. " if board.turn == chess.WHITE else f"{board.fullmove_number}... "
    return f"{prefix}{board.san(move)}"


@st.cache_resource(show_spinner=False)
def _cached_engine_pool(engine_path: str) -> dict[str, Any]:
    return {"engine": None, "lock": threading.Lock(), "path": engine_path}


@contextmanager
def _use_engine(engine_path: str):
    """Reuse a warm Stockfish process across moves instead of spawning per move."""
    if not engine_path or not Path(engine_path).is_file():
        yield None
        return
    pool = _cached_engine_pool(engine_path)
    with pool["lock"]:
        eng = pool["engine"]
        if eng is not None:
            try:
                eng.ping()
            except Exception:
                try:
                    eng.quit()
                except Exception:
                    pass
                eng = None
                pool["engine"] = None
        if eng is None:
            try:
                eng = chess.engine.SimpleEngine.popen_uci(engine_path)
                pool["engine"] = eng
            except (OSError, chess.engine.EngineError):
                eng = None
        yield eng


def _has_engine_file(engine_path: str) -> bool:
    return bool(engine_path and Path(engine_path).is_file())


def _get_voice_settings() -> dict[str, Any]:
    provider = st.session_state.get("voice_provider", "edge")
    if provider == "gemini":
        voice = st.session_state.get("voice_gemini_id", "Kore")
    elif provider == "openai":
        voice = st.session_state.get("voice_openai_id", "coral")
    else:
        custom_id = st.session_state.get("voice_edge_custom", "").strip()
        voice = custom_id or st.session_state.get("voice_edge_id", "fr-FR-VivienneMultilingualNeural")
    return {
        "enabled": bool(st.session_state.get("voice_enabled", True)),
        "autoplay": bool(st.session_state.get("voice_autoplay", True)),
        "provider": provider,
        "voice": voice,
        "rate_pct": int(st.session_state.get("voice_rate_pct", 5)),
        "pitch_hz": int(st.session_state.get("voice_pitch_hz", 0)),
        "gemini_api_key": st.session_state.get("voice_gemini_key", ""),
        "gemini_model": st.session_state.get("voice_gemini_model", "gemini-2.5-flash-preview-tts"),
        "openai_api_key": st.session_state.get("voice_openai_key", ""),
        "coach_style": st.session_state.get("voice_coach_style", DEFAULT_COACH_STYLE),
    }


def _render_voice_player(text: str, *, slot_id: str) -> None:
    """Render native Streamlit audio playback for the current chess instruction."""
    cfg = _get_voice_settings()
    if not cfg["enabled"] or not text or not text.strip():
        return

    signature = f"{cfg['provider']}|{cfg['gemini_model']}|{cfg['voice']}|{cfg['rate_pct']}|{cfg['pitch_hz']}|{cfg['coach_style'] if cfg['provider'] != 'edge' else ''}|{text.strip()}"
    last_key = f"_voice_last_sig_{slot_id}"
    manual_key = f"_voice_manual_sig_{slot_id}"
    is_new = st.session_state.get(last_key) != signature

    if cfg["autoplay"]:
        audio_bytes, mime, err = synthesize_speech(
            text,
            provider=cfg["provider"],
            voice=cfg["voice"],
            rate_pct=cfg["rate_pct"],
            pitch_hz=cfg["pitch_hz"],
            gemini_api_key=cfg["gemini_api_key"],
            gemini_model=cfg["gemini_model"],
            openai_api_key=cfg["openai_api_key"],
            coach_style=cfg["coach_style"],
        )
        if err:
            st.caption(f"Audio : {err}")
            return
        if audio_bytes:
            st.session_state[last_key] = signature
            st.audio(audio_bytes, format=mime, autoplay=is_new)
    else:
        if st.button("Écouter la consigne", icon=":material/volume_up:", key=f"play_voice_{slot_id}"):
            st.session_state[manual_key] = signature
        if st.session_state.get(manual_key) == signature:
            audio_bytes, mime, err = synthesize_speech(
                text,
                provider=cfg["provider"],
                voice=cfg["voice"],
                rate_pct=cfg["rate_pct"],
                pitch_hz=cfg["pitch_hz"],
                gemini_api_key=cfg["gemini_api_key"],
                gemini_model=cfg["gemini_model"],
                openai_api_key=cfg["openai_api_key"],
                coach_style=cfg["coach_style"],
            )
            if err:
                st.caption(f"Audio : {err}")
            elif audio_bytes:
                st.audio(audio_bytes, format=mime, autoplay=True)


def _start_drill_session(
    opening: dict,
    *,
    elo: int,
    move_limit: int,
    engine_path: str,
    target_variation_id: str | None = None,
    forced_moves: list[str] | None = None,
    study_id: str | None = None,
    chapter_id: str | None = None,
) -> None:
    user_color = chess.WHITE if opening["color"] == "w" else chess.BLACK
    board = chess.Board()
    moves_san: list[str] = []
    moves_uci: list[str] = []
    last_move: str | None = None
    last_source = elo_mode_description(elo)
    variation_id = target_variation_id
    variation_label = next(
        (v["label"] for v in opening.get("variations", []) if v["id"] == target_variation_id),
        "Réponses classiques",
    )

    if user_color == chess.BLACK:
        if elo >= 1400 and not forced_moves:
            with _use_engine(engine_path) as engine:
                reply, source, var_id, var_label = choose_opponent_reply(
                    opening,
                    board,
                    elo,
                    target_variation_id=target_variation_id,
                    forced_moves=forced_moves,
                    engine=engine,
                )
        else:
            reply, source, var_id, var_label = choose_opponent_reply(
                opening,
                board,
                elo,
                target_variation_id=target_variation_id,
                forced_moves=forced_moves,
                engine=None,
            )
        if reply:
            moves_san.append(_format_move_san(board, reply))
            moves_uci.append(reply.uci())
            last_move = reply.uci()
            last_source = source
            if var_id:
                variation_id = var_id
            if var_label:
                variation_label = var_label
            board.push(reply)

    st.session_state.opening_training = {
        "mode": "drill",
        "opening_id": opening["id"],
        "name": opening["name"],
        "study_id": study_id,
        "chapter_id": chapter_id,
        "user_color": user_color,
        "elo": elo,
        "move_limit": move_limit,
        "target_variation_id": target_variation_id,
        "forced_moves": list(forced_moves) if forced_moves else None,
        "variation_id": variation_id,
        "variation_label": variation_label,
        "user_moves": 0,
        "first_try_correct": 0,
        "mistakes_count": 0,
        "current_position_failed": False,
        "fen": board.fen(),
        "last_move": last_move,
        "hint_move": None,
        "wrong_move": None,
        "feedback": None,
        "last_opponent_source": last_source,
        "animation_moves": [],
        "animation_id": 0,
        "last_seq": None,
        "component_key": f"playboard_{uuid4().hex}",
        "moves_san": moves_san,
        "moves_uci": moves_uci,
        "session_mistakes": [],
        "opening_complete": False,
        "session_saved": False,
        "continued": False,
    }


def _study_note_for_ply(opening: dict, study: dict, board: chess.Board, ply: int) -> str:
    note = study.get("notes", {}).get(str(ply), "")
    if note:
        return note
    node = opening.get("nodes", {}).get(fen_key(board), {})
    return node.get("note", "")


def _start_learn_session(opening: dict, chapter: dict, study: dict) -> None:
    """Guided walkthrough of a study: shows the green arrow and explanation for every user move."""
    user_color = chess.WHITE if opening["color"] == "w" else chess.BLACK
    board = chess.Board()
    study_moves = list(study.get("moves", []))
    moves_san: list[str] = []
    moves_uci: list[str] = []
    last_move: str | None = None

    if user_color == chess.BLACK and study_moves:
        first_mv = chess.Move.from_uci(study_moves[0])
        moves_san.append(_format_move_san(board, first_mv))
        moves_uci.append(first_mv.uci())
        last_move = first_mv.uci()
        board.push(first_mv)

    expected_uci = study_moves[board.ply()] if board.ply() < len(study_moves) else None
    expected_san = board.san(chess.Move.from_uci(expected_uci)) if expected_uci else ""
    note = _study_note_for_ply(opening, study, board, board.ply()) if expected_uci else ""

    st.session_state.opening_training = {
        "mode": "learn",
        "opening_id": opening["id"],
        "name": opening["name"],
        "chapter_id": chapter["id"],
        "chapter_title": chapter["title"],
        "study_id": study["id"],
        "study_title": study["title"],
        "study_summary": study.get("summary", ""),
        "study_moves": study_moves,
        "user_color": user_color,
        "user_moves": 0,
        "total_user_moves": study.get("user_moves_count", len(study_moves) // 2),
        "fen": board.fen(),
        "last_move": last_move,
        "hint_move": expected_uci,
        "wrong_move": None,
        "expected_san": expected_san,
        "current_note": note,
        "feedback": None,
        "animation_moves": [],
        "animation_id": 0,
        "last_seq": None,
        "component_key": f"learnboard_{uuid4().hex}",
        "moves_san": moves_san,
        "moves_uci": moves_uci,
        "complete": expected_uci is None,
        "progress_saved": False,
    }


def _start_sparring_session(
    opening: dict,
    chapter: dict,
    study: dict,
    *,
    elo: int,
    engine_path: str,
) -> None:
    """Start a sparring game directly from the end position of a study."""
    user_color = chess.WHITE if opening["color"] == "w" else chess.BLACK
    board = chess.Board()
    moves_san: list[str] = []
    moves_uci: list[str] = []
    last_move: str | None = None

    for uci in study.get("moves", []):
        mv = chess.Move.from_uci(uci)
        if mv not in board.legal_moves:
            break
        moves_san.append(_format_move_san(board, mv))
        moves_uci.append(uci)
        last_move = uci
        board.push(mv)

    source_desc = f"Stockfish ~{elo} ELO" if _has_engine_file(engine_path) else "Bot local"
    if not board.is_game_over() and board.turn != user_color:
        reply = None
        if _has_engine_file(engine_path):
            with _use_engine(engine_path) as engine:
                if engine is not None:
                    reply = pick_stockfish_elo_move(engine, board, elo)
        if reply is None:
            reply = _pick_fallback_move(board)
        if reply and reply in board.legal_moves:
            moves_san.append(_format_move_san(board, reply))
            moves_uci.append(reply.uci())
            last_move = reply.uci()
            board.push(reply)

    st.session_state.opening_training = {
        "mode": "sparring",
        "opening_id": opening["id"],
        "name": opening["name"],
        "chapter_id": chapter["id"],
        "chapter_title": chapter["title"],
        "study_id": study["id"],
        "study_title": study["title"],
        "user_color": user_color,
        "elo": elo,
        "source_desc": source_desc,
        "target_sparring_moves": 6,
        "sparring_moves": 0,
        "fen": board.fen(),
        "last_move": last_move,
        "animation_moves": [],
        "animation_id": 0,
        "last_seq": None,
        "component_key": f"sparboard_{uuid4().hex}",
        "moves_san": moves_san,
        "moves_uci": moves_uci,
        "feedback": {
            "type": "info",
            "message": f"Position issue de **{study['title']}**. Joue **6 coups** de milieu de jeu contre **{source_desc}** pour valider le Sparring !",
        },
        "sparring_validated": False,
    }


def _init_quiz_round(opening: dict, study: dict) -> dict[str, Any]:
    user_color = chess.WHITE if opening["color"] == "w" else chess.BLACK
    board = chess.Board()
    study_moves = list(study.get("moves", []))
    moves_san: list[str] = []
    moves_uci: list[str] = []
    last_move: str | None = None
    if user_color == chess.BLACK and study_moves:
        first_mv = chess.Move.from_uci(study_moves[0])
        moves_san.append(_format_move_san(board, first_mv))
        moves_uci.append(first_mv.uci())
        last_move = first_mv.uci()
        board.push(first_mv)
    return {
        "study_id": study["id"],
        "study_title": study["title"],
        "study_moves": study_moves,
        "total_user_moves": study.get("user_moves_count", len(study_moves) // 2),
        "user_moves": 0,
        "fen": board.fen(),
        "moves_san": moves_san,
        "moves_uci": moves_uci,
        "last_move": last_move,
    }


def _start_chapter_quiz_session(opening: dict, chapter: dict, *, elo: int) -> None:
    """Mixed test across every study in a chapter in randomized order."""
    studies = list(chapter.get("studies", []))
    if not studies:
        return
    random.shuffle(studies)
    first_round = _init_quiz_round(opening, studies[0])
    user_color = chess.WHITE if opening["color"] == "w" else chess.BLACK

    st.session_state.opening_training = {
        "mode": "quiz",
        "opening_id": opening["id"],
        "name": opening["name"],
        "chapter_id": chapter["id"],
        "chapter_title": chapter["title"],
        "chapter_number": chapter["number"],
        "user_color": user_color,
        "elo": elo,
        "queue": studies,
        "round_index": 0,
        "rounds_clean": 0,
        "round_failed": False,
        "current_position_failed": False,
        "total_mistakes": 0,
        "round": first_round,
        "hint_move": None,
        "wrong_move": None,
        "feedback": {
            "type": "info",
            "message": f"Ligne **1/{len(studies)}** : identifie la réponse adverse et joue ton répertoire sans erreur !",
        },
        "animation_moves": [],
        "animation_id": 0,
        "last_seq": None,
        "component_key": f"quizboard_{uuid4().hex}",
        "quiz_complete": False,
        "progress_saved": False,
    }


def _start_rework_session(items: list[dict]) -> None:
    if not items:
        return
    first = items[0]
    last_move = first["moves_uci"][-1] if first.get("moves_uci") else None
    st.session_state.opening_training = {
        "mode": "rework",
        "queue": [dict(item) for item in items],
        "index": 0,
        "solved_clean": 0,
        "current_position_failed": False,
        "fen": first["fen"],
        "last_move": last_move,
        "hint_move": None,
        "wrong_move": None,
        "feedback": None,
        "animation_moves": [],
        "animation_id": 0,
        "last_seq": None,
        "component_key": f"playboard_{uuid4().hex}",
        "rework_complete": False,
    }


@st.fragment
def _render_blunder_radar_review(radar: dict) -> None:
    """Chess.com Game Review style interactive Blunder Nutcracker replay (zero text input, zero spoiler)."""
    blunders = radar.get("blunders") or []
    if not blunders:
        st.success("🌰 Gland d'Or ! Zéro grosse bêtise repérée par Maître Noisette dans ces parties !")
        return

    radar_sig = f"{radar.get('reviewed', 0)}_{len(blunders)}_{blunders[0].get('fen', '')}"
    if st.session_state.get("_radar_sig") != radar_sig:
        st.session_state["_radar_sig"] = radar_sig
        st.session_state["_radar_idx"] = 0
        st.session_state["_radar_states"] = {}

    idx = max(0, min(int(st.session_state.get("_radar_idx", 0)), len(blunders) - 1))
    states: dict[int, dict] = st.session_state.setdefault("_radar_states", {})
    solved_count = sum(1 for s in states.values() if s.get("status") == "solved")

    st.markdown(f"**Rejoue tes bêtises — Maître Noisette donne une seconde chance à Gland Pion ({solved_count}/{len(blunders)} corrigée{'s' if solved_count > 1 else ''})**")

    # Compact selector + prev/next bar
    nav_prev, nav_sel, nav_next = st.columns([1, 3.2, 1])
    with nav_prev:
        if st.button("← Précédente", key="radar_prev_btn", disabled=(idx == 0), width="stretch"):
            st.session_state["_radar_idx"] = idx - 1
            st.rerun(scope="fragment")
    with nav_sel:
        labels = []
        for i, m in enumerate(blunders):
            st_i = states.get(i, {}).get("status")
            prefix = "✅" if st_i == "solved" else "👀" if st_i == "revealed" else f"{i + 1}."
            labels.append(f"{prefix} {m['medal']} · {m['move_label']} vs {m['opponent']}")
        chosen = st.selectbox(
            "Choisir une bêtise",
            options=list(range(len(blunders))),
            index=idx,
            format_func=lambda i: labels[i],
            label_visibility="collapsed",
            key="radar_jump_select",
        )
        if chosen != idx:
            st.session_state["_radar_idx"] = chosen
            st.rerun(scope="fragment")
    with nav_next:
        if st.button("Suivante →", key="radar_next_btn", disabled=(idx >= len(blunders) - 1), width="stretch"):
            st.session_state["_radar_idx"] = idx + 1
            st.rerun(scope="fragment")

    mistake = blunders[idx]
    st_entry = states.setdefault(
        idx,
        {
            "status": "playing",  # playing | solved | revealed
            "hint_level": 0,      # 0 = none, 1 = piece hint, 2 = full arrow
            "attempt_uci": None,
            "attempt_san": None,
            "last_seq": None,
            "anim_id": 0,
            "anim_moves": [],
        },
    )

    base_board = chess.Board(mistake["fen"])
    best_uci = mistake.get("best_uci") or ""
    best_san = mistake.get("best_san") or ""
    played_uci = mistake.get("played_uci") or ""
    is_solved = st_entry["status"] == "solved"
    is_revealed = st_entry["status"] == "revealed"

    display_board = base_board.copy()
    last_move_sq = None
    hint_arrow = None
    wrong_arrow = None

    if is_solved and best_uci:
        try:
            display_board.push(chess.Move.from_uci(best_uci))
            last_move_sq = best_uci
            hint_arrow = best_uci
        except ValueError:
            pass
    elif is_revealed and best_uci:
        hint_arrow = best_uci
        wrong_arrow = played_uci or None
    else:
        wrong_arrow = st_entry.get("attempt_uci") or (played_uci or None)
        if st_entry.get("hint_level", 0) >= 2 and best_uci:
            hint_arrow = best_uci

    with st.container(border=True):
        cb, ci = st.columns([1.15, 1])
        with cb:
            move_uci, seq = interactive_chessboard(
                display_board,
                flipped=(mistake.get("color") == "b"),
                key=f"radar_board_{radar_sig}_{idx}",
                last_move=last_move_sq,
                hint_move=hint_arrow,
                wrong_move=wrong_arrow,
                animation_moves=st_entry.get("anim_moves", []),
                animation_id=st_entry.get("anim_id", 0),
            )

        with ci:
            st.markdown(f"### {mistake['medal']}")
            st.caption(
                f"Partie contre **{mistake['opponent']}** ({mistake['date']}) · "
                f"Tu jouais les **{mistake.get('color_label', 'Blancs')}** · "
                f"Coup joué : **{mistake['move_label']}**"
            )

            if is_solved:
                st.success(f"🌰 **Gland d'Or !** Maître Noisette fait un high-five à Gland Pion : tu as trouvé **{best_san}** !")
                st.info(f"🐿️ {mistake['explanation']}")
            elif is_revealed:
                st.warning(f"👀 **Solution de Maître Noisette : {best_san}** (flèche verte)")
                st.info(f"🐿️ {mistake['explanation']}")
            else:
                if st_entry.get("attempt_san"):
                    st.error(
                        f"**{st_entry['attempt_san']}** n'est pas le meilleur coup ici. "
                        "Réessaie directement sur l'échiquier ou demande un indice !"
                    )
                else:
                    st.warning(
                        f"Dans la partie, tu as joué **{mistake['move_label']}** (flèche rouge). "
                        "Joue un meilleur coup directement sur l'échiquier !"
                    )

                if st_entry.get("hint_level", 0) >= 1 and best_uci:
                    from_sq = best_uci[:2]
                    piece = base_board.piece_at(chess.parse_square(from_sq))
                    piece_fr = {
                        chess.PAWN: "un pion",
                        chess.KNIGHT: "ton cavalier",
                        chess.BISHOP: "ton fou",
                        chess.ROOK: "ta tour",
                        chess.QUEEN: "ta dame",
                        chess.KING: "ton roi",
                    }.get(piece.piece_type if piece else 0, "une pièce")
                    st.info(f"💡 Indice : regarde ce que peut faire **{piece_fr}** en **{from_sq}** !")

            b1, b2, b3 = st.columns(3)
            with b1:
                if not is_solved and not is_revealed:
                    if st.button("💡 Indice", key=f"radar_hint_{idx}", width="stretch"):
                        st_entry["hint_level"] = min(2, st_entry.get("hint_level", 0) + 1)
                        st.rerun(scope="fragment")
                else:
                    if st.button("🔄 Réessayer", key=f"radar_retry_{idx}", width="stretch"):
                        st_entry.update(status="playing", hint_level=0, attempt_uci=None, attempt_san=None, anim_moves=[])
                        st.rerun(scope="fragment")
            with b2:
                if not is_solved and not is_revealed:
                    if st.button("👀 Solution", key=f"radar_sol_{idx}", width="stretch"):
                        st_entry["status"] = "revealed"
                        st.rerun(scope="fragment")
            with b3:
                if idx < len(blunders) - 1 and (is_solved or is_revealed):
                    if st.button("Suivante →", type="primary", key=f"radar_next_card_{idx}", width="stretch"):
                        st.session_state["_radar_idx"] = idx + 1
                        st.rerun(scope="fragment")

    # Handle interactive move played on the board
    if not is_solved and move_uci and seq and seq != st_entry.get("last_seq"):
        st_entry["last_seq"] = seq
        try:
            user_move = chess.Move.from_uci(move_uci)
        except ValueError:
            user_move = None
        if user_move and user_move in base_board.legal_moves:
            test_board = base_board.copy()
            test_board.push(user_move)
            if move_uci == best_uci or test_board.is_checkmate():
                st_entry["status"] = "solved"
                st_entry["attempt_uci"] = None
                st_entry["attempt_san"] = None
                st_entry["anim_moves"] = [move_uci]
                st_entry["anim_id"] = st_entry.get("anim_id", 0) + 1
            else:
                st_entry["attempt_uci"] = move_uci
                st_entry["attempt_san"] = base_board.san(user_move)
                st_entry["anim_moves"] = []
            st.rerun(scope="fragment")


def interactive_chessboard(
    board: chess.Board,
    *,
    flipped: bool,
    key: str,
    last_move: str | None = None,
    hint_move: str | None = None,
    wrong_move: str | None = None,
    animation_moves: list[str] | None = None,
    animation_id: int = 0,
) -> tuple[str | None, str | None]:
    value = chessboard_component(
        fen=board.fen(),
        legal_moves=[move.uci() for move in board.legal_moves],
        orientation="black" if flipped else "white",
        last_move=last_move,
        hint_move=hint_move,
        wrong_move=wrong_move,
        animation_moves=animation_moves or [],
        animation_id=animation_id,
        key=key,
        default=None,
    )
    if isinstance(value, dict):
        return value.get("move"), value.get("seq")
    return None, None


def _render_rework_session(current: dict, library: dict, engine_path: str, depth: int) -> None:
    queue = current["queue"]
    if current.get("rework_complete") or current["index"] >= len(queue):
        st.success(
            f"Session de révision terminée ! **{current['solved_clean']}/{len(queue)}** position(s) maîtrisée(s) du premier coup."
        )
        if st.button("Retour aux ouvertures", type="primary", key="finish_rework"):
            del st.session_state.opening_training
            st.rerun(scope="fragment")
        return

    item = queue[current["index"]]
    board = chess.Board(current["fen"])
    user_color = chess.WHITE if item["user_color"] == "w" else chess.BLACK
    opening = get_opening_by_id(library, item["opening_id"])

    col_board, col_info = st.columns([1.15, 1])
    with col_board:
        move_uci, seq = interactive_chessboard(
            board,
            flipped=(user_color == chess.BLACK),
            key=current["component_key"],
            last_move=current.get("last_move"),
            hint_move=current.get("hint_move"),
            wrong_move=current.get("wrong_move"),
            animation_moves=current.get("animation_moves", []),
            animation_id=current.get("animation_id", 0),
        )

    with col_info:
        st.markdown(f"### Révision · {current['index'] + 1}/{len(queue)}")
        st.markdown(f"**{item['opening_name']}** · {item.get('variation_label', 'Ligne principale')}")
        st.caption(
            f"Tu joues les **{'Blancs' if user_color == chess.WHITE else 'Noirs'}** · "
            f"Adversaire {item.get('elo', 1100)} ELO · Erreurs passées : {item.get('mistakes_count', 1)}"
        )
        if item.get("moves_san"):
            st.markdown("**Position atteinte après :**")
            st.code(" ".join(item["moves_san"]), language=None)

        feedback = current.get("feedback")
        if feedback:
            if feedback["type"] == "error":
                st.error(feedback["message"])
            elif feedback["type"] == "success":
                st.success(feedback["message"])
            else:
                st.info(feedback["message"])
            _render_voice_player(feedback["message"], slot_id="rework")
        else:
            prompt_txt = "Retrouve le meilleur coup sans erreur pour valider cette position."
            st.info(prompt_txt)
            _render_voice_player(prompt_txt, slot_id="rework")

        c_hint, c_skip = st.columns(2)
        with c_hint:
            if st.button("Voir le meilleur coup", key="rework_hint_btn", width="stretch"):
                current["hint_move"] = item["best_uci"]
                current["current_position_failed"] = True
                current["feedback"] = {
                    "type": "info",
                    "message": f"Meilleur coup : **{item['best_san']}** ({item['best_uci'][:2]} → {item['best_uci'][2:4]}). {item.get('note', '')}",
                }
                st.rerun(scope="fragment")
        with c_skip:
            if st.button("Quitter la révision", key="exit_rework_btn", width="stretch"):
                del st.session_state.opening_training
                st.rerun(scope="fragment")

    if move_uci and seq != current.get("last_seq") and move_uci in {m.uci() for m in board.legal_moves}:
        current["last_seq"] = seq
        user_move = chess.Move.from_uci(move_uci)
        node = (opening or {}).get("nodes", {}).get(fen_key(board))
        has_book_or_override = bool(item.get("best_uci") or (node and node.get("best")))
        if has_book_or_override:
            verdict = evaluate_user_move(
                opening or {},
                board,
                user_move,
                engine=None,
                depth=depth,
                expected_override_uci=item.get("best_uci"),
            )
        else:
            with _use_engine(engine_path) as engine:
                verdict = evaluate_user_move(
                    opening or {},
                    board,
                    user_move,
                    engine=engine,
                    depth=depth,
                    expected_override_uci=item.get("best_uci"),
                )

        if verdict["accepted"]:
            history = load_history()
            clean = not current["current_position_failed"]
            if clean:
                record_rework_success(history, opening_id=item["opening_id"], position_fen_key=item["fen_key"])
                current["solved_clean"] += 1
            next_index = current["index"] + 1
            if next_index >= len(queue):
                current["index"] = next_index
                current["rework_complete"] = True
                current["hint_move"] = None
                current["wrong_move"] = None
                st.rerun(scope="fragment")
            else:
                next_item = queue[next_index]
                current["index"] = next_index
                current["fen"] = next_item["fen"]
                current["last_move"] = next_item["moves_uci"][-1] if next_item.get("moves_uci") else None
                current["hint_move"] = None
                current["wrong_move"] = None
                current["current_position_failed"] = False
                current["feedback"] = {
                    "type": "success",
                    "message": (
                        f"Bravo ! **{verdict['played_san']}** trouvé du premier coup — position maîtrisée. "
                        if clean
                        else f"Bien joué (**{verdict['played_san']}**). Cette position reste à retravailler pour être validée du premier coup. "
                    )
                    + "Position suivante !",
                }
                st.rerun(scope="fragment")
        else:
            current["current_position_failed"] = True
            current["hint_move"] = verdict["best_uci"]
            current["wrong_move"] = verdict["played_uci"]
            loss_txt = f" (perte estimée : {verdict['loss_cp'] / 100:.2f} pion)" if verdict["loss_cp"] is not None else ""
            note_txt = f"\n\n_{verdict['note']}_" if verdict.get("note") else ""
            current["feedback"] = {
                "type": "error",
                "message": (
                    f"**{verdict['played_san']}** n'est pas le meilleur coup{loss_txt}.\n\n"
                    f"Le meilleur coup à jouer était **{verdict['best_san']}** "
                    f"(`{verdict['best_uci'][:2]} → {verdict['best_uci'][2:4]}`). "
                    f"Joue-le sur l'échiquier pour continuer.{note_txt}"
                ),
            }
            history = load_history()
            record_mistake(
                history,
                opening_id=item["opening_id"],
                opening_name=item["opening_name"],
                variation_id=item.get("variation_id"),
                variation_label=item.get("variation_label", "Ligne principale"),
                fen=item["fen"],
                position_fen_key=item["fen_key"],
                user_color=item["user_color"],
                moves_san=item.get("moves_san", []),
                moves_uci=item.get("moves_uci", []),
                played_san=verdict["played_san"],
                best_uci=verdict["best_uci"],
                best_san=verdict["best_san"],
                note=verdict.get("note") or item.get("note", ""),
                elo=item.get("elo", 1100),
                loss_cp=verdict.get("loss_cp"),
            )
            st.rerun(scope="fragment")


def _render_learn_session(current: dict, library: dict, engine_path: str) -> None:
    opening = get_opening_by_id(library, current["opening_id"])
    chapter, study = get_study_by_id(opening or {}, current["study_id"])
    board = chess.Board(current["fen"])
    user_color = current["user_color"]

    col_board, col_info = st.columns([1.15, 1])
    with col_board:
        move_uci, seq = interactive_chessboard(
            board,
            flipped=(user_color == chess.BLACK),
            key=current["component_key"],
            last_move=current.get("last_move"),
            hint_move=current.get("hint_move"),
            wrong_move=current.get("wrong_move"),
            animation_moves=current.get("animation_moves", []),
            animation_id=current.get("animation_id", 0),
        )

    with col_info:
        st.caption(f"DÉCOUVRIR · {current['name']} · {current['chapter_title']}")
        st.markdown(f"### {current['study_title']}")
        if current.get("study_summary"):
            st.caption(current["study_summary"])

        progress_ratio = min(current["user_moves"] / max(current["total_user_moves"], 1), 1.0)
        st.progress(progress_ratio, text=f"Progression : {current['user_moves']}/{current['total_user_moves']} coups")

        if current["complete"]:
            if not current.get("progress_saved"):
                history = load_history()
                mark_study_step(history, current["study_id"], "learn")
                current["progress_saved"] = True

            done_msg = "Ligne découverte ! Le **Drill mémoire** est maintenant déverrouillé pour cette étude."
            st.success(done_msg)
            _render_voice_player(done_msg, slot_id="learn")
            b1, b2 = st.columns(2)
            with b1:
                if opening and chapter and study and st.button(
                    "Passer au Drill mémoire →",
                    type="primary",
                    key="learn_to_drill",
                    width="stretch",
                ):
                    _start_drill_session(
                        opening,
                        elo=st.session_state.get("course_sparring_elo", 1100),
                        move_limit=study.get("user_moves_count", 7),
                        engine_path=engine_path,
                        target_variation_id=study["id"],
                        forced_moves=study["moves"],
                        study_id=study["id"],
                        chapter_id=chapter["id"],
                    )
                    st.rerun(scope="fragment")
            with b2:
                if opening and chapter and study and st.button(
                    "Revoir cette ligne",
                    key="learn_replay_btn",
                    width="stretch",
                ):
                    _start_learn_session(opening, chapter, study)
                    st.rerun(scope="fragment")
        else:
            if current.get("feedback") and current["feedback"]["type"] == "warning":
                st.warning(current["feedback"]["message"])
            exp_san = current.get("expected_san", "")
            exp_uci = current.get("hint_move", "")
            note = current.get("current_note", "")
            learn_msg = (
                f"Coup recommandé : **{exp_san}** (`{exp_uci[:2]} → {exp_uci[2:4]}`)\n\n"
                + (f"{note}" if note else "Suis la flèche verte sur l'échiquier pour mémoriser l'idée.")
            )
            st.info(learn_msg)
            spoken_learn = (
                current["feedback"]["message"]
                if current.get("feedback") and current["feedback"]["type"] == "warning"
                else f"Joue {exp_san}. {note or 'Suis la flèche verte sur l échiquier.'}"
            )
            _render_voice_player(spoken_learn, slot_id="learn")

        st.markdown("**Ligne jouée**")
        st.code(" ".join(current["moves_san"]) or "La ligne commence", language=None)

        if st.button("Retour au parcours", key="exit_learn_btn", width="stretch"):
            del st.session_state.opening_training
            st.rerun(scope="fragment")

    if (
        move_uci
        and seq != current.get("last_seq")
        and not current["complete"]
        and board.turn == user_color
        and move_uci in {m.uci() for m in board.legal_moves}
    ):
        current["last_seq"] = seq
        expected_uci = current.get("hint_move")
        if move_uci != expected_uci:
            played_san = board.san(chess.Move.from_uci(move_uci))
            current["wrong_move"] = move_uci
            current["feedback"] = {
                "type": "warning",
                "message": f"Mode guidé : tu as essayé **{played_san}**, mais suis d'abord la flèche verte **{current['expected_san']}**.",
            }
            st.rerun(scope="fragment")

        user_move = chess.Move.from_uci(move_uci)
        current["moves_san"].append(_format_move_san(board, user_move))
        current["moves_uci"].append(move_uci)
        board.push(user_move)
        current["user_moves"] += 1
        current["wrong_move"] = None
        current["feedback"] = None
        anim = [move_uci]
        current["last_move"] = move_uci

        study_moves = current["study_moves"]
        if board.ply() < len(study_moves) and board.turn != user_color:
            opp_move = chess.Move.from_uci(study_moves[board.ply()])
            if opp_move in board.legal_moves:
                current["moves_san"].append(_format_move_san(board, opp_move))
                current["moves_uci"].append(opp_move.uci())
                board.push(opp_move)
                anim.append(opp_move.uci())
                current["last_move"] = opp_move.uci()

        current["fen"] = board.fen()
        current["animation_moves"] = anim
        current["animation_id"] += 1

        if board.ply() < len(study_moves) and board.turn == user_color:
            next_uci = study_moves[board.ply()]
            current["hint_move"] = next_uci
            current["expected_san"] = board.san(chess.Move.from_uci(next_uci))
            current["current_note"] = _study_note_for_ply(opening or {}, study or {}, board, board.ply())
        else:
            current["hint_move"] = None
            current["expected_san"] = ""
            current["complete"] = True
        st.rerun(scope="fragment")


def _render_sparring_session(current: dict, library: dict, engine_path: str) -> None:
    opening = get_opening_by_id(library, current["opening_id"])
    chapter, study = get_study_by_id(opening or {}, current["study_id"])
    board = chess.Board(current["fen"])
    user_color = current["user_color"]

    col_board, col_info = st.columns([1.15, 1])
    with col_board:
        move_uci, seq = interactive_chessboard(
            board,
            flipped=(user_color == chess.BLACK),
            key=current["component_key"],
            last_move=current.get("last_move"),
            animation_moves=current.get("animation_moves", []),
            animation_id=current.get("animation_id", 0),
        )

    with col_info:
        st.caption(f"SPARRING · {current['name']} · {current['chapter_title']}")
        st.markdown(f"### {current['study_title']}")
        st.caption(f"Adversaire : **{current['source_desc']}**")

        target = current["target_sparring_moves"]
        played_cnt = current["sparring_moves"]
        st.progress(
            min(played_cnt / max(target, 1), 1.0),
            text=f"Coups de sparring : {played_cnt}/{target}" + (" · Validé !" if current["sparring_validated"] else ""),
        )

        if current["sparring_validated"]:
            spar_ok = "Sparring validé pour cette étude ! Tu peux continuer la partie librement ou revenir au parcours."
            st.success(spar_ok)
            _render_voice_player(spar_ok, slot_id="sparring")
        elif board.is_game_over():
            st.info("Partie terminée !")
            _render_voice_player("Partie terminée !", slot_id="sparring")
        elif current.get("feedback"):
            st.info(current["feedback"]["message"])
            _render_voice_player(current["feedback"]["message"], slot_id="sparring")

        st.markdown("**Coups joués**")
        st.code(" ".join(current["moves_san"]), language=None)

        b1, b2 = st.columns(2)
        with b1:
            if opening and chapter and study and st.button("Recommencer le sparring", key="restart_sparring", width="stretch"):
                _start_sparring_session(opening, chapter, study, elo=current["elo"], engine_path=engine_path)
                st.rerun(scope="fragment")
        with b2:
            if st.button("Retour au parcours", type="primary" if current["sparring_validated"] else "secondary", key="exit_sparring", width="stretch"):
                del st.session_state.opening_training
                st.rerun(scope="fragment")

    if (
        move_uci
        and seq != current.get("last_seq")
        and not board.is_game_over()
        and board.turn == user_color
        and move_uci in {m.uci() for m in board.legal_moves}
    ):
        current["last_seq"] = seq
        user_move = chess.Move.from_uci(move_uci)
        current["moves_san"].append(_format_move_san(board, user_move))
        current["moves_uci"].append(move_uci)
        board.push(user_move)
        current["sparring_moves"] += 1
        anim = [move_uci]
        current["last_move"] = move_uci

        reply_san = ""
        if not board.is_game_over():
            reply = None
            if _has_engine_file(engine_path):
                with _use_engine(engine_path) as engine:
                    if engine is not None:
                        reply = pick_stockfish_elo_move(engine, board, current["elo"])
            if reply is None:
                reply = _pick_fallback_move(board)
            if reply and reply in board.legal_moves:
                reply_san = board.san(reply)
                current["moves_san"].append(_format_move_san(board, reply))
                current["moves_uci"].append(reply.uci())
                board.push(reply)
                anim.append(reply.uci())
                current["last_move"] = reply.uci()

        current["fen"] = board.fen()
        current["animation_moves"] = anim
        current["animation_id"] += 1
        current["feedback"] = {
            "type": "info",
            "message": f"Réponse adverse : **{reply_san}**. À toi de jouer !" if reply_san else "À toi de jouer !",
        }

        if not current["sparring_validated"] and (current["sparring_moves"] >= current["target_sparring_moves"] or board.is_game_over()):
            history = load_history()
            mark_study_step(history, current["study_id"], "sparring")
            current["sparring_validated"] = True
        st.rerun(scope="fragment")


def _render_chapter_quiz_session(current: dict, library: dict, engine_path: str, depth: int) -> None:
    opening = get_opening_by_id(library, current["opening_id"])
    chapter = get_chapter_by_id(opening or {}, current["chapter_id"])
    queue = current["queue"]

    if current.get("quiz_complete"):
        total_lines = len(queue)
        clean_lines = current["rounds_clean"]
        perfect = current["total_mistakes"] == 0 and clean_lines == total_lines
        if perfect and not current.get("progress_saved"):
            history = load_history()
            mark_chapter_quiz(history, current["chapter_id"])
            current["progress_saved"] = True

        if perfect:
            quiz_ok = (
                f"🏆 **Quiz du chapitre {current['chapter_number']} validé sans aucune erreur !** "
                f"Tu as reconnu et maîtrisé les **{total_lines}/{total_lines}** réponses de **{current['chapter_title']}**."
            )
            st.success(quiz_ok)
            _render_voice_player(quiz_ok, slot_id="quiz")
        else:
            quiz_warn = (
                f"Quiz terminé : **{clean_lines}/{total_lines}** ligne(s) sans faute "
                f"({current['total_mistakes']} erreur(s) enregistrée(s) dans *À retravailler*). "
                "Fais un sans-faute pour remporter le trophée du chapitre !"
            )
            st.warning(quiz_warn)
            _render_voice_player(quiz_warn, slot_id="quiz")
        b1, b2 = st.columns(2)
        with b1:
            if opening and chapter and st.button("Retenter le quiz du chapitre", type="primary", key="retry_chapter_quiz", width="stretch"):
                _start_chapter_quiz_session(opening, chapter, elo=current["elo"])
                st.rerun(scope="fragment")
        with b2:
            if st.button("Retour au parcours", key="exit_chapter_quiz_done", width="stretch"):
                del st.session_state.opening_training
                st.rerun(scope="fragment")
        return

    rnd = current["round"]
    board = chess.Board(rnd["fen"])
    user_color = current["user_color"]

    col_board, col_info = st.columns([1.15, 1])
    with col_board:
        move_uci, seq = interactive_chessboard(
            board,
            flipped=(user_color == chess.BLACK),
            key=current["component_key"],
            last_move=rnd.get("last_move"),
            hint_move=current.get("hint_move"),
            wrong_move=current.get("wrong_move"),
            animation_moves=current.get("animation_moves", []),
            animation_id=current.get("animation_id", 0),
        )

    with col_info:
        st.caption(f"QUIZ DU CHAPITRE {current['chapter_number']} · {current['name']}")
        st.markdown(f"### {current['chapter_title']}")
        st.progress(
            current["round_index"] / max(len(queue), 1),
            text=f"Ligne {current['round_index'] + 1}/{len(queue)} · Coup {rnd['user_moves']}/{rnd['total_user_moves']}",
        )

        m1, m2 = st.columns(2)
        m1.metric("Lignes sans faute", f"{current['rounds_clean']}/{len(queue)}")
        m2.metric("Erreurs", str(current["total_mistakes"]))

        feedback = current.get("feedback")
        if feedback:
            if feedback["type"] == "error":
                st.error(feedback["message"])
            elif feedback["type"] == "success":
                st.success(feedback["message"])
            else:
                st.info(feedback["message"])
            _render_voice_player(feedback["message"], slot_id="quiz")

        st.markdown("**Coups joués**")
        st.code(" ".join(rnd["moves_san"]) or "La ligne commence", language=None)

        if st.button("Quitter le quiz", key="exit_chapter_quiz", width="stretch"):
            del st.session_state.opening_training
            st.rerun(scope="fragment")

    if (
        move_uci
        and seq != current.get("last_seq")
        and board.turn == user_color
        and move_uci in {m.uci() for m in board.legal_moves}
    ):
        current["last_seq"] = seq
        study_moves = rnd["study_moves"]
        expected_uci = study_moves[board.ply()] if board.ply() < len(study_moves) else None
        user_move = chess.Move.from_uci(move_uci)
        before = board.copy()
        pos_key = fen_key(before)
        verdict = evaluate_user_move(
            opening or {},
            before,
            user_move,
            engine=None,
            depth=depth,
            expected_override_uci=expected_uci,
        )

        if not verdict["accepted"]:
            if not current["current_position_failed"]:
                current["total_mistakes"] += 1
            current["current_position_failed"] = True
            current["round_failed"] = True
            current["hint_move"] = verdict["best_uci"]
            current["wrong_move"] = verdict["played_uci"]
            note_txt = f"\n\n_{verdict['note']}_" if verdict.get("note") else ""
            current["feedback"] = {
                "type": "error",
                "message": (
                    f"**{verdict['played_san']}** n'est pas le coup du répertoire.\n\n"
                    f"Joue **{verdict['best_san']}** (`{verdict['best_uci'][:2]} → {verdict['best_uci'][2:4]}`) pour continuer.{note_txt}"
                ),
            }
            history = load_history()
            record_mistake(
                history,
                opening_id=current["opening_id"],
                opening_name=current["name"],
                variation_id=rnd["study_id"],
                variation_label=rnd["study_title"],
                fen=before.fen(),
                position_fen_key=pos_key,
                user_color="w" if user_color == chess.WHITE else "b",
                moves_san=rnd["moves_san"],
                moves_uci=rnd["moves_uci"],
                played_san=verdict["played_san"],
                best_uci=verdict["best_uci"],
                best_san=verdict["best_san"],
                note=verdict.get("note", ""),
                elo=current["elo"],
                loss_cp=verdict.get("loss_cp"),
            )
            st.rerun(scope="fragment")

        # Move accepted!
        if not current["current_position_failed"]:
            history = load_history()
            record_rework_success(history, opening_id=current["opening_id"], position_fen_key=pos_key)
        current["current_position_failed"] = False
        current["hint_move"] = None
        current["wrong_move"] = None
        rnd["moves_san"].append(_format_move_san(before, user_move))
        rnd["moves_uci"].append(move_uci)
        board.push(user_move)
        rnd["user_moves"] += 1
        rnd["last_move"] = move_uci
        anim = [move_uci]

        reply_san = ""
        if board.ply() < len(study_moves) and board.turn != user_color:
            opp_move = chess.Move.from_uci(study_moves[board.ply()])
            if opp_move in board.legal_moves:
                reply_san = board.san(opp_move)
                rnd["moves_san"].append(_format_move_san(board, opp_move))
                rnd["moves_uci"].append(opp_move.uci())
                board.push(opp_move)
                rnd["last_move"] = opp_move.uci()
                anim.append(opp_move.uci())

        rnd["fen"] = board.fen()
        current["animation_moves"] = anim
        current["animation_id"] += 1

        if board.ply() >= len(study_moves) or board.turn != user_color:
            finished_title = rnd["study_title"]
            if not current["round_failed"]:
                current["rounds_clean"] += 1
            next_idx = current["round_index"] + 1
            if next_idx >= len(queue):
                current["round_index"] = next_idx
                current["quiz_complete"] = True
            else:
                current["round_index"] = next_idx
                current["round_failed"] = False
                current["current_position_failed"] = False
                current["round"] = _init_quiz_round(opening or {}, queue[next_idx])
                current["animation_moves"] = []
                current["feedback"] = {
                    "type": "success",
                    "message": f"Ligne **{next_idx}/{len(queue)}** terminée (**{finished_title}**) ! Place à la ligne **{next_idx + 1}/{len(queue)}**.",
                }
        else:
            current["feedback"] = {
                "type": "success",
                "message": f"Bien joué (**{verdict['played_san']}**) !" + (f" Réponse adverse : **{reply_san}**." if reply_san else ""),
            }
        st.rerun(scope="fragment")


@st.fragment
def opening_training_ui(engine_path: str, depth: int) -> None:
    library = cached_opening_library()
    openings_list = library.get("openings", [])
    openings_by_name = {op["name"]: op for op in openings_list}

    st.subheader("Entraînement d’ouvertures")
    st.caption(
        "Joue uniquement les meilleurs coups face à des réponses classiques (< 1400 ELO) ou un adversaire calibré à l'ELO choisi. Chaque erreur t'indique le coup manqué et est enregistrée pour être retravaillée."
    )

    current = st.session_state.get("opening_training")

    # Active session (learn, drill, sparring, quiz, or rework)
    if current:
        mode = current.get("mode")
        if mode == "rework":
            _render_rework_session(current, library, engine_path, depth)
            return
        if mode == "learn":
            _render_learn_session(current, library, engine_path)
            return
        if mode == "sparring":
            _render_sparring_session(current, library, engine_path)
            return
        if mode == "quiz":
            _render_chapter_quiz_session(current, library, engine_path, depth)
            return

        opening = get_opening_by_id(library, current["opening_id"])
        board = chess.Board(current["fen"])
        user_color = current["user_color"]
        elo = current["elo"]

        col_board, col_info = st.columns([1.15, 1])
        with col_board:
            move_uci, seq = interactive_chessboard(
                board,
                flipped=(user_color == chess.BLACK),
                key=current["component_key"],
                last_move=current.get("last_move"),
                hint_move=current.get("hint_move"),
                wrong_move=current.get("wrong_move"),
                animation_moves=current.get("animation_moves", []),
                animation_id=current.get("animation_id", 0),
            )

        with col_info:
            st.markdown(f"### {current['name']}")
            st.caption(
                f"Tu joues les **{'Blancs' if user_color == chess.WHITE else 'Noirs'}** · "
                f"Adversaire **{elo} ELO** ({current.get('last_opponent_source', elo_mode_description(elo))})"
            )
            if current.get("variation_label"):
                st.markdown(f"Variante : **{current['variation_label']}**")

            m1, m2, m3 = st.columns(3)
            m1.metric("Coups", f"{min(current['user_moves'], current['move_limit'])}/{current['move_limit']}")
            accuracy = (
                round(current["first_try_correct"] / current["user_moves"] * 100)
                if current["user_moves"]
                else 100
            )
            m2.metric("1er coup juste", f"{accuracy}%" if current["user_moves"] else "—")
            m3.metric("Erreurs", str(current["mistakes_count"]))

            if current["opening_complete"] and not current["continued"]:
                if not current.get("session_saved"):
                    history = load_history()
                    record_session(
                        history,
                        opening_id=current["opening_id"],
                        opening_name=current["name"],
                        variation_id=current.get("variation_id"),
                        variation_label=current.get("variation_label") or "Ligne principale",
                        elo=elo,
                        total_moves=current["user_moves"],
                        first_try_correct=current["first_try_correct"],
                        mistakes_count=current["mistakes_count"],
                    )
                    # Also sync course study mastery when a known study is completed cleanly
                    mastered_study_id = current.get("study_id") or current.get("variation_id")
                    if current["mistakes_count"] == 0 and mastered_study_id and opening:
                        _, matched_study = get_study_by_id(opening, mastered_study_id)
                        if matched_study and current["user_moves"] >= min(5, matched_study.get("user_moves_count", 5)):
                            mark_study_step(history, matched_study["id"], "drill")
                    current["session_saved"] = True

                if current["mistakes_count"] == 0:
                    drill_ok = f"Ouverture maîtrisée sans aucune erreur ({current['user_moves']}/{current['user_moves']} meilleurs coups du premier coup) !"
                    st.success(drill_ok)
                    _render_voice_player(drill_ok, slot_id="drill")
                else:
                    drill_warn = (
                        f"Ouverture terminée avec **{current['mistakes_count']} erreur(s)** "
                        f"({current['first_try_correct']}/{current['user_moves']} coups justes du premier coup). "
                        "Les positions ratées ont été ajoutées dans l'onglet **À retravailler**."
                    )
                    st.warning(drill_warn)
                    _render_voice_player(drill_warn, slot_id="drill")

                active_study_id = current.get("study_id")
                ch_obj, st_obj = get_study_by_id(opening or {}, active_study_id) if active_study_id else (None, None)
                if current["mistakes_count"] == 0 and ch_obj and st_obj:
                    ch_prog = get_chapter_progress(load_history(), ch_obj)
                    c_next1, c_next2 = st.columns(2)
                    with c_next1:
                        if st.button("Passer au Sparring →", type="primary", key="drill_to_sparring", width="stretch"):
                            _start_sparring_session(opening, ch_obj, st_obj, elo=elo, engine_path=engine_path)
                            st.rerun(scope="fragment")
                    with c_next2:
                        if ch_prog["quiz_unlocked"] and not ch_prog["quiz"]:
                            if st.button("Lancer le Quiz du chapitre 🏆", key="drill_to_quiz", width="stretch"):
                                _start_chapter_quiz_session(opening, ch_obj, elo=elo)
                                st.rerun(scope="fragment")
                        else:
                            if st.button("Retour au parcours", key="drill_back_course", width="stretch"):
                                del st.session_state.opening_training
                                st.rerun(scope="fragment")

                b1, b2 = st.columns(2)
                with b1:
                    if st.button(
                        f"Continuer la partie (~{elo} ELO)",
                        key="continue_opening_game",
                        width="stretch",
                    ):
                        current["continued"] = True
                        current["hint_move"] = None
                        current["wrong_move"] = None
                        current["feedback"] = {
                            "type": "info",
                            "message": f"Partie libre contre un adversaire calibré ~{elo} ELO (mode libre, les erreurs ne bloquent plus).",
                        }
                        st.rerun(scope="fragment")
                with b2:
                    if st.button("Rejouer cette ouverture", type="primary" if not (current["mistakes_count"] == 0 and st_obj) else "secondary", key="replay_same_opening", width="stretch"):
                        _start_drill_session(
                            opening,
                            elo=elo,
                            move_limit=current["move_limit"],
                            engine_path=engine_path,
                            target_variation_id=current.get("target_variation_id"),
                            forced_moves=current.get("forced_moves"),
                            study_id=current.get("study_id"),
                            chapter_id=current.get("chapter_id"),
                        )
                        st.rerun(scope="fragment")
            elif board.is_game_over():
                st.info("La partie est terminée.")
            else:
                feedback = current.get("feedback")
                if feedback:
                    if feedback["type"] == "error":
                        st.error(feedback["message"])
                    elif feedback["type"] == "success":
                        st.success(feedback["message"])
                    else:
                        st.info(feedback["message"])
                    _render_voice_player(feedback["message"], slot_id="drill")
                else:
                    intro_msg = "À toi de jouer : trouve le meilleur coup."
                    st.info(intro_msg)
                    _render_voice_player(intro_msg, slot_id="drill")

                if not current["continued"] and board.turn == user_color:
                    if st.button("Afficher un indice", key="drill_hint_btn"):
                        node = opening.get("nodes", {}).get(fen_key(board)) if opening else None
                        hint_uci = node["best"][0] if node and node.get("best") else None
                        hint_note = node.get("note", "") if node else ""
                        if not hint_uci:
                            with _use_engine(engine_path) as engine:
                                if engine is not None:
                                    info = engine.analyse(board, chess.engine.Limit(depth=depth, time=0.25))
                                    top_move = info.get("pv", [None])[0]
                                    if top_move:
                                        hint_uci = top_move.uci()
                        if hint_uci:
                            hint_san = board.san(chess.Move.from_uci(hint_uci))
                            current["hint_move"] = hint_uci
                            current["current_position_failed"] = True
                            current["feedback"] = {
                                "type": "info",
                                "message": f"Indice : le meilleur coup est **{hint_san}** (`{hint_uci[:2]} → {hint_uci[2:4]}`). {hint_note}",
                            }
                            st.rerun(scope="fragment")

            st.markdown("**Coups joués**")
            st.code(" ".join(current["moves_san"]) or "La partie commence", language=None)
            st.caption("Touche une pièce puis sa case d’arrivée, ou fais-la glisser à la souris.")

            if st.button("Terminer / retour au menu", key="reset_opening_training", width="stretch"):
                del st.session_state.opening_training
                st.rerun(scope="fragment")

        # Process incoming user move
        if (
            move_uci
            and seq != current.get("last_seq")
            and not board.is_game_over()
            and not (current["opening_complete"] and not current["continued"])
            and board.turn == user_color
            and move_uci in {m.uci() for m in board.legal_moves}
        ):
            current["last_seq"] = seq
            user_move = chess.Move.from_uci(move_uci)
            before = board.copy()
            pos_key = fen_key(before)
            node = (opening or {}).get("nodes", {}).get(pos_key)
            book_best = [u for u in (node.get("best", []) if node else [])]
            has_engine = _has_engine_file(engine_path)

            # Fast path: only touch Stockfish if the move cannot be resolved purely in-book
            needs_eval_engine = (
                not current["continued"]
                and (
                    not book_best
                    or (user_move.uci() not in book_best and before.ply() >= 6)
                )
            )
            if current["continued"]:
                verdict = {
                    "accepted": True,
                    "played_san": before.san(user_move),
                    "played_uci": user_move.uci(),
                    "best_uci": user_move.uci(),
                    "best_san": before.san(user_move),
                    "loss_cp": None,
                    "note": "",
                    "source": "free",
                }
            elif needs_eval_engine:
                if not has_engine and not book_best:
                    st.error("Stockfish est nécessaire pour évaluer les coups hors de la bibliothèque. Vérifie son chemin dans la barre latérale.")
                    return
                with _use_engine(engine_path) as engine:
                    verdict = evaluate_user_move(opening or {}, before, user_move, engine=engine, depth=depth)
            else:
                verdict = evaluate_user_move(opening or {}, before, user_move, engine=None, depth=depth)

            if not verdict["accepted"]:
                # Strict best-move mode: do NOT push the wrong move; indicate the missed best move!
                if not current["current_position_failed"]:
                    current["mistakes_count"] += 1
                current["current_position_failed"] = True
                current["hint_move"] = verdict["best_uci"]
                current["wrong_move"] = verdict["played_uci"]
                loss_txt = (
                    f" (perte estimée : {verdict['loss_cp'] / 100:.2f} pion)"
                    if verdict["loss_cp"] is not None
                    else ""
                )
                note_txt = f"\n\n_{verdict['note']}_" if verdict.get("note") else ""
                current["feedback"] = {
                    "type": "error",
                    "message": (
                        f"**{verdict['played_san']}** n'est pas le meilleur coup{loss_txt}.\n\n"
                        f"Le coup non joué à trouver était **{verdict['best_san']}** "
                        f"(`{verdict['best_uci'][:2]} → {verdict['best_uci'][2:4]}`). "
                        f"Joue **{verdict['best_san']}** sur l'échiquier pour continuer.{note_txt}"
                    ),
                }
                det_var_id, det_var_label = detect_variation(opening, current["moves_uci"])
                var_id = current.get("variation_id") or det_var_id
                var_label = current.get("variation_label") or det_var_label
                history = load_history()
                record_mistake(
                    history,
                    opening_id=current["opening_id"],
                    opening_name=current["name"],
                    variation_id=var_id,
                    variation_label=var_label,
                    fen=before.fen(),
                    position_fen_key=pos_key,
                    user_color="w" if user_color == chess.WHITE else "b",
                    moves_san=current["moves_san"],
                    moves_uci=current["moves_uci"],
                    played_san=verdict["played_san"],
                    best_uci=verdict["best_uci"],
                    best_san=verdict["best_san"],
                    note=verdict.get("note", ""),
                    elo=elo,
                    loss_cp=verdict.get("loss_cp"),
                )
                st.rerun(scope="fragment")

            # Accepted best move!
            san = verdict["played_san"]
            was_first_try = not current["current_position_failed"]
            if not current["continued"]:
                current["user_moves"] += 1
                if was_first_try:
                    current["first_try_correct"] += 1
                    history = load_history()
                    record_rework_success(history, opening_id=current["opening_id"], position_fen_key=pos_key)

            current["current_position_failed"] = False
            current["hint_move"] = None
            current["wrong_move"] = None
            current["moves_san"].append(_format_move_san(before, user_move))
            current["moves_uci"].append(user_move.uci())
            board.push(user_move)
            current["animation_moves"] = [user_move.uci()]
            current["animation_id"] += 1
            current["last_move"] = user_move.uci()

            reply_note = ""
            if not board.is_game_over() and (current["continued"] or current["user_moves"] < current["move_limit"]):
                after_node = (opening or {}).get("nodes", {}).get(fen_key(board))
                has_forced = bool(current.get("forced_moves") and board.ply() < len(current["forced_moves"]))
                can_reply_from_book = bool(
                    has_forced
                    or (after_node and after_node.get("opponent") and (elo < 1400 or board.ply() <= 1 or current.get("target_variation_id")))
                )
                if can_reply_from_book:
                    reply, source, var_id, var_label = choose_opponent_reply(
                        opening or {},
                        board,
                        elo,
                        target_variation_id=current.get("target_variation_id"),
                        forced_moves=current.get("forced_moves"),
                        engine=None,
                    )
                else:
                    with _use_engine(engine_path) as engine:
                        reply, source, var_id, var_label = choose_opponent_reply(
                            opening or {},
                            board,
                            elo,
                            target_variation_id=current.get("target_variation_id"),
                            forced_moves=current.get("forced_moves"),
                            engine=engine,
                        )
                if reply:
                    reply_san = board.san(reply)
                    current["moves_san"].append(_format_move_san(board, reply))
                    current["moves_uci"].append(reply.uci())
                    current["animation_moves"].append(reply.uci())
                    current["last_move"] = reply.uci()
                    current["last_opponent_source"] = source
                    if var_id:
                        current["variation_id"] = var_id
                    if var_label:
                        current["variation_label"] = var_label
                    board.push(reply)
                    reply_note = f" Réponse adverse : **{reply_san}** ({source})."

            det_var_id, det_var_label = detect_variation(opening, current["moves_uci"])
            if det_var_id and not current.get("variation_id"):
                current["variation_id"] = det_var_id
                current["variation_label"] = det_var_label

            current["fen"] = board.fen()
            note_suffix = f" — _{verdict['note']}_" if verdict.get("note") else ""
            if not current["continued"]:
                current["feedback"] = {
                    "type": "success",
                    "message": f"Meilleur coup : **{san}** !{note_suffix}{reply_note}",
                }
            next_in_book = bool(opening and opening.get("nodes", {}).get(fen_key(board), {}).get("best"))
            if not current["continued"] and (
                current["user_moves"] >= current["move_limit"]
                or (not has_engine and not next_in_book)
                or board.turn != user_color
            ):
                current["opening_complete"] = True
            st.session_state.opening_training = current
            st.rerun(scope="fragment")
        return

    # Menu / Setup / Unmastered Openings History
    history = load_history()
    gam = evaluate_gamification(history, library)
    if gam["newly_unlocked"]:
        save_history(history)
        for ach in gam["newly_unlocked"]:
            st.toast(f"🏆 Trophée débloqué : {ach['title']} (+{ach['xp']} XP)", icon="🎉")
    unmastered = get_unmastered_mistakes(history)
    weak_summary = get_weak_openings_summary(history)

    tab_course, tab_academy, tab_trophies, tab_train, tab_rework, tab_history = st.tabs([
        "🌳 Parcours",
        "🐿️ Académie <1400",
        f"🌰 Gland Pion ({gam['chessnuts_balance']} 🌰)",
        "⚔️ Libre",
        f"🔁 À retravailler ({len(unmastered)})",
        f"📜 Historique ({len(history.get('sessions', []))})",
    ])

    with tab_course:
        with st.container(border=True):
            st.markdown("**🎯 Pack Anti-Prise de Tête (< 1400 ELO)** — 3 ouvertures simples axées sur les plans de jeu :")
            pk1, pk2, pk3 = st.columns(3)
            with pk1:
                if st.button("⬜ Blancs · Système de Londres", key="pack_london", width="stretch"):
                    st.session_state["course_opening_choice"] = "Système de Londres · Blancs"
                    st.rerun(scope="fragment")
            with pk2:
                if st.button("⬛ Noirs vs 1.e4 · Caro-Kann", key="pack_caro", width="stretch"):
                    st.session_state["course_opening_choice"] = "Défense Caro-Kann · Noirs"
                    st.rerun(scope="fragment")
            with pk3:
                if st.button("⬛ Noirs vs 1.d4 · Défense Slave", key="pack_slav", width="stretch"):
                    st.session_state["course_opening_choice"] = "Défense Slave · Noirs"
                    st.rerun(scope="fragment")
        c_open, c_elo, c_unlock = st.columns([2.1, 1.3, 1.1])
        with c_open:
            course_opening_name = st.selectbox(
                "Ouverture à maîtriser",
                list(openings_by_name),
                key="course_opening_choice",
            )
            course_opening = openings_by_name[course_opening_name]
        with c_elo:
            course_elo = st.slider(
                "ELO pour le Sparring",
                min_value=600,
                max_value=2200,
                value=1100,
                step=100,
                key="course_sparring_elo",
            )
        with c_unlock:
            st.write("")
            unlock_all = st.toggle(
                "Tout déverrouiller",
                value=False,
                key="course_unlock_all",
                help="Accède directement au Drill, Sparring ou Quiz sans valider les étapes précédentes.",
            )

        chapter_state_key = f"course_chapter_idx_{course_opening['id']}"
        chapter_idx = int(st.session_state.get(chapter_state_key, 0))
        expanded_state_key = f"course_expanded_{course_opening['id']}"
        expanded_study_id = st.session_state.get(expanded_state_key)

        course_data = build_course_view_data(
            course_opening,
            history,
            chapter_index=chapter_idx,
            expanded_study_id=expanded_study_id,
            unlock_all=unlock_all,
        )
        course_data["gamification"] = {
            "xp": gam["xp"],
            "rank": gam["rank"],
            "rank_percent": gam["rank_percent"],
            "streak_current": gam["streak_current"],
            "streak_best": gam["streak_best"],
            "unlocked_count": gam["unlocked_count"],
            "total_count": gam["total_count"],
        }
        action = chessnuts_course_navigator(
            course_data,
            key=f"chessnuts_nav_{course_opening['id']}",
        )

        if isinstance(action, dict) and action.get("ts") != st.session_state.get("last_course_action_ts"):
            st.session_state["last_course_action_ts"] = action.get("ts")
            act_type = action.get("type")
            if act_type == "chapter":
                st.session_state[chapter_state_key] = int(action.get("chapterIndex", 0))
                st.session_state[expanded_state_key] = None
                st.rerun(scope="fragment")
            elif act_type == "launch":
                step = action.get("step")
                sid = action.get("studyId")
                cid = action.get("chapterId")
                st.session_state[expanded_state_key] = sid
                ch_obj = get_chapter_by_id(course_opening, cid)
                _, st_obj = get_study_by_id(course_opening, sid)
                if step == "learn" and ch_obj and st_obj:
                    _start_learn_session(course_opening, ch_obj, st_obj)
                    st.rerun(scope="fragment")
                elif step == "drill" and ch_obj and st_obj:
                    _start_drill_session(
                        course_opening,
                        elo=course_elo,
                        move_limit=st_obj.get("user_moves_count", 7),
                        engine_path=engine_path,
                        target_variation_id=st_obj["id"],
                        forced_moves=st_obj["moves"],
                        study_id=st_obj["id"],
                        chapter_id=ch_obj["id"],
                    )
                    st.rerun(scope="fragment")
                elif step == "sparring" and ch_obj and st_obj:
                    _start_sparring_session(
                        course_opening,
                        ch_obj,
                        st_obj,
                        elo=course_elo,
                        engine_path=engine_path,
                    )
                    st.rerun(scope="fragment")
                elif step == "quiz" and ch_obj:
                    _start_chapter_quiz_session(course_opening, ch_obj, elo=course_elo)
                    st.rerun(scope="fragment")

    def _on_academy_event(event_type: str, count: int = 1) -> None:
        h = load_history()
        record_chessnuts_event(h, event_type, count)
        save_history(h)

    with tab_academy:
        render_academy_ui(interactive_chessboard, on_event_fn=_on_academy_event)

    with tab_trophies:
        rank = gam["rank"]
        next_rank = gam["next_rank"]
        eq_item = gam.get("equipped_item") or CHESSNUTS_SHOP[0]
        jar = gam.get("blunder_jar") or {"week_saved": 0, "total_saved": 0, "quip": ""}
        mobile_dir = Path(__file__).parent / "mobile"
        stage_img = mobile_dir / rank.get("img", "stage_1_acorn.png")
        coach_img = mobile_dir / "coach_nutty.png"

        # 1. Duo Story Header + Key Metrics
        with st.container(border=True):
            c_ava, c_mid, c_m1, c_m2, c_m3 = st.columns([0.65, 1.9, 0.85, 0.85, 0.85])
            with c_ava:
                if stage_img.is_file():
                    st.image(str(stage_img), width=92)
            with c_mid:
                st.markdown(f"### {rank['icon']} {rank['title']} · `{rank.get('elo_range', '')}`")
                st.caption(f"Look équipé : **{eq_item['badge']}** · Objectif : {rank.get('goal', '')}")
                if next_rank:
                    st.caption(f"Prochaine évolution : **{next_rank['icon']} {next_rank['title']}** (encore **{gam['xp_to_next']} XP**)")
                else:
                    st.caption("👑 Gland Pion est devenu le **Chêne Puissant** du Club 1400+ !")
                st.progress(gam["rank_percent"] / 100)
            c_m1.metric("ChessNuts", f"🌰 {gam['chessnuts_balance']}")
            c_m2.metric("Série", f"🔥 {gam['streak_current']} j", delta=f"Record : {gam['streak_best']} j", delta_color="off")
            c_m3.metric("Bocal à Gaffes", f"🫙 {jar['week_saved']}", delta="cette semaine", delta_color="off")

        # 2. 4-Stage Growth Roadmap: From Tiny Acorn to Mighty Oak
        st.markdown("#### 🌱 L'Évolution de Gland Pion — Du Gland au Chêne Puissant")
        stage_cols = st.columns(4)
        for s_col, stg in zip(stage_cols, gam.get("growth_stages", [])):
            is_cur = stg["level"] == rank["level"]
            is_done = stg["level"] < rank["level"]
            with s_col:
                with st.container(border=True):
                    p_img = mobile_dir / stg["img"]
                    if p_img.is_file():
                        st.image(str(p_img), width="stretch")
                    badge = "✨ ACTUEL" if is_cur else "✅ ATTEINT" if is_done else f"🔒 {stg['min_xp']} XP"
                    st.markdown(f"**{stg['icon']} {stg['title']}**  \n`{stg['elo_range']}` · {badge}")
                    st.caption(stg["goal"])

        # 3. Daily Nut-Quests + The Blunder Jar side-by-side
        q_col, jar_col = st.columns([1.3, 1])
        with q_col:
            with st.container(border=True):
                st.markdown("#### 🌰 Quêtes Noisette du jour")
                for q in gam.get("daily_quests", []):
                    status_tag = ":green[Terminée ✓]" if q["done"] else f"**{q['current']}/{q['target']}**"
                    st.markdown(f"{q['icon']} **{q['title']}** — {status_tag} · `+{q['reward_nuts']} 🌰`")
                    st.progress(q["percent"] / 100)
        with jar_col:
            with st.container(border=True):
                j_img, j_txt = st.columns([0.35, 0.65])
                with j_img:
                    if coach_img.is_file():
                        st.image(str(coach_img), width=82)
                with j_txt:
                    st.markdown("#### 🫙 Le Bocal à Gaffes")
                    st.metric("Pièces NON données (7 j)", f"🫙 {jar['week_saved']}", delta=f"Total : {jar['total_saved']}", delta_color="off")
                st.info(jar["quip"])

        # 4. Boutique de Gland Pion (Spend ChessNuts!)
        with st.expander(f"🛍️ Boutique de Gland Pion — Dépenser mes {gam['chessnuts_balance']} 🌰 ChessNuts", expanded=False):
            owned_set = set(gam.get("shop_owned") or ["glasses_classic"])
            shop_cols = st.columns(len(CHESSNUTS_SHOP))
            for sc, item in zip(shop_cols, CHESSNUTS_SHOP):
                with sc:
                    with st.container(border=True):
                        st.markdown(f"### {item['icon']}")
                        st.markdown(f"**{item['name']}**")
                        st.caption(item["desc"])
                        if eq_item["id"] == item["id"]:
                            st.success("Équipé ✓")
                        elif item["id"] in owned_set:
                            if st.button("Équiper", key=f"shop_eq_{item['id']}", width="stretch"):
                                h = load_history()
                                ok, msg = buy_or_equip_shop_item(h, item["id"], library)
                                save_history(h)
                                st.toast(msg)
                                st.rerun(scope="fragment")
                        else:
                            can_buy = gam["chessnuts_balance"] >= item["cost"]
                            if st.button(f"Acheter · {item['cost']} 🌰", key=f"shop_buy_{item['id']}", disabled=not can_buy, type="primary", width="stretch"):
                                h = load_history()
                                ok, msg = buy_or_equip_shop_item(h, item["id"], library)
                                if ok:
                                    save_history(h)
                                    st.toast(msg)
                                    st.rerun(scope="fragment")

        # 5. Achievements Grid
        st.markdown(f"#### 🏆 Trophées ({gam['unlocked_count']}/{gam['total_count']})")
        tier_labels = {"bronze": "Bronze", "silver": "Argent", "gold": "Or", "legend": "Légende"}
        unlocked_list = [a for a in gam["achievements"] if a["unlocked"]]
        locked_list = [a for a in gam["achievements"] if not a["unlocked"]]
        ordered_achievements = unlocked_list + locked_list

        cols = st.columns(2)
        for idx, ach in enumerate(ordered_achievements):
            with cols[idx % 2]:
                with st.container(border=True):
                    tier_txt = tier_labels.get(ach["tier"], ach["tier"])
                    if ach["unlocked"]:
                        date_str = f" · {ach['unlocked_at'][:10]}" if ach.get("unlocked_at") else ""
                        st.markdown(f"**{ach['icon']} {ach['title']}**  \n:green[Débloqué · {tier_txt} · +{ach['xp']} XP{date_str}]")
                        st.caption(ach["desc"])
                    else:
                        st.markdown(f"**🔒 {ach['title']}**  \n:gray[{tier_txt} · +{ach['xp']} XP · {ach['current']}/{ach['target']}]")
                        st.caption(ach["desc"])
                        st.progress(ach["percent"] / 100)

    with tab_train:
        col1, col2 = st.columns(2)
        with col1:
            opening_name = st.selectbox(
                "Ouverture",
                list(openings_by_name),
                key="opening_choice",
            )
            selected_opening = openings_by_name[opening_name]
            st.caption(selected_opening.get("description", ""))

            variation_options = {"Aléatoire (réponses classiques selon l'ELO)": None}
            for var in selected_opening.get("variations", []):
                variation_options[var["label"]] = var["id"]
            selected_var_label = st.selectbox(
                "Variante de l'adversaire",
                list(variation_options),
                key=f"opening_var_{selected_opening['id']}",
            )
            target_var_id = variation_options[selected_var_label]

        with col2:
            opponent_elo = st.slider(
                "ELO de l'adversaire",
                min_value=600,
                max_value=2200,
                value=1100,
                step=100,
                key="opening_opponent_elo",
            )
            if opponent_elo < 1400:
                st.info(f"**{elo_mode_description(opponent_elo)}** — privilégie les coups humains fréquents sous 1400 ELO.")
            else:
                st.info(f"**{elo_mode_description(opponent_elo)}** — Stockfish calibré à ~{opponent_elo} ELO.")

            move_limit = st.slider(
                "Nombre de coups à entraîner",
                4,
                12,
                7,
                key="opening_move_limit",
            )

        if st.button(
            "Commencer l’entraînement",
            type="primary",
            key="start_opening_training",
        ):
            if opponent_elo >= 1400 and (not engine_path or not Path(engine_path).is_file()):
                st.error("Stockfish est nécessaire pour un adversaire >= 1400 ELO. Vérifie son chemin dans la barre latérale ou choisis un ELO < 1400.")
            else:
                _start_drill_session(
                    selected_opening,
                    elo=opponent_elo,
                    move_limit=move_limit,
                    engine_path=engine_path,
                    target_variation_id=target_var_id,
                )
                st.rerun(scope="fragment")

    with tab_rework:
        if not unmastered:
            st.success("Aucune ouverture à retravailler pour le moment. Les erreurs rencontrées pendant tes entraînements apparaîtront ici.")
        else:
            if st.button(
                f"Lancer une session de révision ({len(unmastered)} position{'s' if len(unmastered) > 1 else ''})",
                type="primary",
                key="start_all_rework",
            ):
                _start_rework_session(unmastered)
                st.rerun(scope="fragment")

            st.markdown("#### Ouvertures & variantes non maîtrisées")
            for idx, row in enumerate(weak_summary):
                with st.container(border=True):
                    c_left, c_right = st.columns([3, 1.3])
                    with c_left:
                        st.markdown(f"**{row['opening_name']}** · {row['variation_label']}")
                        st.caption(
                            f"{row['positions_count']} position(s) ratée(s) · "
                            f"{row['total_mistakes']} erreur(s) au total · ELO {row['sample_elo']}"
                        )
                    with c_right:
                        op = get_opening_by_id(library, row["opening_id"])
                        if op and st.button(
                            "Retravailler",
                            key=f"rework_var_{idx}",
                            width="stretch",
                        ):
                            _start_drill_session(
                                op,
                                elo=int(row["sample_elo"]),
                                move_limit=7,
                                engine_path=engine_path,
                                target_variation_id=row.get("variation_id"),
                            )
                            st.rerun(scope="fragment")

            st.markdown("#### Positions exactes à rejouer")
            for idx, item in enumerate(unmastered):
                with st.container(border=True):
                    st.markdown(
                        f"**{item['opening_name']}** · {item.get('variation_label', 'Ligne principale')} "
                        f"· `{item.get('elo', 1100)} ELO` · **{item.get('mistakes_count', 1)} erreur(s)**"
                    )
                    if item.get("moves_san"):
                        st.code(" ".join(item["moves_san"]), language=None)
                    st.caption(
                        f"Dernière erreur jouée : **{item['played_san']}** · "
                        f"Dernière fois : {item.get('last_seen', '')[:10]}"
                    )
                    b1, b2, b3 = st.columns([1.4, 1.4, 1])
                    with b1:
                        if st.button("Rejouer cette position", key=f"rework_pos_{idx}", type="primary", width="stretch"):
                            _start_rework_session([item])
                            st.rerun(scope="fragment")
                    with b2:
                        op = get_opening_by_id(library, item["opening_id"])
                        if op and item.get("moves_uci") and st.button(
                            "Rejouer depuis le début",
                            key=f"replay_line_{idx}",
                            width="stretch",
                        ):
                            _start_drill_session(
                                op,
                                elo=int(item.get("elo", 1100)),
                                move_limit=max(6, (len(item["moves_uci"]) // 2) + 2),
                                engine_path=engine_path,
                                target_variation_id=item.get("variation_id"),
                                forced_moves=item["moves_uci"],
                            )
                            st.rerun(scope="fragment")
                    with b3:
                        if st.button("Marquer acquise", key=f"mark_ok_{idx}", width="stretch"):
                            mark_mistake_mastered(history, item["key"])
                            st.rerun(scope="fragment")

    with tab_history:
        sessions = history.get("sessions", [])
        if not sessions:
            st.info("Aucune séance terminée pour le moment.")
        else:
            rows = [
                {
                    "Date": s.get("date", "")[:16].replace("T", " "),
                    "Ouverture": s.get("opening_name", ""),
                    "Variante": s.get("variation_label", ""),
                    "ELO": s.get("elo", 1100),
                    "1er coup juste": f"{s.get('first_try_correct', 0)}/{s.get('total_moves', 0)} ({s.get('accuracy', 0)}%)",
                    "Erreurs": s.get("mistakes_count", 0),
                    "Statut": "Maîtrisée" if s.get("mastered") else "À retravailler",
                }
                for s in sessions
            ]
            st.dataframe(pd.DataFrame(rows), width="stretch", hide_index=True)

        if sessions or history.get("mistakes"):
            if st.button("Effacer tout l'historique d'ouvertures", key="clear_opening_history"):
                clear_history()
                st.rerun(scope="fragment")


st.set_page_config(
    page_title="ChessNuts · Acorn Pawn",
    page_icon=str(LOGO_PATH) if LOGO_PATH.is_file() else "🌰",
    layout="wide",
)
_THEME_TOKENS_FILE = Path(__file__).parent / "src" / "theme" / "tokens.css"
if _THEME_TOKENS_FILE.is_file():
    _theme_css = _THEME_TOKENS_FILE.read_text(encoding="utf-8")
    st.markdown(
        f"""
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=JetBrains+Mono:wght@500;700&family=Nunito:wght@500;700;800&display=swap">
        <style>
        {_theme_css}
        html, body, [class*="st-"] {{ font-family: var(--cn-font-body); }}
        h1, h2, h3 {{ font-family: var(--cn-font-display); }}
        code, pre {{ font-family: var(--cn-font-mono); }}
        button:focus-visible, input:focus-visible, select:focus-visible {{
            outline: 2px solid var(--cn-border-focus) !important;
            outline-offset: 2px !important;
        }}
        </style>
        """,
        unsafe_allow_html=True,
    )
if LOGO_PATH.is_file():
    st.logo(str(LOGO_PATH), size="large")
chessboard_component = components.declare_component("chessnuts_chessboard", path=str(Path(__file__).parent / "chessboard_component"))

# Auto-pull remote progression once per session if GitHub Gist sync is configured
if not st.session_state.get("_gist_startup_synced"):
    st.session_state["_gist_startup_synced"] = True
    _startup_cfg = load_sync_config()
    if _startup_cfg.get("token") and _startup_cfg.get("auto_sync", True):
        _startup_res = sync_with_gist(
            load_history(),
            token=_startup_cfg["token"],
            profile=_startup_cfg["profile"],
            gist_id=_startup_cfg.get("gist_id") or None,
            history_path=HISTORY_PATH,
        )
        st.session_state["_gist_last_result"] = _startup_res

with st.container(horizontal=True, vertical_alignment="center"):
    if LOGO_PATH.is_file():
        st.image(str(LOGO_PATH), width=72)
    st.title("🌰 ChessNuts · Gland Pion")
st.caption("L'appli d'échecs < 1400 ELO pour arrêter les gaffes et pousser du Gland au Chêne Puissant avec Maître Noisette 🐿️. Tes données restent sur ton ordinateur.")

with st.sidebar:
    st.header("Tes parties")
    platform = st.segmented_control("Plateforme", ["Chess.com", "Lichess"], default="Chess.com", key="import_platform")
    username = st.text_input(f"Pseudo {platform or 'Chess.com'}", value=DEFAULT_USERNAME, placeholder="ex. HK43M").strip()
    months = st.slider("Mois à importer", min_value=1, max_value=24, value=6)
    max_games = st.slider("Nombre maximum de parties", min_value=25, max_value=500, value=150, step=25)
    fetch = st.button("Charger mes parties", type="primary", width="stretch")
    st.divider()
    st.subheader("Moteur Stockfish")
    engine_path = st.text_input("Chemin vers Stockfish", value=str(DEFAULT_STOCKFISH) if DEFAULT_STOCKFISH.exists() else "", placeholder=r"C:\\...\\stockfish.exe")
    depth = st.slider("Profondeur", 8, 20, 12)
    st.caption("Utilisé pour l’analyse et l’entraînement des ouvertures.")
    st.subheader("Analyse de tes parties")
    engine_count = st.slider("Parties à analyser", 1, 30, 5)
    st.divider()
    st.subheader("Coach vocal IA")
    st.toggle("Lecture audio des consignes", value=True, key="voice_enabled")
    if st.session_state.get("voice_enabled", True):
        st.toggle("Lecture automatique", value=True, key="voice_autoplay")
        with st.expander("Personnaliser la voix IA", icon=":material/record_voice_over:", expanded=False):
            provider_label = st.segmented_control(
                "Moteur vocal",
                options=["Gratuite", "Gemini", "OpenAI"],
                default="Gratuite",
                key="voice_provider_ui",
            )
            provider_map = {"Gratuite": "edge", "Gemini": "gemini", "OpenAI": "openai"}
            st.session_state["voice_provider"] = provider_map.get(provider_label, "edge")
            if st.session_state["voice_provider"] == "edge":
                edge_ids = list(EDGE_VOICES.keys())
                st.selectbox(
                    "Voix neuronale",
                    options=edge_ids,
                    format_func=lambda vid: EDGE_VOICES.get(vid, vid),
                    key="voice_edge_id",
                )
                st.text_input(
                    "Autre ID de voix Edge (optionnel)",
                    placeholder="ex. fr-FR-AlainNeural ou en-US-GuyNeural",
                    key="voice_edge_custom",
                )
                st.slider("Vitesse (%)", -25, 30, 5, step=5, key="voice_rate_pct")
                st.slider("Tonalité (Hz)", -8, 8, 0, step=1, key="voice_pitch_hz")
            elif st.session_state["voice_provider"] == "gemini":
                gemini_ids = list(GEMINI_VOICES.keys())
                st.selectbox(
                    "Voix Gemini",
                    options=gemini_ids,
                    format_func=lambda vid: GEMINI_VOICES.get(vid, vid),
                    key="voice_gemini_id",
                )
                gemini_models = list(GEMINI_TTS_MODELS.keys())
                st.selectbox(
                    "Modèle Gemini TTS",
                    options=gemini_models,
                    format_func=lambda mid: GEMINI_TTS_MODELS.get(mid, mid),
                    key="voice_gemini_model",
                )
                st.text_input(
                    "Clé API Gemini",
                    type="password",
                    placeholder="AIza... (ou variable GEMINI_API_KEY)",
                    key="voice_gemini_key",
                )
                st.text_area(
                    "Style / personnalité du coach",
                    value=DEFAULT_COACH_STYLE,
                    height=90,
                    key="voice_coach_style",
                )
            else:
                openai_ids = list(OPENAI_VOICES.keys())
                st.selectbox(
                    "Voix OpenAI",
                    options=openai_ids,
                    format_func=lambda vid: OPENAI_VOICES.get(vid, vid),
                    key="voice_openai_id",
                )
                st.text_input(
                    "Clé API OpenAI",
                    type="password",
                    placeholder="sk-...",
                    key="voice_openai_key",
                )
                st.slider("Vitesse (%)", -25, 30, 0, step=5, key="voice_rate_pct")
                st.text_area(
                    "Style / personnalité du coach",
                    value=DEFAULT_COACH_STYLE,
                    height=90,
                    key="voice_coach_style",
                )
            if st.button("Tester la voix", icon=":material/play_arrow:", key="test_voice_btn", width="stretch"):
                sample = "Bonjour ! Ici Maître Noisette, ton coach ChessNuts ! Sur 1.e4 c6 2.d4 d5 3.e5, Gland Pion sort le fou en f5 avant de jouer e6 !"
                cfg = _get_voice_settings()
                audio_test, mime_test, err_test = synthesize_speech(
                    sample,
                    provider=cfg["provider"],
                    voice=cfg["voice"],
                    rate_pct=cfg["rate_pct"],
                    pitch_hz=cfg["pitch_hz"],
                    gemini_api_key=cfg["gemini_api_key"],
                    gemini_model=cfg["gemini_model"],
                    openai_api_key=cfg["openai_api_key"],
                    coach_style=cfg["coach_style"],
                )
                if err_test:
                    st.error(err_test)
                elif audio_test:
                    st.audio(audio_test, format=mime_test, autoplay=True)
    st.divider()
    st.subheader("Synchronisation PC ↔ Android")
    sync_cfg = load_sync_config()
    bg_status = get_last_bg_status()
    last_res = st.session_state.get("_gist_last_result")
    if sync_cfg.get("token"):
        last_ts = (bg_status.get("last_sync") or sync_cfg.get("last_sync") or "")[:19].replace("T", " ")
        if bg_status.get("error"):
            st.warning(bg_status["error"])
        elif last_res and not last_res.get("ok"):
            st.warning(last_res.get("error", "Erreur de synchronisation."))
        elif last_ts:
            st.success(f"Connecté (**{sync_cfg['profile']}**) · {last_ts} UTC")
        else:
            st.info(f"Prêt à synchroniser (**{sync_cfg['profile']}**).")
        if st.button("Synchroniser maintenant", icon=":material/sync:", key="sync_gist_now", width="stretch"):
            with st.spinner("Synchronisation GitHub Gist…"):
                res = sync_with_gist(
                    load_history(),
                    token=sync_cfg["token"],
                    profile=sync_cfg["profile"],
                    gist_id=sync_cfg.get("gist_id") or None,
                    history_path=HISTORY_PATH,
                )
            st.session_state["_gist_last_result"] = res
            st.rerun()
    else:
        st.caption("Synchronise automatiquement ton Parcours et tes erreurs entre PC et Android via un GitHub Gist privé.")

    with st.expander("Configurer GitHub Gist", icon=":material/cloud_sync:", expanded=not bool(sync_cfg.get("token"))):
        st.markdown(
            "1. [Créer un token GitHub (droit `gist` seul)](https://github.com/settings/tokens/new?scopes=gist&description=ChessNuts-Sync)\n"
            "2. Colle-le ici **et** dans le bouton **☁️ Sync** sur Android (même profil `HK43M`)."
        )
        sync_profile = st.text_input("Profil", value=sync_cfg.get("profile") or DEFAULT_PROFILE, key="sync_profile_input")
        sync_token = st.text_input(
            "Token GitHub (scope gist)",
            value=sync_cfg.get("token") or "",
            type="password",
            placeholder="ghp_... ou github_pat_...",
            key="sync_token_input",
        )
        sync_auto = st.toggle("Synchronisation automatique", value=bool(sync_cfg.get("auto_sync", True)), key="sync_auto_input")
        c_save, c_disc = st.columns(2)
        with c_save:
            if st.button("Enregistrer", type="primary", key="sync_save_btn", width="stretch"):
                new_cfg = save_sync_config({
                    "token": sync_token,
                    "profile": sync_profile,
                    "gist_id": sync_cfg.get("gist_id") if sync_profile.strip().lower() == sync_cfg.get("profile", "").lower() else "",
                    "last_sync": sync_cfg.get("last_sync", ""),
                    "auto_sync": sync_auto,
                })
                if new_cfg["token"]:
                    with st.spinner("Synchronisation initiale…"):
                        res = sync_with_gist(
                            load_history(),
                            token=new_cfg["token"],
                            profile=new_cfg["profile"],
                            gist_id=new_cfg.get("gist_id") or None,
                            history_path=HISTORY_PATH,
                        )
                    st.session_state["_gist_last_result"] = res
                st.rerun()
        with c_disc:
            if sync_cfg.get("token") and st.button("Déconnecter", key="sync_disconnect_btn", width="stretch"):
                save_sync_config({"token": "", "profile": sync_profile, "gist_id": "", "last_sync": "", "auto_sync": True})
                st.session_state.pop("_gist_last_result", None)
                st.rerun()

opening_training_ui(engine_path, depth)
st.divider()

if fetch:
    if not username or not re.fullmatch(r"[A-Za-z0-9_-]+", username):
        st.error("Entre un pseudo valide.")
    else:
        try:
            active_platform = st.session_state.get("import_platform") or "Chess.com"
            if active_platform == "Lichess":
                with st.spinner("Récupération des parties Lichess…"):
                    games = fetch_lichess_games(username, max_games)
            else:
                with st.spinner("Récupération des archives Chess.com…"):
                    games = load_games(username, months, max_games)
            st.session_state.games = games
            st.session_state.username = username
        except (requests.RequestException, ValueError) as exc:
            st.error(f"Impossible de charger les parties : {exc}")

games = st.session_state.get("games", [])
username = st.session_state.get("username", username)
if not games:
    st.info("Entre ton pseudo dans la barre latérale, puis charge tes parties. Tu peux aussi importer un fichier PGN ci-dessous.")
    uploaded = st.file_uploader("Importer un fichier PGN", type=["pgn"])
    if uploaded:
        stream = io.StringIO(uploaded.getvalue().decode("utf-8", errors="replace"))
        while game := chess.pgn.read_game(stream):
            games.append(game)
        st.session_state.games = games
        st.session_state.username = username or games[0].headers.get("White", "")
        username = st.session_state.username

if games:
    df = game_rows(games, username)
    completed = df[df["Résultat"] != "En cours"]
    wins = (completed["Résultat"] == "Victoire").sum()
    losses_count = (completed["Résultat"] == "Défaite").sum()
    draws = (completed["Résultat"] == "Nulle").sum()
    win_rate = (wins + draws * 0.5) / max(len(completed), 1) * 100
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Parties", len(games))
    c2.metric("Score (victoires + ½ nulles)", f"{win_rate:.0f}%")
    c3.metric("Victoires", int(wins))
    c4.metric("Défaites", int(losses_count))

    st.subheader("Tes tendances")
    left, right = st.columns(2)
    with left:
        st.markdown("**Résultats par couleur**")
        color_summary = completed.groupby(["Couleur", "Résultat"]).size().unstack(fill_value=0)
        st.bar_chart(color_summary)
    with right:
        st.markdown("**Résultats par cadence**")
        speed_summary = completed.groupby(["Cadence", "Résultat"]).size().unstack(fill_value=0)
        st.bar_chart(speed_summary)

    st.markdown("**Ouvertures jouées au moins 3 fois**")
    openings = completed.groupby("Ouverture").agg(Parties=("Résultat", "size"), Score=("Résultat", lambda x: ((x == "Victoire").sum() + (x == "Nulle").sum() / 2) / len(x) * 100)).query("Parties >= 3").sort_values("Parties", ascending=False).head(10)
    if openings.empty:
        st.write("Pas encore assez de parties par ouverture pour dégager une tendance.")
    else:
        st.dataframe(openings.rename(columns={"Score": "Score (%)"}).style.format({"Score (%)": "{:.0f}%"}), width="stretch")

    st.subheader("Pistes de travail")
    ideas = []
    by_color = completed.groupby("Couleur")["Résultat"].apply(lambda x: ((x == "Victoire").sum() + (x == "Nulle").sum() / 2) / len(x) * 100)
    if len(by_color) == 2 and abs(by_color.iloc[0] - by_color.iloc[1]) >= 15:
        weaker = by_color.idxmin()
        ideas.append(f"Ton score est plus faible avec les **{weaker.lower()}** ({by_color[weaker]:.0f}%). Revois quelques défaites de cette couleur et prépare une réponse d’ouverture simple.")
    if len(openings) and openings.iloc[0]["Parties"] >= 5 and openings.iloc[0]["Score"] < 40:
        ideas.append(f"Dans **{openings.index[0]}**, ton score est de {openings.iloc[0]['Score']:.0f}% en {int(openings.iloc[0]['Parties'])} parties. Revois les premiers moments où tu sors de ta préparation.")
    if len(completed) < 20:
        ideas.append("Tu as moins de 20 parties dans cet échantillon : les tendances sont encore fragiles. Analyse surtout tes défaites et cherche les erreurs qui reviennent.")
    if not ideas:
        ideas.append("Aucun déséquilibre net ne ressort de ces statistiques. L’analyse Stockfish ci-dessous peut repérer les coups qui coûtent le plus souvent du matériel ou de l’avantage.")
    for idea in ideas:
        st.markdown(f"- {idea}")

    if engine_path:
        st.subheader("🔍 Le Casse-Noix à Gaffes · Maître Noisette (Blunder Nutcracker)")
        st.caption("CRACK ! Maître Noisette et Gland Pion passent tes parties à la loupe sans jargon moteur (+2,45 interdit !).")
        if st.button("Lancer le Casse-Noix à Gaffes", type="primary", icon=":material/search:"):
            try:
                with st.spinner("Maître Noisette sort son casse-noix et examine tes coups…"):
                    radar = run_blunder_radar(games, username, engine_path, depth, engine_count)
                st.session_state.blunder_radar_result = radar
            except (OSError, RuntimeError, chess.engine.EngineError) as exc:
                st.error(f"Stockfish n’a pas pu démarrer : {exc}")
        if "blunder_radar_result" in st.session_state:
            radar = st.session_state.blunder_radar_result
            r1, r2, r3, r4 = st.columns(4)
            r1.metric("Coups examinés", radar["reviewed"])
            r2.metric("Noisettes cassées", len(radar["blunders"]))
            r3.metric("Glands d'Or", len(radar["galaxy_moves"]))
            r4.metric("Parties propres", f"{radar['clean_games']}/{radar['games_analyzed']}")

            if radar["galaxy_moves"]:
                with st.container(border=True):
                    st.markdown("**🌰 Coups Gland d'Or (High-Five de Maître Noisette !)**")
                    for gm in radar["galaxy_moves"]:
                        st.markdown(f"- **{gm['move_label']}** (vs {gm['opponent']}) — {gm['explanation']}")

            _render_blunder_radar_review(radar)
    else:
        st.caption("Pour lancer le Casse-Noix à Gaffes, renseigne le chemin d’un exécutable Stockfish dans la barre latérale.")

    st.subheader("Parties récentes")
    st.dataframe(df.head(50), width="stretch", hide_index=True)

st.caption("Les données viennent de l’API publique Chess.com. Les statistiques sont descriptives : elles indiquent des tendances, pas une cause certaine.")
