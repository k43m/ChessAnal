"""The Blunder Nutcracker (Coach Squirrel / Maître Noisette & Acorn Pawn / Gland Pion)
— plain-French sarcastic post-game analysis with ZERO engine eval jargon + Lichess importer."""

from __future__ import annotations

import io
from typing import Any

import chess
import chess.engine
import chess.pgn
import requests

LICHESS_API = "https://lichess.org/api/games/user"
HEADERS = {"User-Agent": "ChessNuts-local/1.0 (personal chess analysis)", "Accept": "application/x-chess-pgn"}

PIECE_NAMES_FR = {
    chess.PAWN: "un pion",
    chess.KNIGHT: "ton cavalier",
    chess.BISHOP: "ton fou",
    chess.ROOK: "ta tour",
    chess.QUEEN: "ta dame",
    chess.KING: "ton roi",
}

OPP_PIECE_NAMES_FR = {
    chess.PAWN: "un pion",
    chess.KNIGHT: "son cavalier",
    chess.BISHOP: "son fou",
    chess.ROOK: "sa tour",
    chess.QUEEN: "sa dame",
}

PIECE_VALUES = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 100,
}


def fetch_lichess_games(username: str, max_games: int = 20) -> list[chess.pgn.Game]:
    """Load recent public games from Lichess as python-chess Game objects."""
    resp = requests.get(
        f"{LICHESS_API}/{username}",
        headers=HEADERS,
        params={"max": max(1, min(100, int(max_games))), "opening": "true"},
        timeout=25,
    )
    if resp.status_code == 404:
        raise ValueError("Pseudo Lichess introuvable.")
    resp.raise_for_status()
    games: list[chess.pgn.Game] = []
    stream = io.StringIO(resp.text)
    while game := chess.pgn.read_game(stream):
        games.append(game)
    return games


def _find_newly_hung_piece(board_after: chess.Board, user_color: chess.Color, moved_to: chess.Square) -> tuple[int, chess.Square] | None:
    """Detect if the user just put a valuable piece en prise on `moved_to` or left one hanging."""
    opp = not user_color
    moved_piece = board_after.piece_at(moved_to)
    if moved_piece and moved_piece.color == user_color and moved_piece.piece_type in (chess.QUEEN, chess.ROOK, chess.BISHOP, chess.KNIGHT):
        attackers = board_after.attackers(opp, moved_to)
        defenders = board_after.attackers(user_color, moved_to)
        if attackers:
            cheapest_att = min(PIECE_VALUES[board_after.piece_at(sq).piece_type] for sq in attackers if board_after.piece_at(sq))
            if not defenders or cheapest_att < PIECE_VALUES[moved_piece.piece_type]:
                return moved_piece.piece_type, moved_to

    best_hung: tuple[int, chess.Square] | None = None
    best_val = 0
    for sq in chess.SQUARES:
        p = board_after.piece_at(sq)
        if not p or p.color != user_color or p.piece_type in (chess.PAWN, chess.KING):
            continue
        if board_after.is_attacked_by(opp, sq) and not board_after.is_attacked_by(user_color, sq):
            val = PIECE_VALUES[p.piece_type]
            if val > best_val:
                best_val = val
                best_hung = (p.piece_type, sq)
    return best_hung


def diagnose_blunder_plain_french(
    before: chess.Board,
    move: chess.Move,
    after: chess.Board,
    best_move: chess.Move | None,
    *,
    score_before: int,
    score_after: int,
    mate_before: int | None,
    mate_after: int | None,
    user_color: chess.Color,
) -> dict[str, str]:
    """Generate a cheeky Coach Squirrel ('Maître Noisette') Blunder Nutcracker alert + 1-sentence plain-French explanation (ZERO +2.45 jargon)."""
    san = before.san(move)
    best_san = before.san(best_move) if best_move else "un meilleur coup"
    loss = max(0, score_before - score_after)
    move_num = before.fullmove_number

    # 1. Allowed forced checkmate
    if mate_after is not None and mate_after < 0:
        n = abs(mate_after)
        return {
            "medal": "💥 CRACK ! Portes ouvertes sur le Roi",
            "severity": "critical",
            "explanation": (
                f"CRACK ! Avec {san}, tu viens d'offrir un échec et mat en {n} coup{'s' if n > 1 else ''} ! "
                f"Maître Noisette te conseillait {best_san} pour fermer la porte du chêne."
            ),
        }

    # 2. Missed forced checkmate
    if mate_before is not None and mate_before > 0 and (mate_after is None or mate_after <= 0):
        return {
            "medal": "🔍 Loupe embuée ! Mat manqué",
            "severity": "critical",
            "explanation": (
                f"Gland Pion a laissé tomber sa loupe : tu avais un échec et mat imparable avec {best_san}, "
                f"et tu as joué {san} !"
            ),
        }

    # 3. Hung a piece directly -> Classic Nutcracker CRACK!
    hung = _find_newly_hung_piece(after, user_color, move.to_square)
    if hung is not None:
        ptype, sq = hung
        pname = PIECE_NAMES_FR.get(ptype, "une pièce")
        sq_name = chess.square_name(sq)
        if sq == move.to_square:
            return {
                "medal": "💥 CRACK ! Le Casse-Noix",
                "severity": "blunder",
                "explanation": (
                    f"CRACK ! Donner {pname} gratuitement sur {sq_name} au {move_num}e coup ? "
                    f"Une noisette bien dure à avaler ! Avec {best_san}, tout restait bien protégé."
                ),
            }
        return {
            "medal": "💥 CRACK ! Pièce oubliée",
            "severity": "blunder",
            "explanation": (
                f"CRACK ! Gland Pion a oublié {pname} sans défense sur {sq_name}. "
                f"Il fallait jouer {best_san} !"
            ),
        }

    # 4. Missed free capture of opponent piece
    if best_move is not None and before.is_capture(best_move):
        captured = before.piece_at(best_move.to_square)
        if captured and captured.piece_type in OPP_PIECE_NAMES_FR and captured.piece_type != chess.PAWN:
            cname = OPP_PIECE_NAMES_FR[captured.piece_type]
            sq_name = chess.square_name(best_move.to_square)
            return {
                "medal": "🥜 Noisette laissée sur la table",
                "severity": "blunder",
                "explanation": (
                    f"Ton adversaire t'offrait {cname} gratuitement en {sq_name} ! "
                    f"Avec {best_san}, Maître Noisette l'aurait croquée tout cru."
                ),
            }

    # 5. Heavy tactical blunder
    if loss >= 350:
        return {
            "medal": "🐿️ Tu as cliqué et prié ?",
            "severity": "blunder",
            "explanation": (
                f"Tu as calculé {san}, ou tu as juste cliqué en priant ? "
                f"Le vrai coup malin était {best_san}."
            ),
        }

    # 6. Standard mistake
    return {
        "medal": "🌰 Coquille fissurée",
        "severity": "mistake",
        "explanation": (
            f"{san} complique la vie de Gland Pion. "
            f"{best_san} gardait une position solide comme un chêne."
        ),
    }


