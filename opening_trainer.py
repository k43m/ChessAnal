"""Opening training engine: classic <1400 ELO library, strict best-move checking, and mastery history."""

from __future__ import annotations

import json
import random
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import chess
import chess.engine

LIBRARY_PATH = Path(__file__).parent / "mobile" / "opening_library.json"
HISTORY_PATH = Path(__file__).parent / "opening_history.json"


def fen_key(board: chess.Board) -> str:
    """Normalized FEN key (pieces, turn, castling) matching mobile/app.js."""
    return " ".join(board.fen().split()[:3])


def load_opening_library(path: Path = LIBRARY_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def get_opening_by_id(library: dict[str, Any], opening_id: str) -> dict[str, Any] | None:
    for opening in library.get("openings", []):
        if opening["id"] == opening_id:
            return opening
    return None


def get_chapters(opening: dict[str, Any]) -> list[dict[str, Any]]:
    return list(opening.get("chapters", []))


def get_chapter_by_id(opening: dict[str, Any], chapter_id: str | None) -> dict[str, Any] | None:
    if not chapter_id:
        return None
    for ch in opening.get("chapters", []):
        if ch["id"] == chapter_id:
            return ch
    return None


def get_study_by_id(
    opening: dict[str, Any], study_id: str | None
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    if not study_id:
        return None, None
    for ch in opening.get("chapters", []):
        for study in ch.get("studies", []):
            if study["id"] == study_id:
                return ch, study
    return None, None


def elo_band(elo: int) -> str:
    if elo < 1000:
        return "low"
    if elo < 1400:
        return "mid"
    return "high"


def elo_mode_description(elo: int) -> str:
    if elo < 1000:
        return "Bibliothèque de réponses classiques débutant (< 1000 ELO)"
    if elo < 1400:
        return "Bibliothèque de réponses classiques club (< 1400 ELO)"
    return f"Adversaire calibré ~{elo} ELO (théorie + Stockfish limité)"


def _weighted_choice(options: list[dict[str, Any]], band: str, rng: random.Random) -> dict[str, Any]:
    weights = [max(1, int(opt.get("weights", {}).get(band, 1))) for opt in options]
    return rng.choices(options, weights=weights, k=1)[0]


def pick_stockfish_elo_move(
    engine: chess.engine.SimpleEngine,
    board: chess.Board,
    elo: int,
    *,
    rng: random.Random | None = None,
) -> chess.Move | None:
    """Pick a Stockfish move calibrated to the requested opponent ELO."""
    rng = rng or random.Random()
    if elo >= 1320:
        clamped = max(1320, min(3190, int(elo)))
        try:
            engine.configure({"UCI_LimitStrength": True, "UCI_Elo": clamped})
            result = engine.play(board, chess.engine.Limit(time=0.25))
            return result.move
        finally:
            try:
                engine.configure({"UCI_LimitStrength": False})
            except chess.engine.EngineError:
                pass
    else:
        # Below Stockfish's UCI_Elo minimum (1320): use low Skill Level and short search.
        skill = max(0, min(4, (elo - 600) // 160))
        depth = 4 if elo < 900 else 6 if elo < 1150 else 8
        try:
            engine.configure({"UCI_LimitStrength": False, "Skill Level": skill})
            if elo < 1000 and len(list(board.legal_moves)) > 1:
                infos = engine.analyse(board, chess.engine.Limit(depth=depth), multipv=3)
                if isinstance(infos, dict):
                    infos = [infos]
                candidates = [info["pv"][0] for info in infos if info.get("pv")]
                if candidates:
                    weights = [55, 30, 15][: len(candidates)]
                    return rng.choices(candidates, weights=weights, k=1)[0]
            result = engine.play(board, chess.engine.Limit(depth=depth))
            return result.move
        finally:
            try:
                engine.configure({"Skill Level": 20})
            except chess.engine.EngineError:
                pass


def choose_opponent_reply(
    opening: dict[str, Any],
    board: chess.Board,
    elo: int,
    *,
    target_variation_id: str | None = None,
    forced_moves: list[str] | None = None,
    engine: chess.engine.SimpleEngine | None = None,
    rng: random.Random | None = None,
) -> tuple[chess.Move | None, str, str | None, str | None]:
    """Choose the opponent's next move.

    Returns (move, source_description, variation_id, variation_label).
    """
    rng = rng or random.Random()

    # 1. Exact replay of a previous line (e.g. "Rejouer depuis le début" from history)
    if forced_moves and board.ply() < len(forced_moves):
        forced_uci = forced_moves[board.ply()]
        try:
            forced = chess.Move.from_uci(forced_uci)
            if forced in board.legal_moves:
                return forced, "Ligne à retravailler", target_variation_id, None
        except ValueError:
            pass

    node = opening.get("nodes", {}).get(fen_key(board))
    opp_options = node.get("opponent", []) if node else []

    # 2. Target a specific variation when requested
    if target_variation_id and opp_options:
        matching = [opt for opt in opp_options if target_variation_id in opt.get("variation_ids", [])]
        if matching:
            chosen = matching[0]
            move = chess.Move.from_uci(chosen["uci"])
            if move in board.legal_moves:
                var_label = _variation_label(opening, target_variation_id) or chosen.get("label")
                return move, "Bibliothèque (variante ciblée)", target_variation_id, var_label

    # 3. For ELO < 1400, prioritize the classic opponent response library
    if elo < 1400 and opp_options:
        band = elo_band(elo)
        chosen = _weighted_choice(opp_options, band, rng)
        move = chess.Move.from_uci(chosen["uci"])
        if move in board.legal_moves:
            var_ids = chosen.get("variation_ids", [])
            var_id = var_ids[0] if len(var_ids) == 1 else None
            var_label = _variation_label(opening, var_id) if var_id else chosen.get("label")
            return move, f"Bibliothèque classique ({elo} ELO)", var_id, var_label

    # 4. For ELO >= 1400, keep opening identity on early plies (0-1) then let calibrated Stockfish play
    if elo >= 1400 and opp_options and (board.ply() <= 1 or engine is None):
        chosen = _weighted_choice(opp_options, "high", rng)
        move = chess.Move.from_uci(chosen["uci"])
        if move in board.legal_moves:
            var_ids = chosen.get("variation_ids", [])
            var_id = var_ids[0] if len(var_ids) == 1 else None
            var_label = _variation_label(opening, var_id) if var_id else chosen.get("label")
            return move, f"Ouverture ({elo} ELO)", var_id, var_label

    # 5. Calibrated Stockfish fallback (outside library or >= 1400 ELO)
    if engine is not None:
        move = pick_stockfish_elo_move(engine, board, elo, rng=rng)
        if move and move in board.legal_moves:
            return move, f"Stockfish ~{elo} ELO", None, None

    # 6. Last resort (no engine available and outside library)
    if opp_options:
        chosen = _weighted_choice(opp_options, elo_band(elo), rng)
        move = chess.Move.from_uci(chosen["uci"])
        if move in board.legal_moves:
            return move, "Bibliothèque classique", None, chosen.get("label")

    return None, "Fin de bibliothèque", None, None


def _variation_label(opening: dict[str, Any], variation_id: str | None) -> str | None:
    if not variation_id:
        return None
    for var in opening.get("variations", []):
        if var["id"] == variation_id:
            return var["label"]
    return None


def detect_variation(opening: dict[str, Any], moves_uci: list[str]) -> tuple[str | None, str]:
    """Identify the best matching variation from the UCI move sequence played so far."""
    best_match = None
    best_len = 0
    for var in opening.get("variations", []):
        var_moves = var.get("moves", [])
        common = 0
        for played, expected in zip(moves_uci, var_moves):
            if played == expected:
                common += 1
            else:
                break
        if common > best_len:
            best_len = common
            best_match = var
    if best_match and best_len >= 2:
        return best_match["id"], best_match["label"]
    return None, "Ligne principale"


def evaluate_user_move(
    opening: dict[str, Any],
    board: chess.Board,
    user_move: chess.Move,
    *,
    engine: chess.engine.SimpleEngine | None = None,
    depth: int = 12,
    expected_override_uci: str | None = None,
) -> dict[str, Any]:
    """Check strictly whether `user_move` is a best move.

    Returns a dict with:
      - accepted: bool
      - played_san: str
      - played_uci: str
      - best_uci: str
      - best_san: str
      - loss_cp: int | None
      - note: str
      - source: str ("book" | "engine" | "rework")
    """
    user_color = board.turn
    played_san = board.san(user_move)
    played_uci = user_move.uci()

    node = opening.get("nodes", {}).get(fen_key(board)) if opening else None
    book_best = [u for u in (node.get("best", []) if node else []) if _is_legal(board, u)]
    book_note = (node.get("note", "") if node else "") or ""

    if expected_override_uci and _is_legal(board, expected_override_uci):
        if expected_override_uci not in book_best:
            book_best = [expected_override_uci, *book_best]

    # Fast path: position is in the curated opening library
    if book_best:
        primary_uci = book_best[0]
        primary_san = board.san(chess.Move.from_uci(primary_uci))
        if played_uci in book_best:
            return {
                "accepted": True,
                "played_san": played_san,
                "played_uci": played_uci,
                "best_uci": played_uci,
                "best_san": played_san,
                "loss_cp": 0,
                "note": book_note,
                "source": "book",
            }
        # Early opening moves (ply < 6) or explicit rework targets strictly follow the repertoire
        if board.ply() < 6 or expected_override_uci is not None or engine is None:
            return {
                "accepted": False,
                "played_san": played_san,
                "played_uci": played_uci,
                "best_uci": primary_uci,
                "best_san": primary_san,
                "loss_cp": None,
                "note": book_note,
                "source": "book",
            }

    # Engine check (only when outside the library or checking a ply >= 6 transposition)
    engine_best_move: chess.Move | None = None
    loss_cp: int | None = None
    if engine is not None:
        try:
            engine.configure({"UCI_LimitStrength": False, "Skill Level": 20})
        except chess.engine.EngineError:
            pass
        limit = chess.engine.Limit(depth=depth, time=0.25)
        info_before = engine.analyse(board, limit)
        engine_best_move = info_before.get("pv", [None])[0]
        score_before = info_before["score"].pov(user_color).score(mate_score=10000)

        after = board.copy()
        after.push(user_move)
        info_after = engine.analyse(after, limit)
        score_after = info_after["score"].pov(user_color).score(mate_score=10000)
        loss_cp = max(0, score_before - score_after)

    if book_best:
        primary_uci = book_best[0]
        primary_san = board.san(chess.Move.from_uci(primary_uci))
        if loss_cp is not None and loss_cp <= 15:
            return {
                "accepted": True,
                "played_san": played_san,
                "played_uci": played_uci,
                "best_uci": played_uci,
                "best_san": played_san,
                "loss_cp": loss_cp,
                "note": "Coup équivalent au meilleur coup moteur.",
                "source": "engine",
            }
        return {
            "accepted": False,
            "played_san": played_san,
            "played_uci": played_uci,
            "best_uci": primary_uci,
            "best_san": primary_san,
            "loss_cp": loss_cp,
            "note": book_note,
            "source": "book",
        }

    # Case 2: Outside the opening library -> strict Stockfish best-move check
    if engine_best_move is not None:
        best_uci = engine_best_move.uci()
        best_san = board.san(engine_best_move)
        accepted = (user_move == engine_best_move) or (loss_cp is not None and loss_cp <= 20)
        return {
            "accepted": accepted,
            "played_san": played_san,
            "played_uci": played_uci,
            "best_uci": best_uci,
            "best_san": best_san,
            "loss_cp": loss_cp,
            "note": "",
            "source": "engine",
        }

    # Fallback when neither book nor engine exists
    return {
        "accepted": True,
        "played_san": played_san,
        "played_uci": played_uci,
        "best_uci": played_uci,
        "best_san": played_san,
        "loss_cp": None,
        "note": "",
        "source": "free",
    }


def _is_legal(board: chess.Board, uci: str) -> bool:
    try:
        return chess.Move.from_uci(uci) in board.legal_moves
    except ValueError:
        return False


# ---------------------------------------------------------------------------
# Persistent history of unmastered openings & mistakes
# ---------------------------------------------------------------------------

def _empty_history() -> dict[str, Any]:
    return {
        "version": 2,
        "mistakes": {},
        "sessions": [],
        "course_progress": {"studies": {}, "chapters": {}},
    }


def load_history(path: Path = HISTORY_PATH) -> dict[str, Any]:
    if not path.is_file():
        return _empty_history()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            return _empty_history()
        data.setdefault("version", 2)
        data.setdefault("mistakes", {})
        data.setdefault("sessions", [])
        cp = data.setdefault("course_progress", {})
        if not isinstance(cp, dict):
            cp = {}
            data["course_progress"] = cp
        cp.setdefault("studies", {})
        cp.setdefault("chapters", {})
        return data
    except (OSError, json.JSONDecodeError):
        return _empty_history()


def save_history(history: dict[str, Any], path: Path = HISTORY_PATH, *, sync: bool = True) -> None:
    path.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")
    if sync and path.resolve() == HISTORY_PATH.resolve():
        try:
            from gist_sync import trigger_background_sync

            trigger_background_sync(history, path)
        except Exception:
            pass


def mistake_key(opening_id: str, position_fen_key: str) -> str:
    return f"{opening_id}::{position_fen_key}"


def record_mistake(
    history: dict[str, Any],
    *,
    opening_id: str,
    opening_name: str,
    variation_id: str | None,
    variation_label: str,
    fen: str,
    position_fen_key: str,
    user_color: str,
    moves_san: list[str],
    moves_uci: list[str],
    played_san: str,
    best_uci: str,
    best_san: str,
    note: str,
    elo: int,
    loss_cp: int | None,
    path: Path = HISTORY_PATH,
) -> dict[str, Any]:
    key = mistake_key(opening_id, position_fen_key)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    entry = history["mistakes"].get(key)
    if entry is None:
        entry = {
            "key": key,
            "opening_id": opening_id,
            "opening_name": opening_name,
            "variation_id": variation_id,
            "variation_label": variation_label,
            "fen": fen,
            "fen_key": position_fen_key,
            "user_color": user_color,
            "moves_san": list(moves_san),
            "moves_uci": list(moves_uci),
            "played_san": played_san,
            "best_uci": best_uci,
            "best_san": best_san,
            "note": note,
            "elo": elo,
            "loss_cp": loss_cp,
            "mistakes_count": 1,
            "rework_successes": 0,
            "mastered": False,
            "last_seen": now,
        }
    else:
        entry["variation_id"] = variation_id or entry.get("variation_id")
        entry["variation_label"] = variation_label or entry.get("variation_label", "Ligne principale")
        entry["fen"] = fen
        entry["moves_san"] = list(moves_san)
        entry["moves_uci"] = list(moves_uci)
        entry["played_san"] = played_san
        entry["best_uci"] = best_uci
        entry["best_san"] = best_san
        entry["note"] = note or entry.get("note", "")
        entry["elo"] = elo
        entry["loss_cp"] = loss_cp
        entry["mistakes_count"] = int(entry.get("mistakes_count", 0)) + 1
        entry["mastered"] = False
        entry["last_seen"] = now
    history["mistakes"][key] = entry
    save_history(history, path)
    return entry


def record_rework_success(
    history: dict[str, Any],
    *,
    opening_id: str,
    position_fen_key: str,
    path: Path = HISTORY_PATH,
) -> bool:
    key = mistake_key(opening_id, position_fen_key)
    entry = history["mistakes"].get(key)
    if not entry:
        return False
    entry["rework_successes"] = int(entry.get("rework_successes", 0)) + 1
    entry["mastered"] = True
    entry["last_reviewed"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    from achievements import record_activity

    record_activity(history)
    save_history(history, path)
    return True


def record_session(
    history: dict[str, Any],
    *,
    opening_id: str,
    opening_name: str,
    variation_id: str | None,
    variation_label: str,
    elo: int,
    total_moves: int,
    first_try_correct: int,
    mistakes_count: int,
    path: Path = HISTORY_PATH,
) -> dict[str, Any]:
    accuracy = round(first_try_correct / max(total_moves, 1) * 100)
    session = {
        "date": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "opening_id": opening_id,
        "opening_name": opening_name,
        "variation_id": variation_id,
        "variation_label": variation_label,
        "elo": elo,
        "total_moves": total_moves,
        "first_try_correct": first_try_correct,
        "mistakes_count": mistakes_count,
        "accuracy": accuracy,
        "mastered": mistakes_count == 0 and total_moves > 0,
    }
    history["sessions"].insert(0, session)
    history["sessions"] = history["sessions"][:100]
    from achievements import record_activity

    record_activity(history, clean_drill=session["mastered"])
    save_history(history, path)
    return session


def get_unmastered_mistakes(history: dict[str, Any]) -> list[dict[str, Any]]:
    items = [item for item in history.get("mistakes", {}).values() if not item.get("mastered", False)]
    items.sort(key=lambda item: (-int(item.get("mistakes_count", 0)), item.get("last_seen", "")), reverse=False)
    items.sort(key=lambda item: (int(item.get("mistakes_count", 0)), item.get("last_seen", "")), reverse=True)
    return items


def get_weak_openings_summary(history: dict[str, Any]) -> list[dict[str, Any]]:
    """Aggregate unmastered positions by (opening_id, variation_label) for quick rework."""
    grouped: dict[tuple[str, str], dict[str, Any]] = {}
    for item in get_unmastered_mistakes(history):
        var_label = item.get("variation_label") or "Ligne principale"
        group_key = (item["opening_id"], var_label)
        bucket = grouped.get(group_key)
        if bucket is None:
            bucket = {
                "opening_id": item["opening_id"],
                "opening_name": item["opening_name"],
                "variation_id": item.get("variation_id"),
                "variation_label": var_label,
                "positions_count": 0,
                "total_mistakes": 0,
                "last_seen": item.get("last_seen", ""),
                "sample_elo": item.get("elo", 1100),
            }
            grouped[group_key] = bucket
        bucket["positions_count"] += 1
        bucket["total_mistakes"] += int(item.get("mistakes_count", 1))
        if item.get("last_seen", "") > bucket["last_seen"]:
            bucket["last_seen"] = item["last_seen"]
            bucket["sample_elo"] = item.get("elo", bucket["sample_elo"])
    result = list(grouped.values())
    result.sort(key=lambda row: (row["total_mistakes"], row["positions_count"], row["last_seen"]), reverse=True)
    return result


def mark_mistake_mastered(history: dict[str, Any], key: str, path: Path = HISTORY_PATH) -> None:
    if key in history.get("mistakes", {}):
        history["mistakes"][key]["mastered"] = True
        history["mistakes"][key]["last_reviewed"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        save_history(history, path)


def delete_mistake(history: dict[str, Any], key: str, path: Path = HISTORY_PATH) -> None:
    if key in history.get("mistakes", {}):
        del history["mistakes"][key]
        save_history(history, path)


def clear_history(path: Path = HISTORY_PATH) -> dict[str, Any]:
    fresh = _empty_history()
    save_history(fresh, path)
    return fresh


# ---------------------------------------------------------------------------
# Course progression (Chessly-style Chapters -> Studies -> Steps)
# ---------------------------------------------------------------------------

def get_study_progress(history: dict[str, Any], study_id: str) -> dict[str, bool]:
    raw = history.get("course_progress", {}).get("studies", {}).get(study_id, {})
    return {
        "learn": bool(raw.get("learn", False)),
        "drill": bool(raw.get("drill", False)),
        "sparring": bool(raw.get("sparring", False)),
    }


def get_chapter_progress(history: dict[str, Any], chapter: dict[str, Any]) -> dict[str, Any]:
    studies = chapter.get("studies", [])
    total = len(studies)
    drilled = 0
    learned = 0
    sparring_done = 0
    for st_item in studies:
        prog = get_study_progress(history, st_item["id"])
        if prog["learn"]:
            learned += 1
        if prog["drill"]:
            drilled += 1
        if prog["sparring"]:
            sparring_done += 1
    ch_raw = history.get("course_progress", {}).get("chapters", {}).get(chapter["id"], {})
    quiz_done = bool(ch_raw.get("quiz", False))
    return {
        "total_studies": total,
        "learned_studies": learned,
        "drilled_studies": drilled,
        "sparring_studies": sparring_done,
        "quiz": quiz_done,
        "quiz_unlocked": total > 0 and drilled >= total,
        "percent": round(((drilled + (1 if quiz_done else 0)) / max(total + 1, 1)) * 100),
    }


def get_opening_progress(history: dict[str, Any], opening: dict[str, Any]) -> dict[str, Any]:
    chapters = opening.get("chapters", [])
    total_studies = sum(len(ch.get("studies", [])) for ch in chapters)
    mastered_studies = 0
    quizzes_done = 0
    for ch in chapters:
        ch_prog = get_chapter_progress(history, ch)
        mastered_studies += ch_prog["drilled_studies"]
        if ch_prog["quiz"]:
            quizzes_done += 1
    total_units = total_studies + len(chapters)
    done_units = mastered_studies + quizzes_done
    return {
        "total_studies": total_studies,
        "mastered_studies": mastered_studies,
        "total_chapters": len(chapters),
        "quizzes_done": quizzes_done,
        "percent": round((done_units / max(total_units, 1)) * 100) if total_units else 0,
    }


def mark_study_step(
    history: dict[str, Any],
    study_id: str,
    step: str,
    path: Path = HISTORY_PATH,
) -> dict[str, Any]:
    if step not in {"learn", "drill", "sparring"}:
        raise ValueError(f"Unknown study step: {step}")
    cp = history.setdefault("course_progress", {"studies": {}, "chapters": {}})
    studies_map = cp.setdefault("studies", {})
    entry = studies_map.setdefault(study_id, {"learn": False, "drill": False, "sparring": False})
    entry[step] = True
    if step == "drill":
        entry["learn"] = True
    entry["updated_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    from achievements import record_activity

    record_activity(history, clean_drill=(True if step == "drill" else None))
    save_history(history, path)
    return entry


def mark_chapter_quiz(
    history: dict[str, Any],
    chapter_id: str,
    path: Path = HISTORY_PATH,
) -> dict[str, Any]:
    cp = history.setdefault("course_progress", {"studies": {}, "chapters": {}})
    chapters_map = cp.setdefault("chapters", {})
    entry = chapters_map.setdefault(chapter_id, {"quiz": False})
    entry["quiz"] = True
    entry["updated_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    from achievements import record_activity

    record_activity(history, clean_drill=True)
    save_history(history, path)
    return entry


def build_course_view_data(
    opening: dict[str, Any],
    history: dict[str, Any],
    *,
    chapter_index: int = 0,
    expanded_study_id: str | None = None,
    unlock_all: bool = False,
) -> dict[str, Any]:
    """Build structured view payload for the Chessly-style course path UI."""
    chapters = opening.get("chapters", [])
    if not chapters:
        return {"opening": opening["name"], "chapters": [], "chapterIndex": 0}

    safe_idx = max(0, min(chapter_index, len(chapters) - 1))
    chapter = chapters[safe_idx]
    ch_prog = get_chapter_progress(history, chapter)
    op_prog = get_opening_progress(history, opening)

    # Default expanded study: first unmastered study in this chapter, or first study
    study_ids = [s["id"] for s in chapter.get("studies", [])]
    if expanded_study_id not in study_ids:
        first_incomplete = next(
            (s["id"] for s in chapter["studies"] if not get_study_progress(history, s["id"])["drill"]),
            study_ids[0] if study_ids else None,
        )
        expanded_study_id = first_incomplete

    studies_payload = []
    for s in chapter.get("studies", []):
        sp = get_study_progress(history, s["id"])
        learn_done = sp["learn"]
        drill_done = sp["drill"]
        sparring_done = sp["sparring"]
        quiz_done = ch_prog["quiz"]

        learn_unlocked = True
        drill_unlocked = unlock_all or learn_done
        sparring_unlocked = unlock_all or drill_done
        quiz_unlocked = unlock_all or ch_prog["quiz_unlocked"]

        # Determine "VOUS ÊTES ICI" active node for this study
        if not learn_done:
            current_step = "learn"
        elif not drill_done:
            current_step = "drill"
        elif not sparring_done:
            current_step = "sparring"
        elif quiz_unlocked and not quiz_done:
            current_step = "quiz"
        else:
            current_step = "done"

        studies_payload.append(
            {
                "id": s["id"],
                "number": s["number"],
                "title": s["title"],
                "summary": s["summary"],
                "movesCount": s.get("user_moves_count", len(s.get("moves", [])) // 2),
                "mastered": drill_done,
                "expanded": s["id"] == expanded_study_id,
                "currentStep": current_step,
                "steps": [
                    {
                        "id": "learn",
                        "label": "Découvrir",
                        "subtitle": "Ligne guidée avec flèches",
                        "done": learn_done,
                        "unlocked": learn_unlocked,
                        "isCurrent": current_step == "learn",
                    },
                    {
                        "id": "drill",
                        "label": "Drill mémoire",
                        "subtitle": "Meilleurs coups sans erreur",
                        "done": drill_done,
                        "unlocked": drill_unlocked,
                        "isCurrent": current_step == "drill",
                    },
                    {
                        "id": "sparring",
                        "label": "Sparring",
                        "subtitle": "Continuer la partie",
                        "done": sparring_done,
                        "unlocked": sparring_unlocked,
                        "isCurrent": current_step == "sparring",
                    },
                    {
                        "id": "quiz",
                        "label": "Quiz du chapitre",
                        "subtitle": (
                            f"Mélange des {ch_prog['total_studies']} études"
                            if quiz_unlocked
                            else f"Maîtrise {ch_prog['drilled_studies']}/{ch_prog['total_studies']} études"
                        ),
                        "done": quiz_done,
                        "unlocked": quiz_unlocked,
                        "isCurrent": current_step == "quiz",
                    },
                ],
            }
        )

    return {
        "openingId": opening["id"],
        "openingName": opening["name"],
        "badge": opening.get("badge", opening["name"]),
        "color": opening["color"],
        "openingProgress": op_prog,
        "chapterIndex": safe_idx,
        "chapterCount": len(chapters),
        "chapter": {
            "id": chapter["id"],
            "number": chapter["number"],
            "title": chapter["title"],
            "subtitle": chapter["subtitle"],
            "progress": ch_prog,
            "studies": studies_payload,
        },
        "chaptersNav": [
            {
                "index": idx,
                "id": ch["id"],
                "number": ch["number"],
                "title": ch["title"],
                "done": get_chapter_progress(history, ch)["quiz"],
                "drilled": get_chapter_progress(history, ch)["drilled_studies"],
                "total": len(ch.get("studies", [])),
            }
            for idx, ch in enumerate(chapters)
        ],
    }
