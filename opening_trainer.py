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

    engine_best_move: chess.Move | None = None
    loss_cp: int | None = None

    if engine is not None:
        try:
            engine.configure({"UCI_LimitStrength": False, "Skill Level": 20})
        except chess.engine.EngineError:
            pass
        info_before = engine.analyse(board, chess.engine.Limit(depth=depth))
        engine_best_move = info_before.get("pv", [None])[0]
        score_before = info_before["score"].pov(user_color).score(mate_score=10000)

        after = board.copy()
        after.push(user_move)
        info_after = engine.analyse(after, chess.engine.Limit(depth=depth))
        score_after = info_after["score"].pov(user_color).score(mate_score=10000)
        loss_cp = max(0, score_before - score_after)

    # Case 1: Position has curated opening best move(s)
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
                "loss_cp": loss_cp,
                "note": book_note,
                "source": "book",
            }
        # After the opening identity is established (ply >= 6), also accept moves tied for #1 by Stockfish
        if board.ply() >= 6 and expected_override_uci is None and loss_cp is not None and loss_cp <= 15:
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
    return {"version": 1, "mistakes": {}, "sessions": []}


def load_history(path: Path = HISTORY_PATH) -> dict[str, Any]:
    if not path.is_file():
        return _empty_history()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            return _empty_history()
        data.setdefault("version", 1)
        data.setdefault("mistakes", {})
        data.setdefault("sessions", [])
        return data
    except (OSError, json.JSONDecodeError):
        return _empty_history()


def save_history(history: dict[str, Any], path: Path = HISTORY_PATH) -> None:
    path.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")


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