def run_blunder_radar(
    games: list[chess.pgn.Game],
    username: str,
    engine_path: str,
    depth: int = 12,
    count: int = 5,
) -> dict[str, Any]:
    """Scan recent games with Stockfish and return Coach Squirrel's jargon-free Blunder Nutcracker report."""
    engine = chess.engine.SimpleEngine.popen_uci(engine_path)
    reviewed = 0
    blunders: list[dict[str, Any]] = []
    galaxy_moves: list[dict[str, Any]] = []
    clean_games = 0
    try:
        for game in games[:count]:
            board = game.board()
            is_white = game.headers.get("White", "").casefold() == username.casefold()
            user_color = chess.WHITE if is_white else chess.BLACK
            game_blunders = 0
            opponent = game.headers.get("Black" if is_white else "White", "Adversaire")
            game_date = game.headers.get("Date", "").replace(".", "-")

            for move in game.mainline_moves():
                mover_is_user = board.turn == user_color
                if not mover_is_user:
                    board.push(move)
                    continue

                before = board.copy()
                limit = chess.engine.Limit(depth=depth, time=0.18)
                info_before = engine.analyse(before, limit)
                pov_before = info_before["score"].pov(user_color)
                score_before = pov_before.score(mate_score=10000)
                mate_before = pov_before.mate()
                best_move = info_before.get("pv", [None])[0]

                board.push(move)
                info_after = engine.analyse(board, limit)
                pov_after = info_after["score"].pov(user_color)
                score_after = pov_after.score(mate_score=10000)
                mate_after = pov_after.mate()

                loss = max(0, score_before - score_after)
                reviewed += 1

                if loss >= 220:
                    game_blunders += 1
                    diag = diagnose_blunder_plain_french(
                        before,
                        move,
                        board,
                        best_move,
                        score_before=score_before,
                        score_after=score_after,
                        mate_before=mate_before,
                        mate_after=mate_after,
                        user_color=user_color,
                    )
                    blunders.append({
                        "date": game_date,
                        "opponent": opponent,
                        "color": "w" if is_white else "b",
                        "color_label": "Blancs" if is_white else "Noirs",
                        "move_label": f"{before.fullmove_number}{'.' if is_white else '...'} {before.san(move)}",
                        "played_san": before.san(move),
                        "played_uci": move.uci(),
                        "best_san": before.san(best_move) if best_move else "?",
                        "best_uci": best_move.uci() if best_move else "",
                        "medal": diag["medal"],
                        "explanation": diag["explanation"],
                        "fen": before.fen(),
                    })
                elif (
                    best_move == move
                    and loss <= 15
                    and before.ply() >= 8
                    and (before.is_capture(move) or board.is_check())
                    and score_after >= 180
                    and len(galaxy_moves) < 6
                ):
                    galaxy_moves.append({
                        "date": game_date,
                        "opponent": opponent,
                        "move_label": f"{before.fullmove_number}{'.' if is_white else '...'} {before.san(move)}",
                        "medal": "🌰 Gland d'Or !",
                        "explanation": (
                            f"Génie absolu ! Maître Noisette fait un high-five à Gland Pion pour ce superbe {before.san(move)} !"
                        ),
                    })
            if game_blunders == 0:
                clean_games += 1
    finally:
        engine.quit()

    return {
        "reviewed": reviewed,
        "games_analyzed": min(count, len(games)),
        "clean_games": clean_games,
        "blunders": blunders[:15],
        "galaxy_moves": galaxy_moves,
    }
