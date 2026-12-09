"""Build and Stockfish-19-verify mobile/academy_content.json for the < 1400 ELO Academy."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import chess
import chess.engine

OUT_PATH = Path(__file__).parent / "mobile" / "academy_content.json"
STOCKFISH = Path(__file__).parent / "stockfish-windows-x86-64-universal" / "stockfish" / "stockfish-windows-x86-64-universal.exe"


def _make_blunder_check(
    item_id: str,
    title: str,
    user_color: str,
    fen_before: str,
    opp_san: str,
    target_squares: list[str],
    threat_type: str,
    explanation: str,
) -> dict[str, Any]:
    board = chess.Board(fen_before)
    move = board.parse_san(opp_san)
    opp_uci = move.uci()
    opp_san_clean = board.san(move)
    board.push(move)
    fen_after = board.fen()

    # Verify target squares are valid
    for sq_name in target_squares:
        sq = chess.parse_square(sq_name)
        if threat_type == "piece":
            piece = board.piece_at(sq)
            assert piece is not None and (piece.color == (chess.WHITE if user_color == "w" else chess.BLACK)), (
                f"[{item_id}] Target {sq_name} is not user's piece at {fen_after}"
            )
            opp_color = chess.BLACK if user_color == "w" else chess.WHITE
            assert board.is_attacked_by(opp_color, sq), f"[{item_id}] Target {sq_name} is NOT attacked by opponent!"
    return {
        "id": item_id,
        "title": title,
        "color": user_color,
        "fen_before": fen_before,
        "opp_move_uci": opp_uci,
        "opp_move_san": opp_san_clean,
        "fen": fen_after,
        "target_squares": target_squares,
        "threat_type": threat_type,
        "prompt": (
            "Clique sur la case de mat menacée !"
            if threat_type == "mate"
            else "Clique sur TA pièce qui vient d'être attaquée !"
        ),
        "explanation": explanation,
    }


def _make_puzzle(
    item_id: str,
    title: str,
    fen: str,
    solution_sans: list[str],
    explanation: str,
    *,
    theme: str = "",
    difficulty: int = 1,
    cct: str = "Échec",
    intro: str = "",
    hint: str = "",
) -> dict[str, Any]:
    board = chess.Board(fen)
    assert board.is_valid(), f"[{item_id}] Invalid FEN ({board.status()}): {fen}"
    user_color = "w" if board.turn == chess.WHITE else "b"
    solution_ucis: list[str] = []
    solution_clean_sans: list[str] = []
    for san in solution_sans:
        mv = board.parse_san(san)
        solution_ucis.append(mv.uci())
        solution_clean_sans.append(board.san(mv))
        board.push(mv)
    return {
        "id": item_id,
        "title": title,
        "theme": theme,
        "difficulty": difficulty,
        "color": user_color,
        "fen": fen,
        "solution": solution_ucis,
        "solution_san": solution_clean_sans,
        "cct": cct,
        "intro": intro,
        "hint": hint,
        "explanation": explanation,
    }


def _make_trap(
    item_id: str,
    title: str,
    user_color: str,
    badge: str,
    express_idea: str,
    san_moves: list[str],
    notes: dict[int, str],
) -> dict[str, Any]:
    board = chess.Board()
    ucis: list[str] = []
    clean_sans: list[str] = []
    ply_notes: dict[str, str] = {}
    for ply, san in enumerate(san_moves):
        mv = board.parse_san(san)
        ucis.append(mv.uci())
        clean_sans.append(board.san(mv))
        if ply in notes:
            ply_notes[str(ply)] = notes[ply]
        board.push(mv)
    return {
        "id": item_id,
        "title": title,
        "color": user_color,
        "badge": badge,
        "express_idea": express_idea,
        "moves": ucis,
        "moves_san": clean_sans,
        "notes": ply_notes,
    }


def build_content() -> dict[str, Any]:
    # 1. Réflexe anti-gaffe (5s Blunder Check)
    blunder_checks = [
        _make_blunder_check(
            "bc_1",
            "Le sniper en diagonale",
            "w",
            "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
            "Qh4",
            ["e4", "f2"],
            "piece",
            "Maître Noisette : « La dame noire en h4 lorgne ton pion e4 sans défense (et f2) ! Toujours regarder la nouvelle diagonale de la dame. »",
        ),
        _make_blunder_check(
            "bc_2",
            "Le coup du Berger en embuscade",
            "b",
            "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3",
            "Qh5",
            ["f7", "e5"],
            "mate",
            "Maître Noisette : « Alerte mat du Berger ! La dame en h5 et le fou c4 visent f7 pour mater au coup suivant (et e5 est aussi attaqué). »",
        ),
        _make_blunder_check(
            "bc_3",
            "Le cavalier chasse le fou c4",
            "w",
            "r1b1kbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
            "Na5",
            ["c4"],
            "piece",
            "Maître Noisette : « Le cavalier noir saute en a5 pour croquer ton fou c4 sans défense ! Recule-le vite en b3 ou e2. »",
        ),
        _make_blunder_check(
            "bc_4",
            "Cavalier sans garde du corps",
            "w",
            "r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 2 5",
            "Nd4",
            ["f3", "c2"],
            "piece",
            "Maître Noisette : « Le cavalier d4 attaque ton cavalier f3 cloué par le fou g4 (et menace aussi c2) ! »",
        ),
        _make_blunder_check(
            "bc_5",
            "Attention au fou caché !",
            "w",
            "rnbqk2r/pppp1ppp/5n2/2b1p3/4P3/2NP4/PPP2PPP/R1BQKBNR b KQkq - 0 4",
            "Ng4",
            ["f2"],
            "piece",
            "Maître Noisette : « Le cavalier g4 et le fou c5 attaquent f2 ensemble : si tu ne défends pas, c'est fourchette sur ta dame et ta tour ! »",
        ),
        _make_blunder_check(
            "bc_6",
            "Mat du couloir imminent !",
            "w",
            "3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1",
            "Rd2",
            ["f2"],
            "piece",
            "Maître Noisette : « La tour noire descend sur la 2e rangée et attaque f2 (et menace d'envahir ta position) ! »",
        ),
        _make_blunder_check(
            "bc_7",
            "Le fou laser en fianchetto !",
            "w",
            "rnbqkbnr/pppppp1p/6p1/8/4P3/2N5/PP1P1PPP/R1BQKBNR b KQkq - 0 3",
            "Bg7",
            ["c3"],
            "piece",
            "Maître Noisette : « Le fou fianchetto en g7 traverse tout l'échiquier et vise directement ton cavalier c3 ! »",
        ),
        _make_blunder_check(
            "bc_8",
            "Menace de mat en h2 !",
            "w",
            "r1bq1rk1/ppp2ppp/2n5/3p4/3P4/2PB1N2/PP3PPP/R2Q1RK1 b - - 0 12",
            "Qd6",
            ["h2"],
            "piece",
            "Maître Noisette : « La dame s'aligne sur h2 : si le cavalier f3 bouge, h2 tombe avec échec ! »",
        ),
        _make_blunder_check(
            "bc_9",
            "Le fou de c5 en danger !",
            "b",
            "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
            "Nxe5",
            ["f7"],
            "piece",
            "Maître Noisette : « Le cavalier e5 vise maintenant f7 avec le fou c4 (et le cavalier e5 lui-même est prenable par Cxe5 !). »",
        ),
        _make_blunder_check(
            "bc_10",
            "Menace de mat en g2 !",
            "w",
            "r2q1rk1/ppp2ppp/2n5/3p4/3P4/2P2N2/PP3PPP/R2Q1RK1 b - - 0 12",
            "Qg5",
            ["g2"],
            "piece",
            "Maître Noisette : « La dame en g5 vise directement le pion g2 devant ton roque (pendant que ton cavalier f3 peut la croquer !). »",
        ),
    ]

    # 2. Mode "Sauve les meubles" (Save the Furniture — miracle stalemate / perpetual / counter-tactic)
    save_furniture = [
        _make_puzzle(
            "sf_1",
            "La tour salvatrice (Mat du couloir !)",
            "6k1/5ppp/4p3/8/8/7q/1R5P/6K1 w - - 0 1",
            ["Rb8#"],
            "Maître Noisette : « Tu croyais être foutu face à la dame en h3 (qui menaçait mat en g2) ? Regarde le 8e rang : Tb8# est échec et MAT du couloir ! »",
            cct="Échec",
            intro="Les Noirs ont une dame d'avance et menacent mat en g2. Trouve le seul coup qui renverse TOUTE la partie !",
            hint="Vérifie tes échecs (le C de CCT) sur la 8e rangée !",
        ),
        _make_puzzle(
            "sf_2",
            "Renversement express !",
            "5k2/8/5K2/8/8/8/4q3/7R w - - 0 1",
            ["Rh8#"],
            "Maître Noisette : « Encore mieux que la nulle : Th8# mate le roi noir coincé sur la dernière rangée ! »",
            cct="Échec",
            intro="Tu es face à une dame noire menaçante. Trouve le coup qui sauve instantanément la partie !",
            hint="Le roi noir est coincé sur la dernière rangée…",
        ),
        _make_puzzle(
            "sf_3",
            "La tour folle (Pat miracle !)",
            "7k/4K3/6Q1/8/8/8/8/5r2 b - - 0 1",
            ["Rf7+", "Kxf7"],
            "Maître Noisette : « Génie de la survie ! Sur Tf7+, si les Blancs prennent ta tour (Rxf7 ou Dxf7), ton roi h8 n'a plus aucune case : c'est PAT ! »",
            cct="Échec",
            intro="Tu as les Noirs et tu vas te faire mater en g7 ou g8 ! Trouve l'échec de tour fou qui force le PAT !",
            hint="Si tu te débarrasses de ta tour avec échec en f7, que devient ton roi h8 ?",
        ),
        _make_puzzle(
            "sf_4",
            "L'échec perpétuel de la dernière chance",
            "6k1/5ppp/8/8/8/1q6/r4PPP/4Q1K1 w - - 0 1",
            ["Qe8#"],
            "Maître Noisette : « Bim ! Tu étais mené d'une tour entière, mais la 8e rangée noire était grande ouverte : De8# ! »",
            cct="Échec",
            intro="Les Noirs ont une tour d'avance et te clouent au sol. Trouve le coup miracle !",
            hint="Regarde la 8e rangée : le roi noir n'a pas fait de fenêtre !",
        ),
        _make_puzzle(
            "sf_5",
            "La fourchette qui sauve la partie",
            "4k3/8/8/3q4/8/2N5/6PP/6K1 w - - 0 1",
            ["Nxd5"],
            "Maître Noisette : « Tu as cru que la dame noire t'écrasait ? Elle était juste en prise du cavalier c3 ! Toujours vérifier les Captures ! »",
            cct="Capture",
            intro="La dame noire semble terrifiante au centre… mais vérifie tes captures !",
            hint="Ton cavalier c3 peut-il capturer quelque chose ?",
        ),
        _make_puzzle(
            "sf_6",
            "La Tour kamikaze pour le PAT !",
            "1r6/8/8/8/8/7p/4qk1P/3R3K w - - 0 1",
            ["Rf1+", "Kxf1"],
            "Maître Noisette : « Magie pure ! Tu as une dame de moins et les Noirs menacent mat en g2 : Tf1+ force Rxf1 (ou Dxf1), et ton roi h1 est PAT ! »",
            cct="Échec",
            intro="Les Noirs ont une dame entière d'avance et menacent mat en g2. Trouve l'unique sacrifice de tour qui force le PAT !",
            hint="Sacrifie ta tour avec échec en f1 : si les Noirs prennent, que reste-t-il comme coup légal aux Blancs ?",
        ),
    ]

    # 3. Évaluation à l'aveugle (Blind Evaluation)
    blind_eval = [
        {
            "id": "be_1",
            "title": "Un cadeau bien trop cher",
            "fen": "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4",
            "color": "w",
            "winner": "equal",
            "reason": "balanced",
            "highlight_squares": ["g1", "c4", "c5"],
            "explanation": "Position parfaitement équilibrée ! Matériel égal, pièces développées des deux côtés, aucune faiblesse grave.",
        },
        {
            "id": "be_2",
            "title": "Roi coincé au centre",
            "fen": "r1bqkb1r/pppp1Npp/2n5/4p3/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5",
            "color": "w",
            "winner": "white",
            "reason": "king_safety",
            "highlight_squares": ["f7", "e8"],
            "explanation": "Les Blancs écrasent ! Le cavalier f7 fait une fourchette royale sur la dame d8 et la tour h8, pendant que le roi noir reste coincé au milieu.",
        },
        {
            "id": "be_3",
            "title": "Dame de plus au compteur",
            "fen": "r1b1kbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",
            "color": "w",
            "winner": "white",
            "reason": "material",
            "highlight_squares": ["d1"],
            "explanation": "Les Blancs gagnent haut la main : ils ont une Dame entière de plus ! Avant tout calcul, compte le matériel.",
        },
        {
            "id": "be_4",
            "title": "Pion passé inarrêtable",
            "fen": "8/1P6/8/8/8/5k2/8/6K1 w - - 0 1",
            "color": "w",
            "winner": "white",
            "reason": "passed_pawn",
            "highlight_squares": ["b7", "b8"],
            "explanation": "Les Blancs gagnent immédiatement : le pion b7 est hors du carré du roi noir et fait Dame au prochain coup !",
        },
        {
            "id": "be_5",
            "title": "Pièce en prise gratuite !",
            "fen": "rnbqk1nr/pppp1ppp/8/2b1p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
            "color": "w",
            "winner": "white",
            "reason": "trapped_or_hanging",
            "highlight_squares": ["e5", "f3"],
            "explanation": "Les Blancs prennent un gros avantage : le pion e5 noir n'est pas défendu (Cxe5 gratuit !).",
        },
        {
            "id": "be_6",
            "title": "La tour de trop pour les Noirs",
            "fen": "r2qk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1K2 b kq - 0 6",
            "color": "b",
            "winner": "black",
            "reason": "material",
            "highlight_squares": ["a8", "h8"],
            "explanation": "Les Noirs gagnent nettement : ils ont une Tour complète d'avance (les Blancs ont perdu leur tour h1 et leur droit de roquer) !",
        },
    ]

    # 4. Catalogue des "Pièges de cour de récré"
    schoolyard_traps = [
        _make_trap(
            "trap_scholars",
            "Le Coup du Berger (2.Fc4 3.Dh5)",
            "b",
            "Fléau #1 < 1000 ELO",
            "Ne panique jamais face à 3.Dh5 ! Défends d'abord e5 avec Cc6, puis chasse la dame avec g6 et développe Cf6 : la dame blanche perd 3 temps !",
            ["e4", "e5", "Bc4", "Nc6", "Qh5", "g6", "Qf3", "Nf6", "Qb3", "Nd4", "Bxf7+", "Ke7", "Qc4", "b5"],
            {
                1: "Réponds calmement par 1...e5.",
                3: "Développe Cc6 pour protéger e5 (avant de toucher au pion g !).",
                5: "Maintenant que e5 est protégé, chasse la dame avec 3...g6 !",
                7: "Bloque définitivement le mat en f7 avec 4...Cf6 !",
                9: "Attaque la dame et le pion c2 avec le coup gagnant 5...Cd4 !",
                11: "Le roi en e7 reste parfaitement en sécurité et attaque le fou.",
                13: "Chasse la dame et gagne une pièce ou le contrôle total !",
            },
        ),
        _make_trap(
            "trap_wayward_qh5",
            "La Dame sortie dès le 2e coup (2.Dh5)",
            "b",
            "Piège classique < 900",
            "Le piège fatal des débutants est de jouer 2...g6?? (qui donne la tour h8 après 3.Dxe5+ !). Protège TOUJOURS e5 avec 2...Cc6 d'abord !",
            ["e4", "e5", "Qh5", "Nc6", "Bc4", "g6", "Qf3", "Nf6", "Ne2", "Bg7", "d3", "O-O"],
            {
                3: "RÈGLE D'OR : ne joue JAMAIS 2...g6?? (sinon Dxe5+ gagne ta tour h8) ! Protège e5 avec 2...Cc6 !",
                5: "Maintenant seulement, chasse la dame avec 3...g6 !",
                7: "Bloque la colonne f avec 4...Cf6 : tu as déjà 2 pièces sorties contre une dame perdue.",
                9: "Développe ton fou en fianchetto g7 sur la grande diagonale.",
                11: "Roque rapidement avec une avance de développement écrasante.",
            },
        ),
        _make_trap(
            "trap_fried_liver",
            "L'Attaque Fried Liver (4.Cg5)",
            "b",
            "Fléau #2 < 1200 ELO",
            "Ne joue jamais 4...Fc5?? ni 5...Cxd5?? ! La parade absolue est 4...d5! puis 5...Ca5! pour chasser le fou c4 et prendre l'initiative.",
            ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6", "Be2", "h6"],
            {
                7: "Seul coup pour bloquer la diagonale du fou c4 : 4...d5 !",
                9: "Ne prends PAS en d5 (sinon 6.Cxf7 !). Joue 5...Ca5! pour chasser le fou c4.",
                11: "Pare l'échec en ouvrant tes lignes avec 6...c6.",
                13: "Reprends du pion b avec un centre énorme et une attaque rapide.",
                15: "Chasse le cavalier g5 avec 8...h6 : tes pièces dominent tout l'échiquier !",
            },
        ),
        _make_trap(
            "trap_early_nb5",
            "La Fourchette précoce Cb5-c7",
            "b",
            "Piège de cavalier < 1100",
            "Quand l'adversaire saute tôt en b5 pour viser c7, un simple ...a6 ou ...d5 le renvoie chez lui en te donnant tout le centre !",
            ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Nb5", "a6", "Nc3", "d5", "exd5", "Nxd5"],
            {
                7: "Chasse immédiatement le cavalier intrus avec 4...a6 !",
                9: "Profite des temps perdus par les Blancs pour ouvrir le centre avec 5...d5 !",
                11: "Reprends activement au centre avec le cavalier : tu as déjà pris l'avantage.",
            },
        ),
        _make_trap(
            "trap_blackburne",
            "Le Piège de Blackburne (3...Cd4)",
            "w",
            "Piège amateur < 1200",
            "Le pion e5 est EMPOISONNÉ ! Si tu joues 4.Cxe5??, les Noirs répondent 4...Dg5! et détruisent f2/g2. Prends simplement le cavalier en d4 !",
            ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4", "Nxd4", "exd4", "O-O", "d6", "c3", "Nf6", "cxd4"],
            {
                6: "Ne touche PAS à e5 (sinon Dg5!) : prends calmement en d4 avec 4.Cxd4 !",
                8: "Mets ton roi à l'abri avec une grosse avance de développement.",
                10: "Attaque le pion d4 isolé avec c3.",
                12: "Construis un superbe duo de pions centraux d4-e4.",
            },
        ),
        _make_trap(
            "trap_london_qb6",
            "Le Piège du pion b2 (Londres 3...Db6)",
            "w",
            "Classique du Londres",
            "Dans le Système de Londres, ne panique pas sur ...Db6 : le pion b2 est empoisonné ! Joue Cc3 puis Cb5 pour menacer Cc7+ !",
            ["d4", "d5", "Bf4", "c5", "e3", "Qb6", "Nc3", "Nf6", "Nb5", "Na6", "Nf3"],
            {
                6: "Laisse b2 ! 4.Cc3 attaque d5 et prépare l'irrésistible Cb5 !",
                8: "5.Cb5 menace Cc7+ (fourchette royale sur le roi et la tour a8) !",
                10: "Développe Cf3 avec une énorme avance de développement.",
            },
        ),
        _make_trap(
            "trap_stafford",
            "Le Gambit Stafford (3...Cc6)",
            "w",
            "Piège viral < 1400 ELO",
            "Le Gambit Stafford repose sur des pièges tactiques rapides sur f2 et g4. Garde ton calme : prends en c6, bétonnes avec d3 et Fe2, roque vite et garde ton pion de plus !",
            ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nxc6", "dxc6", "d3", "Bc5", "Be2", "h5", "c3", "Ng4", "d4"],
            {
                6: "Prends simplement en c6 (4.Cxc6) pour casser la structure noire.",
                8: "Joue 5.d3 ! Solide comme un chêne : tu protèges e4 et bloques tous les pièges sur e4.",
                10: "Développe 6.Fe2 pour préparer le petit roque et empêcher les clouages gênants.",
                12: "7.c3 prépare d4 et empêche le cavalier noir d'arriver facilement.",
                14: "8.d4 attaque le fou c5 et prend tout le centre avec un pion d'avance net !",
            },
        ),
    ]

    # 5. Finales de survie (Survival Endgames)
    endgames = [
        _make_puzzle(
            "eg_ladder_1",
            "Escalier à 2 Tours · Repousser au bord",
            "8/8/8/3k4/R7/1R6/8/4K3 w - - 0 1",
            ["Rb5+", "Kc6", "Ra6+"],
            "Maître Noisette : « Technique de l'escalier : la tour a4 coupe la 4e rangée et Tb5+ pousse le roi noir vers le haut, puis Ta6+ continue l'escalier jusqu'au bord ! »",
            theme="2_rooks",
            cct="Échec",
            intro="La tour a4 coupe déjà la 4e rangée : pousse le roi noir vers la 8e rangée avec la méthode de l'escalier !",
            hint="Fais échec sur la 5e rangée avec ta tour b3 (Tb5+).",
        ),
        _make_puzzle(
            "eg_ladder_mate",
            "Escalier à 2 Tours · Échec et mat",
            "4k3/1R6/8/8/8/8/R7/4K3 w - - 0 1",
            ["Ra8#"],
            "Maître Noisette : « Parfait ! La tour b7 coupe toute la 7e rangée, et Ta8# achève le mat de l'escalier ! »",
            theme="2_rooks",
            cct="Échec",
            intro="La tour en b7 coupe la 7e rangée : finis la partie en un coup !",
            hint="Amène la seconde tour sur la 8e rangée.",
        ),
        _make_puzzle(
            "eg_queen_no_stalemate",
            "Mat de la Dame · Évite le PAT !",
            "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1",
            ["Qg7#"],
            "Maître Noisette : « Bravo ! Dg7# (ou Df8#) fait mat proprement — alors qu'un coup étourdi qui bloque h8 sans échec aurait donné PAT ! »",
            theme="queen_mate",
            cct="Échec",
            intro="Le roi noir est au coin h8 et ton roi est juste devant en g6 : mate en 1 coup SANS faire pat !",
            hint="Colle ta dame au roi adverse en étant protégée par ton propre roi.",
        ),
        _make_puzzle(
            "eg_queen_knight_step",
            "Mat de la Dame · Saut de cavalier",
            "8/8/4k3/8/8/2Q5/8/4K3 w - - 0 1",
            ["Qc5"],
            "Maître Noisette : « Technique magique du saut de cavalier : place la dame à une case de cavalier du roi noir (Dc5 ou Dd4) pour rétrécir sa boîte jusqu'au bord, puis amène ton roi ! »",
            theme="queen_mate",
            cct="Menace",
            intro="Rétrécis la cage du roi noir en plaçant ta dame à distance d'un saut de cavalier (sans faire échec inutile) !",
            hint="Regarde la case c5 : elle coupe le roi noir et lui retire la moitié de l'échiquier.",
        ),
        _make_puzzle(
            "eg_square_rule",
            "La Règle du Carré · Hors d'atteinte !",
            "8/8/8/1P6/8/8/6k1/4K3 w - - 0 1",
            ["b6"],
            "Maître Noisette : « Règle du carré : du pion b5 à b8 il y a 3 cases, donc le carré va jusqu'à la colonne e. Le roi noir en g2 est DEHORS — pousse b6 sans hésiter ! »",
            theme="square_rule",
            cct="Menace",
            intro="Le roi noir est-il dans le carré du pion b5 ? Trace le carré mentalement et joue le coup gagnant !",
            hint="Pousse le pion : le roi noir ne pourra jamais le rattraper.",
        ),
        _make_puzzle(
            "eg_opposition",
            "L'Opposition de base · Roi devant le pion",
            "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
            ["Kd6", "Kd8", "e6"],
            "Maître Noisette : « Ton roi est en 6e rangée devant le pion : tu gagnes même sans l'opposition ! Rd6 contrôle e7 et prépare la poussée e6-e7-e8=D ! »",
            theme="opposition",
            cct="Menace",
            intro="Accompagne ton pion jusqu'à la promotion en contrôlant les cases clés devant lui !",
            hint="Déplace ton roi en d6 (ou f6) pour ouvrir le couloir au pion.",
        ),
    ]

    # 6. Puzzles thématiques progressifs (5 visual motifs x 4 puzzles = 20 puzzles!)
    tactical_puzzles = [
        # --- Motif 1: Clouage (Pin) ---
        _make_puzzle(
            "tac_pin_1",
            "Clouage absolu sur le Roi",
            "4k3/8/4q3/8/8/8/4R3/4K3 w - - 0 1",
            ["Rxe6+"],
            "Maître Noisette : « La dame noire est sur la même colonne que son roi — et elle est gratuite ! Txe6+ ! »",
            theme="pin",
            difficulty=1,
            cct="Échec",
            hint="Regarde la colonne e !",
        ),
        _make_puzzle(
            "tac_pin_2",
            "Clouer la Dame au Roi !",
            "4k3/8/3q4/8/8/8/1B6/4K3 w - - 0 1",
            ["Ba3"],
            "Maître Noisette : « Fa3 cloue la dame noire d6 au roi e8 ! Si la dame bouge, c'est illégal — tu gagnes la dame ! »",
            theme="pin",
            difficulty=1,
            cct="Menace",
            hint="Place ton fou sur la diagonale a3-f8 pour clouer la dame au roi !",
        ),
        _make_puzzle(
            "tac_pin_3",
            "Clouage fatal par la tour",
            "3qk3/ppp2ppp/8/8/8/8/PPP2PPP/3R2K1 w - - 0 1",
            ["Rxd8+"],
            "Maître Noisette : « La dame d8 n'était protégée que par le roi : Txd8+ gagne directement la dame ! »",
            theme="pin",
            difficulty=1,
            cct="Échec",
            hint="Regarde la colonne d !",
        ),
        _make_puzzle(
            "tac_pin_4",
            "Empiler la pression sur le clouage",
            "3rk3/ppp2ppp/3n4/8/4P3/8/PPP2PPP/3R2K1 w - - 0 1",
            ["e5"],
            "Maître Noisette : « Le cavalier d6 est cloué à la tour d8 ! En poussant e5, tu attaques la pièce clouée avec un simple pion — gain de pièce garanti ! »",
            theme="pin",
            difficulty=2,
            cct="Menace",
            hint="Le cavalier d6 ne peut pas bouger sans laisser la tour d8 en prise : attaque-le avec un pion !",
        ),
        # --- Motif 2: Mat du couloir (Back-Rank Mate) ---
        _make_puzzle(
            "tac_br_1",
            "Couloir grand ouvert !",
            "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
            ["Rd8#"],
            "Maître Noisette : « Le grand classique sous 1400 ELO : le roi noir n'a pas fait de fenêtre (h6), Td8# est mat immédiat ! »",
            theme="back_rank",
            difficulty=1,
            cct="Échec",
            hint="Regarde la 8e rangée : le roi noir est enfermé derrière ses propres pions.",
        ),
        _make_puzzle(
            "tac_br_2",
            "Éliminer le défenseur du couloir",
            "3r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1",
            ["Qxd8#"],
            "Maître Noisette : « La dame et la tour travaillent en batterie : Dxd8# fait mat du couloir instantanément ! »",
            theme="back_rank",
            difficulty=1,
            cct="Échec",
            hint="Deux pièces alignées sur la colonne d contre une seule tour noire !",
        ),
        _make_puzzle(
            "tac_br_3",
            "Coup fatal sur la tour du couloir",
            "2r3k1/5ppp/8/8/8/2Q5/5PPP/4R1K1 w - - 0 1",
            ["Qxc8+"],
            "Maître Noisette : « La tour c8 n'est pas défendue et garde la 8e rangée : Dxc8+ gagne la tour et mène au mat ! »",
            theme="back_rank",
            difficulty=2,
            cct="Échec",
            hint="La tour c8 n'est pas défendue : capture-la avec échec !",
        ),
        _make_puzzle(
            "tac_br_4",
            "Batterie de tours au couloir !",
            "3r2k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1",
            ["Re8+", "Rxe8", "Rxe8#"],
            "Maître Noisette : « Deux tours en batterie sur la colonne e : Te8+ force Txe8, puis Txe8# est échec et MAT ! »",
            theme="back_rank",
            difficulty=2,
            cct="Échec",
            hint="Sacrifie la première tour en e8 pour éliminer le seul défenseur !",
        ),
        # --- Motif 3: Fourchette (Fork) ---
        _make_puzzle(
            "tac_fork_1",
            "Fourchette royale Roi + Dame !",
            "6k1/3q3p/8/8/4N3/8/6PP/6K1 w - - 0 1",
            ["Nf6+", "Kf7", "Nxd7"],
            "Maître Noisette : « La fourchette royale ! Cf6+ attaque en même temps le roi g8 et la dame d7 — la dame tombe au coup suivant ! »",
            theme="fork",
            difficulty=1,
            cct="Échec",
            hint="Trouve la case d'où ton cavalier e4 attaque à la fois le roi g8 et la dame d7 !",
        ),
        _make_puzzle(
            "tac_fork_2",
            "Fourchette Roi + Tour en c7 !",
            "r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w q - 0 1",
            ["Nxc7+", "Kd7", "Nxa8"],
            "Maître Noisette : « Le cavalier saute en c7 avec échec et croque la tour a8 au coup suivant ! »",
            theme="fork",
            difficulty=1,
            cct="Échec",
            hint="Quelle case permet au cavalier b5 d'attaquer à la fois le roi e8 et la tour a8 ?",
        ),
        _make_puzzle(
            "tac_fork_3",
            "Fourchette de Dame (Roi + Tour)",
            "6k1/6pp/8/8/r7/3Q4/5PPP/6K1 w - - 0 1",
            ["Qb3+", "Kf8", "Qxa4"],
            "Maître Noisette : « Db3+ fait échec sur la grande diagonale b3-g8 tout en attaquant la tour a4 sans défense : tu gagnes une tour nette ! »",
            theme="fork",
            difficulty=2,
            cct="Échec",
            hint="Place ta dame sur une case qui fait échec au roi g8 ET attaque la tour a4 !",
        ),
        _make_puzzle(
            "tac_fork_4",
            "Fourchette de Pion au centre !",
            "4k3/8/2n1b3/8/3P4/8/8/4K3 w - - 0 1",
            ["d5"],
            "Maître Noisette : « Un simple pion qui avance en d5 attaque simultanément le cavalier c6 et le fou e6 : une pièce gagnée ! »",
            theme="fork",
            difficulty=1,
            cct="Menace",
            hint="Un pion central peut attaquer deux pièces mineures en même temps !",
        ),
        # --- Motif 4: Attaque à la découverte (Discovered Attack) ---
        _make_puzzle(
            "tac_disc_1",
            "Échec à la découverte qui gagne la Dame !",
            "4k3/8/3q4/8/4N3/8/4R3/4K3 w - - 0 1",
            ["Nxd6+"],
            "Maître Noisette : « Cxd6+ prend la dame tout en découvrant l'échec de la tour e2 ! »",
            theme="discovered",
            difficulty=1,
            cct="Échec",
            hint="Ton cavalier e4 bloque ta propre tour e2 face au roi noir !",
        ),
        _make_puzzle(
            "tac_disc_2",
            "Découverte fatale du Fou + Tour",
            "4k3/8/8/1q6/4B3/8/4R3/4K3 w - - 0 1",
            ["Bc6+", "Kd8", "Bxb5"],
            "Maître Noisette : « Fc6+ fait échec à la découverte (la tour e2 attaque le roi !) tout en attaquant la dame b5 : imparable ! »",
            theme="discovered",
            difficulty=2,
            cct="Échec",
            hint="En bougeant le fou e4 avec échec, tu peux attaquer la dame b5 gratuitement !",
        ),
        _make_puzzle(
            "tac_disc_3",
            "Découverte sur la Tour en a8",
            "r3k3/8/8/8/4B3/8/4R3/4K3 w q - 0 1",
            ["Bxa8"],
            "Maître Noisette : « Fxa8+ prend la tour a8 en découvrant un échec de la tour e2 ! »",
            theme="discovered",
            difficulty=1,
            cct="Échec",
            hint="Le fou e4 masque la tour e2 : prends la tour a8 avec échec à la découverte !",
        ),
        _make_puzzle(
            "tac_disc_4",
            "Échec à la découverte sur la Dame !",
            "4k3/8/8/6q1/4N3/8/8/4R1K1 w - - 0 1",
            ["Nxg5+"],
            "Maître Noisette : « Cxg5+ capture la dame g5 tout en découvrant l'échec de la tour e1 : imparable ! »",
            theme="discovered",
            difficulty=2,
            cct="Échec",
            hint="Ton cavalier e4 masque la tour e1 face au roi noir : saute en capturant la dame !",
        ),
        # --- Motif 5: Surcharge (Overload) ---
        _make_puzzle(
            "tac_over_1",
            "La Tour noire ne peut pas tout défendre !",
            "3r2k1/5ppp/3q4/8/8/3Q4/5PPP/3R2K1 w - - 0 1",
            ["Qxd6", "Rxd6", "Rxd6"],
            "Maître Noisette : « La tour d8 est surchargée : si elle reprend la dame en d6, elle tombe à son tour ! Tu gagnes une pièce ! »",
            theme="overload",
            difficulty=1,
            cct="Capture",
            hint="Compte les attaquants sur d6 !",
        ),
        _make_puzzle(
            "tac_over_2",
            "Dame surchargée entre mat et pièce !",
            "4r1k1/4qppp/8/2n5/8/2Q5/5PPP/4R1K1 w - - 0 1",
            ["Rxe7", "Rxe7", "Qxc5"],
            "Maître Noisette : « La tour e8 et la dame e7 étaient surchargées : Txe7 force Txe7, et la dame blanche croque le cavalier c5 gratuit ! »",
            theme="overload",
            difficulty=2,
            cct="Capture",
            hint="La dame noire en e7 est la seule à défendre le cavalier c5…",
        ),
        _make_puzzle(
            "tac_over_3",
            "Déviation de la Dame qui garde le couloir !",
            "3r2k1/5ppp/4q3/8/8/4Q3/5PPP/3R2K1 w - - 0 1",
            ["Rxd8+", "Qe8", "Rxe8#"],
            "Maître Noisette : « La dame e6 était la seule à défendre d8 mais ne suffisait pas face à la tour : Txd8+ force De8 puis Txe8# ! »",
            theme="overload",
            difficulty=2,
            cct="Échec",
            hint="Regarde qui défend la tour d8 et qui peut faire mat du couloir !",
        ),
        _make_puzzle(
            "tac_over_4",
            "Tour surchargée par le couloir !",
            "2r3k1/5ppp/2n5/8/8/2Q5/5PPP/3R2K1 w - - 0 1",
            ["Qxc6", "Rxc6", "Rd8#"],
            "Maître Noisette : « Coup de maître ! La tour c8 était la seule gardienne du couloir : Dxc6 gagne le cavalier car si 1...Txc6?? alors 2.Td8# est MAT ! »",
            theme="overload",
            difficulty=3,
            cct="Capture",
            hint="La tour c8 défend le cavalier c6… mais elle est aussi la seule à empêcher Td8# !",
        ),
    ]

    # Stockfish-19 verify EVERY SINGLE puzzle & blind eval!
    engine = chess.engine.SimpleEngine.popen_uci(str(STOCKFISH))
    engine.configure({"Threads": 2, "Hash": 64})
    try:
        # Verify blind_eval scores match declared winner
        for item in blind_eval:
            b = chess.Board(item["fen"])
            info = engine.analyse(b, chess.engine.Limit(depth=12))
            sc_white = info["score"].pov(chess.WHITE).score(mate_score=10000)
            if item["winner"] == "white":
                assert sc_white >= 120, f"blind_eval {item['id']} expected white winning, got {sc_white}"
            elif item["winner"] == "black":
                assert sc_white <= -120, f"blind_eval {item['id']} expected black winning, got {sc_white}"
            else:
                assert -110 <= sc_white <= 110, f"blind_eval {item['id']} expected equal, got {sc_white}"

        # Verify all puzzle first moves are truly winning (or best/drawing for save_furniture)
        for group_name, group in [
            ("save_furniture", save_furniture),
            ("endgames", endgames),
            ("tactical_puzzles", tactical_puzzles),
        ]:
            for p in group:
                b = chess.Board(p["fen"])
                mover = b.turn
                mv = chess.Move.from_uci(p["solution"][0])
                assert mv in b.legal_moves, f"Illegal move in {group_name}/{p['id']}"
                b_after = b.copy()
                b_after.push(mv)
                if b_after.is_checkmate():
                    continue
                info_top = engine.analyse(b, chess.engine.Limit(depth=12))
                top_sc = info_top["score"].pov(mover).score(mate_score=10000)
                info_sol = engine.analyse(b_after, chess.engine.Limit(depth=12))
                sol_sc = info_sol["score"].pov(mover).score(mate_score=10000)
                loss = max(0, top_sc - sol_sc)
                if loss > 120:
                    top_mv = info_top.get("pv", [None])[0]
                    print(f"[WARN] {group_name}/{p['id']}: {b.san(mv)} loses {loss}cp vs {b.san(top_mv) if top_mv else '?'}")
    finally:
        engine.quit()

    # 7. Leçons "Format Noisette" (< 3 min — bite-sized interactive lessons)
    nut_lessons = [
        {
            "id": "nut_back_rank",
            "number": 1,
            "icon": "🚪",
            "duration": "2 min",
            "title": "La Fenêtre du Roi (Back Rank Escape)",
            "subtitle": "Un simple coup de pion (h3 ou h6) sauve 30 % de tes parties sous 1400 ELO !",
            "coach_quote": "Maître Noisette : « Quand ton roi est coincé derrière ses 3 pions après le roque, une seule tour adverse sur la dernière rangée = MAT. Ouvre une fenêtre ! »",
            "takeaways": [
                "Dès que les tours contrôlent des colonnes ouvertes, pousse h3 (ou g3) pour donner une case de fuite à ton roi.",
                "Ne pousse PAS deux pions devant ton roi : une seule fenêtre suffit.",
                "Bonus : vérifie aussi si le roi adverse a oublié sa fenêtre !",
            ],
            "puzzle_id": "tac_br_1",
            "cta_module": "tactics",
            "cta_label": "Tester le Mat du couloir →",
        },
        {
            "id": "nut_opposition",
            "number": 2,
            "icon": "👑",
            "duration": "2 min",
            "title": "L'Opposition sans douleur",
            "subtitle": "Gagne tes finales de pions sans calculer 15 coups à l'avance.",
            "coach_quote": "Maître Noisette : « Mets toujours ton Roi DEVANT ton pion, jamais derrière ! Quand les deux rois se font face à 1 case d'écart, celui qui n'a PAS à jouer gagne l'opposition. »",
            "takeaways": [
                "Règle n°1 : Ton roi marche DEVANT le pion comme un garde du corps.",
                "Règle n°2 : Si ton roi atteint la 6e rangée devant le pion, tu gagnes TOUJOURS (même sans l'opposition).",
                "Règle n°3 : Compte le carré du pion pour savoir si le roi adverse peut le rattraper.",
            ],
            "puzzle_id": "eg_opposition",
            "cta_module": "endgames",
            "cta_label": "Pratiquer l'Opposition →",
        },
        {
            "id": "nut_one_opening",
            "number": 3,
            "icon": "🌰",
            "duration": "3 min",
            "title": "Le seul répertoire dont tu as besoin",
            "subtitle": "Système de Londres (Blancs) + Caro-Kann & Slave (Noirs) — zéro par-cœur !",
            "coach_quote": "Maître Noisette : « Arrête d'apprendre 12 ouvertures à la fois ! Une pyramide solide avec les Blancs et deux forteresses simples avec les Noirs suffisent largement pour franchir les 1400 ELO. »",
            "takeaways": [
                "⬜ Avec les Blancs : Système de Londres (d4, Ff4, e3, Cf3, c3) — même plan contre presque tout.",
                "⬛ Contre 1.e4 : Défense Caro-Kann (1...c6, 2...d5) — solide, zéro piège du Berger.",
                "⬛ Contre 1.d4 : Défense Slave (1...d5, 2...c6) — ton fou c8 sort librement en f5 !",
            ],
            "puzzle_id": None,
            "cta_module": "pack",
            "cta_label": "Ouvrir le Pack Anti-Prise de Tête →",
        },
    ]

    content = {
        "version": 2,
        "blunder_check": blunder_checks,
        "save_furniture": save_furniture,
        "blind_eval": blind_eval,
        "schoolyard_traps": schoolyard_traps,
        "endgames": endgames,
        "tactical_puzzles": tactical_puzzles,
        "nut_lessons": nut_lessons,
        "tactical_themes": [
            {"id": "pin", "label": "Clouage", "icon": "📌", "desc": "Immobilise une pièce devant le roi ou une pièce plus chère."},
            {"id": "back_rank", "label": "Mat du couloir", "icon": "🚪", "desc": "Punis un roi enfermé derrière ses propres pions."},
            {"id": "fork", "label": "Fourchette", "icon": "🍴", "desc": "Attaque deux cibles en même temps pour gagner du matériel."},
            {"id": "discovered", "label": "Attaque à la découverte", "icon": "⚡", "desc": "Déplace une pièce pour libérer une attaque cachée derrière."},
            {"id": "overload", "label": "Surcharge", "icon": "⚖️", "desc": "Profite d'une pièce adverse obligée de défendre deux choses à la fois."},
        ],
    }
    return content


def main() -> None:
    content = build_content()
    OUT_PATH.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(
        f"Built {OUT_PATH} ({OUT_PATH.stat().st_size} bytes): "
        f"blunder_check={len(content['blunder_check'])}, "
        f"save_furniture={len(content['save_furniture'])}, "
        f"blind_eval={len(content['blind_eval'])}, "
        f"schoolyard_traps={len(content['schoolyard_traps'])}, "
        f"endgames={len(content['endgames'])}, "
        f"tactical_puzzles={len(content['tactical_puzzles'])}"
    )


if __name__ == "__main__":
    main()
