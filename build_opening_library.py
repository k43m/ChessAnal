"""Build and validate mobile/opening_library.json with Chapters -> Studies hierarchy."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import chess

OUT_PATH = Path(__file__).parent / "mobile" / "opening_library.json"


def _fen_key(board: chess.Board) -> str:
    return " ".join(board.fen().split()[:3])


def _s(
    study_id: str,
    title: str,
    summary: str,
    san_moves: list[str],
    notes: dict[int, str],
    weights: dict[str, int],
) -> dict[str, Any]:
    """Helper to define a study using readable SAN moves and per-ply French notes (0-based ply)."""
    return {
        "id": study_id,
        "title": title,
        "summary": summary,
        "san_moves": san_moves,
        "notes": notes,
        "weights": weights,
    }


COURSES: list[dict[str, Any]] = [
    {
        "id": "caro",
        "name": "Défense Caro-Kann · Noirs",
        "color": "b",
        "badge": "Caro-Kann",
        "description": "Réponds solidement à 1.e4 avec 1...c6 et 2...d5 : variante d'avance, d'échange, classique et pièges club.",
        "chapters": [
            {
                "id": "caro_ch_advance",
                "title": "Variante d'avance (3.e5) · Coup 4",
                "subtitle": "Après 1.e4 c6 2.d4 d5 3.e5 Ff5, maîtrise les 4 suites blanches les plus fréquentes.",
                "studies": [
                    _s(
                        "caro_adv_c3",
                        "4. c3 · La Bonne Française",
                        "Les Blancs bétonnent d4 : développe e6, sape le centre avec c5 et mets la pression sur d4.",
                        ["e4", "c6", "d4", "d5", "e5", "Bf5", "c3", "e6", "Nf3", "c5", "Be2", "Nc6", "O-O", "cxd4", "cxd4", "Nge7"],
                        {
                            1: "Prépare d5 tout en gardant un pion pour reprendre au centre.",
                            3: "Conteste immédiatement le centre blanc avec d5.",
                            5: "Sors le fou de cases claires en f5 avant de fermer avec e6 !",
                            7: "Consolide d5 et ouvre la diagonale du fou f8.",
                            9: "Frappe la base de la chaîne de pions blanche avec c5.",
                            11: "Augmente la pression sur d4 avec Cc6.",
                            13: "Ouvre la colonne c et clarifie la tension centrale.",
                            15: "Développe le cavalier roi en e7 vers f5 ou g6.",
                        },
                        {"low": 10, "mid": 14, "high": 14},
                    ),
                    _s(
                        "caro_adv_c4",
                        "4. c4 · Agression centrale",
                        "Les Blancs attaquent d5 immédiatement : reste solide avec e6, Ce7, Cd7 puis dxc4 et Cb6.",
                        ["e4", "c6", "d4", "d5", "e5", "Bf5", "c4", "e6", "Nc3", "Ne7", "Nf3", "Nd7", "Be2", "dxc4", "Bxc4", "Nb6"],
                        {
                            7: "Défends solidement le point d5 avec e6.",
                            9: "Développe le cavalier en e7 pour soutenir d5 ou passer en c8/g6.",
                            11: "Développe le cavalier dame sans bloquer le pion c.",
                            13: "Capture en c4 maintenant que le fou f1 a déjà bougé (gain de tempo !).",
                            15: "Installe le cavalier sur l'excellente case d5 via b6 en chassant le fou.",
                        },
                        {"low": 5, "mid": 7, "high": 10},
                    ),
                    _s(
                        "caro_adv_nf3",
                        "4. Cf3 · Développement naturel",
                        "Contre le naturel 4.Cf3, joue e6, c5 et mets une forte pression sur d4 avec Cc6 et Ce7.",
                        ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5", "Be3", "cxd4", "Nxd4", "Ne7", "O-O", "Nbc6"],
                        {
                            7: "Consolide d5 et prépare le contre-jeu avec c5.",
                            9: "Attaque le centre blanc avec la poussée thématique c5.",
                            11: "Échange en d4 pour affaiblir le pion e5 avancé.",
                            13: "Développe le cavalier en e7 en attaquant indirectement le centre.",
                            15: "Complète le développement avec pression sur d4 et e5.",
                        },
                        {"low": 10, "mid": 12, "high": 12},
                    ),
                    _s(
                        "caro_adv_h4",
                        "4. h4 · Variante Tal",
                        "Les Blancs menacent g4 pour piéger ton fou : pare avec h5, échange les fous de cases blanches et attaque b2/d4.",
                        ["e4", "c6", "d4", "d5", "e5", "Bf5", "h4", "h5", "Bd3", "Bxd3", "Qxd3", "e6", "Bg5", "Qb6", "Nd2", "c5"],
                        {
                            7: "Bloque immédiatement g4 et garde la case f5 pour ton fou !",
                            9: "Échange le bon fou blanc contre ton fou de cases claires.",
                            11: "Ferme solidement la position et libère le fou f8.",
                            13: "Active la dame avec double pression sur b2 et d4 !",
                            15: "Frappe le centre blanc avec le coup thématique c5.",
                        },
                        {"low": 4, "mid": 7, "high": 12},
                    ),
                    _s(
                        "caro_adv_nc3",
                        "4. Cc3 · Variante Shirov / Chessly",
                        "Contre 4.Cc3 e6 5.g4, replie le fou en g6 et contre-attaque aussitôt au centre avec c5 !",
                        ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nc3", "e6", "g4", "Bg6", "Nge2", "c5", "h4", "h6", "Nf4", "Bh7"],
                        {
                            7: "Consolide d5 et prépare c5.",
                            9: "Replie le fou sur la diagonale active h7-b1.",
                            11: "Frappe immédiatement la base du centre blanc avec c5 !",
                            13: "Crée la case de repli h7 avant que les Blancs ne poussent h5.",
                            15: "Replie le fou à l'abri en h7 en gardant la pression sur c2/d4.",
                        },
                        {"low": 6, "mid": 9, "high": 12},
                    ),
                ],
            },
            {
                "id": "caro_ch_exchange",
                "title": "Variante d'échange (3.exd5)",
                "subtitle": "Après 3.exd5 cxd5, développe activement tes pièces mineures avant de jouer e6.",
                "studies": [
                    _s(
                        "caro_exch_bd3",
                        "4. Fd3 · Développement classique",
                        "Sors Cc6, Cf6 et le fou en g4 pour contester activement le centre et la structure.",
                        ["e4", "c6", "d4", "d5", "exd5", "cxd5", "Bd3", "Nc6", "c3", "Nf6", "Bf4", "Bg4", "Qb3", "Qd7", "Nd2", "e6"],
                        {
                            5: "Reprends avec le pion c pour ouvrir la colonne c.",
                            7: "Développe le cavalier en mettant directement la pression sur d4.",
                            9: "Développe le cavalier roi naturellement en f6.",
                            11: "Sors le fou de cases claires activement en g4 avant e6.",
                            13: "Défends b7 tout en développant la dame.",
                            15: "Libère le fou f8 et prépare le petit roque.",
                        },
                        {"low": 18, "mid": 16, "high": 10},
                    ),
                    _s(
                        "caro_exch_panov",
                        "4. c4 · Attaque Panov",
                        "Les Blancs créent un pion isolé pour attaquer : reste solide avec Cf6, e6, Fe7 et le petit roque.",
                        ["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6", "Nf3", "Be7", "cxd5", "Nxd5", "Bd3", "O-O"],
                        {
                            7: "Défends d5 et développe le cavalier roi en f6.",
                            9: "Soutiens solidement le centre d5 avec e6.",
                            11: "Prépare le roque rapidement avec Fe7.",
                            13: "Reprends avec le cavalier pour bloquer le futur pion isolé d4 !",
                            15: "Mets ton roi en sécurité avant de lancer le jeu contre d4.",
                        },
                        {"low": 6, "mid": 10, "high": 12},
                    ),
                    _s(
                        "caro_exch_nf3",
                        "4. Cf3 · Échange calme",
                        "Face au développement calme 4.Cf3, installe Cc6, Ff5, e6 et Fd6 avec un jeu très harmonieux.",
                        ["e4", "c6", "d4", "d5", "exd5", "cxd5", "Nf3", "Nc6", "Be2", "Bf5", "O-O", "e6", "c3", "Bd6", "Nbd2", "Nf6"],
                        {
                            7: "Développe le cavalier dame vers le centre.",
                            9: "Installe le fou sur sa diagonale active h7-b1 avant e6.",
                            11: "Consolide d5 et libère le fou f8.",
                            13: "Place le fou sur son excellente diagonale d6.",
                            15: "Développe le cavalier roi et prépare le petit roque.",
                        },
                        {"low": 10, "mid": 8, "high": 6},
                    ),
                ],
            },
            {
                "id": "caro_ch_classical",
                "title": "Classique & 2 Cavaliers",
                "subtitle": "Les grandes lignes principales 3.Cc3, 3.Cd2 et l'attaque des 2 Cavaliers (2.Cf3).",
                "studies": [
                    _s(
                        "caro_classical",
                        "3. Cc3 · Variante classique",
                        "Échange en e4, développe le fou en f5-g6-h7 et garde une structure sans faiblesse.",
                        ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3", "Nd7", "h5", "Bh7"],
                        {
                            5: "Échange au centre pour développer le fou en f5 sans encombre.",
                            7: "Développe le fou de cases claires avec gain de temps sur le cavalier.",
                            9: "Maintiens le fou sur la diagonale active b1-h7.",
                            11: "Crée la case de repli h7 contre h5 !",
                            13: "Développe le cavalier dame pour contrôler e5 et f6.",
                            15: "Replie le fou en sécurité en h7.",
                        },
                        {"low": 8, "mid": 12, "high": 20},
                    ),
                    _s(
                        "caro_nd2",
                        "3. Cd2 · Système moderne",
                        "Même plan fiable que contre 3.Cc3 : dxe4, Ff5, Fg6 et Cd7 avant h6-Fh7.",
                        ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "Nf3", "Nd7", "h4", "h6", "h5", "Bh7"],
                        {
                            5: "Échange en e4 pour libérer la diagonale du fou c8.",
                            7: "Gagne un tempo sur le cavalier e4 avec Ff5.",
                            9: "Recule le fou en g6 sur la grande diagonale.",
                            11: "Développe le cavalier dame en d7 (empêche Ce5 gênant).",
                            13: "Ouvre la case de repli h7 face à h4-h5.",
                            15: "Replie le fou à l'abri en h7.",
                        },
                        {"low": 4, "mid": 8, "high": 14},
                    ),
                    _s(
                        "caro_two_knights",
                        "2. Cf3 · Attaque des 2 Cavaliers",
                        "Contre 2.Cf3 d5 3.Cc3, cloue en g4 puis échange en f3 pour obtenir une excellente structure.",
                        ["e4", "c6", "Nf3", "d5", "Nc3", "Bg4", "h3", "Bxf3", "Qxf3", "e6", "d4", "Nf6", "Bd3", "Be7", "O-O", "dxe4"],
                        {
                            3: "Prends le centre immédiatement avec d5.",
                            5: "Cloue le cavalier f3 avant de fermer avec e6.",
                            7: "Échange le fou pour affaiblir le contrôle central blanc.",
                            9: "Consolide d5 et libère le fou f8.",
                            11: "Développe le cavalier en f6.",
                            13: "Prépare le petit roque avec Fe7.",
                            15: "Échange en e4 avant que les Blancs ne poussent e5 !",
                        },
                        {"low": 12, "mid": 10, "high": 10},
                    ),
                ],
            },
            {
                "id": "caro_ch_sidelines",
                "title": "Pièges & lignes < 1400 ELO",
                "subtitle": "Punis les attaques amateurs fréquentes : Hillbilly (2.Fc4), Fantasy (3.f3) et sortie de dame (3.Df3).",
                "studies": [
                    _s(
                        "caro_hillbilly",
                        "2. Fc4 · Attaque Hillbilly",
                        "Gagne un temps immédiat sur le fou c4 avec 2...d5 puis développe tes pièces avec aisance.",
                        ["e4", "c6", "Bc4", "d5", "exd5", "cxd5", "Bb3", "Nf6", "d4", "Nc6", "Nf3", "Bg4", "c3", "e6", "O-O", "Bd6"],
                        {
                            3: "Gagne un temps immédiatement sur le fou c4 avec d5 !",
                            5: "Reprends en gardant un centre fort et en chassant le fou.",
                            7: "Développe le cavalier roi en contrôlant le centre.",
                            9: "Développe le cavalier dame avec pression sur d4.",
                            11: "Sors le fou de cases claires en g4 avant de jouer e6.",
                            13: "Solide : ouvre la diagonale du fou f8.",
                            15: "Développe le fou sur une case active et prépare le roque.",
                        },
                        {"low": 20, "mid": 14, "high": 4},
                    ),
                    _s(
                        "caro_fantasy",
                        "3. f3 · Variante Fantasy (Chessly)",
                        "Punis l'affaiblissement de f3 avec la contre-attaque active 3...dxe4 4.fxe4 e5 !",
                        ["e4", "c6", "d4", "d5", "f3", "dxe4", "fxe4", "e5", "Nf3", "Bg4", "Bc4", "Nd7", "O-O", "Ngf6"],
                        {
                            5: "Prends en e4 pour ouvrir le centre sur le roi blanc non roqué.",
                            7: "Coup clé Chessly : 4...e5 ! Conteste aussitôt le centre et exploite la diagonale h4-e1.",
                            9: "Cloue le cavalier f3 pour maintenir la pression sur d4 et e4.",
                            11: "Développe le cavalier en protégeant e5 et f6.",
                            13: "Développe le cavalier roi en attaquant e4 et en préparant Fe7-O-O.",
                        },
                        {"low": 8, "mid": 8, "high": 6},
                    ),
                    _s(
                        "caro_d3_passive",
                        "2. d3 · Système passif < 1400",
                        "Contre le passif 2.d3, prends tout le centre avec 2...d5 puis 3...e5 et développe sereinement.",
                        ["e4", "c6", "d3", "d5", "Nd2", "e5", "Ngf3", "Bd6", "g3", "Nf6", "Bg2", "O-O", "O-O", "Re8"],
                        {
                            3: "Occupe immédiatement le centre avec d5.",
                            5: "Prends l'espace central avec e5 puisque les Blancs jouent passivement.",
                            7: "Défends e5 en développant activement le fou en d6.",
                            9: "Développe le cavalier roi en f6.",
                            11: "Mets ton roi à l'abri avec le petit roque.",
                            13: "Centralise la tour pour soutenir e5.",
                        },
                        {"low": 10, "mid": 6, "high": 2},
                    ),
                    _s(
                        "caro_nc3_qf3",
                        "2. Cc3 3. Df3 · Sortie de dame",
                        "Contre la sortie précoce de dame, échange en e4, développe tranquillement et profite de l'avance de temps.",
                        ["e4", "c6", "Nc3", "d5", "Qf3", "dxe4", "Nxe4", "Nd7", "Bc4", "Ngf6", "d4", "e6", "Ne2", "Nxe4", "Qxe4", "Nf6"],
                        {
                            3: "Prends le centre immédiatement avec d5.",
                            5: "Échange en e4 pour clarifier le centre.",
                            7: "Développe le cavalier et prépare Cgf6 sans craindre Cxf6+.",
                            9: "Développe le cavalier roi en protégeant f7 !",
                            11: "Ferme la diagonale du fou c4 et libère le fou f8.",
                            13: "Échange le cavalier centralisé blanc.",
                            15: "Développe le second cavalier avec gain de temps sur la dame !",
                        },
                        {"low": 12, "mid": 6, "high": 2},
                    ),
                ],
            },
        ],
    },
    {
        "id": "london",
        "name": "Système de Londres · Blancs",
        "color": "w",
        "badge": "Londres",
        "description": "Développement solide et méthodique avec d4, Ff4, e3, Cf3, c3 et Fd3 contre toutes les réponses noires.",
        "chapters": [
            {
                "id": "london_ch_d5",
                "title": "Contre 1...d5 (Lignes principales)",
                "subtitle": "Construis ta pyramide solide face aux réponses classiques 2...Cf6, 2...Ff5 et 2...Cc6.",
                "studies": [
                    _s(
                        "london_classic",
                        "2...Cf6 · Ligne classique",
                        "La structure modèle du Système de Londres : pyramide c3-d4-e3, Cd2, Fd3 et petit roque.",
                        ["d4", "d5", "Bf4", "Nf6", "e3", "e6", "Nf3", "c5", "c3", "Nc6", "Nbd2", "Be7", "Bd3", "O-O", "O-O"],
                        {
                            0: "Lance le Système de Londres en prenant le centre avec d4.",
                            2: "Développe le fou de cases noires en f4 avant de jouer e3.",
                            4: "Consolide le centre et ouvre la diagonale du fou f1.",
                            6: "Développe le cavalier roi en contrôlant e5 et d4.",
                            8: "Forme la pyramide de pions solide c3-d4-e3.",
                            10: "Développe le cavalier dame sans bloquer le pion c.",
                            12: "Place le fou sur sa diagonale active b1-h7.",
                            14: "Mets le roi à l'abri avec le petit roque.",
                        },
                        {"low": 22, "mid": 26, "high": 30},
                    ),
                    _s(
                        "london_symmetric",
                        "2...Ff5 · Londres symétrique",
                        "Conteste le fou f5 adverse avec Fd3, reprends de la dame et replie ton fou en g3.",
                        ["d4", "d5", "Bf4", "Bf5", "e3", "e6", "Nf3", "Nf6", "Bd3", "Bxd3", "Qxd3", "Bd6", "Bg3", "O-O", "Nbd2"],
                        {
                            4: "Consolide d4 et prépare Fd3 pour contester le fou f5.",
                            6: "Développe le cavalier vers le centre.",
                            8: "Conteste le fou actif en f5 avec Fd3.",
                            10: "Reprends naturellement avec la dame en gardant une structure saine.",
                            12: "Recule le fou en g3 pour éviter un échange défavorable.",
                            14: "Poursuis le développement harmonieux avec Cd2.",
                        },
                        {"low": 20, "mid": 18, "high": 10},
                    ),
                    _s(
                        "london_nc6",
                        "2...Cc6 · Cavalier c6 précoce",
                        "Les Noirs bloquent leur propre pion c : développe tranquillement et conteste f5 avec Fd3.",
                        ["d4", "d5", "Bf4", "Nc6", "e3", "Nf6", "Nf3", "Bf5", "Bd3", "Bxd3", "Qxd3", "e6", "c3", "Bd6", "Bg3"],
                        {
                            4: "Garde la structure solide du Londres avec e3.",
                            6: "Développe le cavalier en f3.",
                            8: "Propose l'échange du fou f5 adverse.",
                            10: "Reprends avec la dame.",
                            12: "Complète la pyramide de pions avec c3.",
                            14: "Recule en g3 pour conserver la pression.",
                        },
                        {"low": 16, "mid": 12, "high": 5},
                    ),
                ],
            },
            {
                "id": "london_ch_c5",
                "title": "Contre-attaque ...c5 & ...Db6",
                "subtitle": "Neutralise l'agression noire sur d4 et le piège classique de la dame en b6.",
                "studies": [
                    _s(
                        "london_c5",
                        "2...c5 · Pression centrale",
                        "Soutiens d4 avec e3 et c3, puis développe Cd2, Cgf3, Fg3 et Fd3 sans faiblir.",
                        ["d4", "d5", "Bf4", "c5", "e3", "Nc6", "c3", "Nf6", "Nd2", "e6", "Ngf3", "Bd6", "Bg3", "O-O", "Bd3"],
                        {
                            4: "Maintiens le centre avec e3 plutôt que d'ouvrir prématurément.",
                            6: "Soutiens d4 contre la pression c5 avec c3.",
                            8: "Développe le cavalier en d2.",
                            10: "Développe le cavalier roi en f3.",
                            12: "Recule le fou en g3 pour garder une bonne structure.",
                            14: "Développe le fou en d3 avant de roquer.",
                        },
                        {"low": 10, "mid": 14, "high": 20},
                    ),
                    _s(
                        "london_qb6",
                        "3...Db6 · Pion b2 empoisonné",
                        "Ignore le pion b2 empoisonné : Cc3 puis Cb5 créent une attaque directe sur c7 !",
                        ["d4", "d5", "Bf4", "c5", "e3", "Qb6", "Nc3", "Nf6", "Nb5", "Na6", "Nf3", "Bd7", "a4", "e6", "Be2"],
                        {
                            6: "Ignore le pion b2 empoisonné : Cc3 attaque d5 et prépare Cb5 !",
                            8: "Cb5 menace Cc7+ avec fourchette sur le roi et la tour.",
                            10: "Développe le cavalier roi en gardant l'initiative.",
                            12: "Soutiens solidement le cavalier b5 avec a4.",
                            14: "Prépare le roque avec Fe2.",
                        },
                        {"low": 8, "mid": 5, "high": 3},
                    ),
                    _s(
                        "london_cxd4",
                        "3...c5 5...cxd4 · Échange en d4",
                        "Quand les Noirs prennent en d4, reprends avec exd4 pour ouvrir la colonne e et viser b7 avec Db3.",
                        ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "cxd4", "exd4", "Bf5", "Ngf3", "e6", "Qb3"],
                        {
                            6: "Renforce immédiatement d4 face à 3...c5.",
                            8: "Développe le cavalier dame en d2.",
                            10: "Reprends du pion e pour ouvrir la colonne e et activer tes pièces.",
                            12: "Développe le cavalier roi en f3.",
                            14: "Profite de l'absence du fou c8 pour attaquer b7 avec Db3 !",
                        },
                        {"low": 6, "mid": 10, "high": 14},
                    ),
                ],
            },
            {
                "id": "london_ch_indian",
                "title": "Défenses indiennes & solides",
                "subtitle": "Adapte le Londres contre 1...Cf6 (fianchetto g6 ou solide e6) et 1...e6.",
                "studies": [
                    _s(
                        "london_indian",
                        "1...Cf6 2...g6 · Est-Indienne",
                        "Prévois la case de repli h2 avec h3 contre ...Ch5, puis développe Fe2, O-O et c3.",
                        ["d4", "Nf6", "Bf4", "g6", "e3", "Bg7", "Nf3", "O-O", "h3", "d6", "Be2", "Nbd7", "O-O", "c5", "c3"],
                        {
                            2: "Reste fidèle au Système de Londres avec Ff4.",
                            4: "Soutiens d4 avec e3.",
                            6: "Développe le cavalier en f3.",
                            8: "Crée une case de repli en h2 pour ton fou face à Ch5.",
                            10: "Développe le fou en e2 face au fianchetto noir.",
                            12: "Mets ton roi en sécurité avec le petit roque.",
                            14: "Renforce d4 avec c3.",
                        },
                        {"low": 8, "mid": 10, "high": 14},
                    ),
                    _s(
                        "london_nf6_e6",
                        "1...Cf6 2...e6 · Solide sans d5",
                        "Contre 2...e6 et 3...c5, reste compact avec c3, Cd2 et transpose dans une excellente structure.",
                        ["d4", "Nf6", "Bf4", "e6", "e3", "c5", "c3", "Nc6", "Nd2", "d5", "Ngf3", "Bd6", "Bg3", "O-O", "Bd3"],
                        {
                            4: "Consolide le centre avec e3.",
                            6: "Protège d4 contre la poussée c5.",
                            8: "Développe le cavalier dame en d2.",
                            10: "Développe le cavalier roi en f3.",
                            12: "Recule le fou en g3 pour préserver la structure.",
                            14: "Active le fou en d3 avant de roquer.",
                        },
                        {"low": 6, "mid": 8, "high": 10},
                    ),
                    _s(
                        "london_e6",
                        "1...e6 · Ordre de coups solide",
                        "Un ordre de coups fréquent qui transpose dans le Londres classique après 2...Cf6 et 3...d5.",
                        ["d4", "e6", "Bf4", "Nf6", "e3", "d5", "Nf3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "Bg3", "O-O", "Bd3"],
                        {
                            2: "Développe le fou en f4 contre 1...e6.",
                            4: "Consolide le centre avec e3.",
                            6: "Développe le cavalier roi en f3.",
                            8: "Construis la pyramide c3-d4-e3.",
                            10: "Développe le cavalier dame en d2.",
                            12: "Replie le fou en g3 pour éviter l'échange défavorable.",
                            14: "Place le fou sur sa case active d3.",
                        },
                        {"low": 8, "mid": 6, "high": 6},
                    ),
                    _s(
                        "london_benoni_c5",
                        "1...c5 · Contre-attaque Benoni",
                        "Reste fidèle à la structure Londres face à 1...c5 : e3, Cf3, c3, Cd2, Fd3 et roque solide.",
                        ["d4", "c5", "e3", "Nf6", "Nf3", "e6", "c3", "d5", "Nbd2", "Nc6", "Bd3", "Bd6", "O-O", "O-O", "Re1"],
                        {
                            2: "Maintiens le centre solide avec e3 plutôt que de te lancer dans une Benoni complexe.",
                            4: "Développe le cavalier roi vers le centre.",
                            6: "Renforce d4 avec c3.",
                            8: "Développe le cavalier dame en d2.",
                            10: "Place le fou sur la diagonale active b1-h7.",
                            12: "Mets ton roi en sécurité avec le petit roque.",
                            14: "Centralise la tour pour préparer e4 !",
                        },
                        {"low": 6, "mid": 6, "high": 6},
                    ),
                ],
            },
        ],
    },
    {
        "id": "italian",
        "name": "Partie italienne · Blancs",
        "color": "w",
        "badge": "Italienne",
        "description": "Développement rapide et attaque centrale avec 1.e4, Cf3 et Fc4 face aux réponses classiques et pièges.",
        "chapters": [
            {
                "id": "italian_ch_giuoco",
                "title": "Contre 3...Fc5 (Giuoco Piano)",
                "subtitle": "Prends le centre avec 4.c3 et 5.d4 face aux deux répliques noires 4...Cf6 et 4...d6.",
                "studies": [
                    _s(
                        "italian_giuoco",
                        "4...Cf6 · Centre classique",
                        "Prépare d4 avec c3, ouvre le centre et pare Fb4+ tranquillement avec Fd2 et Cbd2.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d4", "exd4", "cxd4", "Bb4+", "Bd2", "Bxd2+", "Nbxd2"],
                        {
                            0: "Ouvre le centre et libère dame et fou avec 1.e4.",
                            2: "Développe le cavalier en attaquant immédiatement le pion e5.",
                            4: "Place le fou sur sa diagonale d'attaque visant f7.",
                            6: "Prépare la poussée centrale d4 avec c3.",
                            8: "Prends le centre avec d4 !",
                            10: "Reprends pour obtenir un duo de pions centraux fort.",
                            12: "Pare l'échec en développant le fou.",
                            14: "Reprends avec le cavalier pour garder le pion e4 protégé.",
                        },
                        {"low": 18, "mid": 24, "high": 32},
                    ),
                    _s(
                        "italian_pianissimo",
                        "4...d6 · Giuoco Pianissimo",
                        "Contre le passif 4...d6, occupe tout le centre avec d4, roque vite et développe Cc3.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "d6", "d4", "exd4", "cxd4", "Bb6", "O-O", "Nf6", "Nc3"],
                        {
                            8: "Frappe le centre avec d4 pendant que les Noirs sont passifs !",
                            10: "Reprends du pion c pour construire un centre idéal d4-e4.",
                            12: "Mets ton roi à l'abri avec le petit roque.",
                            14: "Développe le cavalier dame en protégeant e4.",
                        },
                        {"low": 12, "mid": 12, "high": 10},
                    ),
                ],
            },
            {
                "id": "italian_ch_nf6",
                "title": "Contre 3...Cf6 & lignes calmes",
                "subtitle": "Maîtrise la Défense des 2 Cavaliers (3...Cf6), la Semi-Italienne (3...d6) et 3...h6.",
                "studies": [
                    _s(
                        "italian_two_knights",
                        "3...Cf6 · Défense des 2 Cavaliers",
                        "Ligne italienne moderne : défends e4 avec d3, prépare c3, roque et recule le fou en b3.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "c3", "d6", "O-O", "a6", "Bb3", "O-O", "Nbd2"],
                        {
                            6: "Défends solidement e4 avec d3 (ligne italienne moderne).",
                            8: "Prépare d4 et une case de repli b3 pour le fou.",
                            10: "Mets ton roi en sécurité avec le petit roque.",
                            12: "Recule le fou en b3 pour éviter Ca5.",
                            14: "Poursuis le développement avec Cd2.",
                        },
                        {"low": 16, "mid": 20, "high": 28},
                    ),
                    _s(
                        "italian_d6",
                        "3...d6 · Semi-Italienne",
                        "Le fou f8 noir est enfermé : ouvre tout de suite le centre avec 4.d4 !",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "d6", "d4", "exd4", "Nxd4", "Nf6", "Nc3", "Be7", "O-O", "O-O"],
                        {
                            6: "Ouvre le centre pendant que le fou f8 noir est bloqué.",
                            8: "Reprends avec le cavalier au centre.",
                            10: "Développe le cavalier en défendant e4.",
                            12: "Roque rapidement pour activer la tour.",
                        },
                        {"low": 14, "mid": 12, "high": 8},
                    ),
                    _s(
                        "italian_h6",
                        "3...h6 · Anti-Fried Liver",
                        "Punis la perte de temps 3...h6 en ouvrant le centre avec 4.d4 et en prenant l'initiative.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "h6", "d4", "exd4", "Nxd4", "Nf6", "Nc3", "Bb4", "Nxc6", "bxc6", "O-O"],
                        {
                            6: "Profite de la perte de temps 3...h6 en ouvrant immédiatement le centre avec d4 !",
                            8: "Reprends activement au centre avec le cavalier.",
                            10: "Développe le cavalier en protégeant e4.",
                            12: "Échange en c6 pour endommager la structure adverse.",
                            14: "Mets ton roi à l'abri avec l'avance de développement.",
                        },
                        {"low": 18, "mid": 14, "high": 5},
                    ),
                    _s(
                        "italian_hungarian",
                        "3...Fe7 · Défense hongroise",
                        "Contre le passif 3...Fe7, prends tout le centre avec 4.d4 et développe tes pièces avec espace.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Be7", "d4", "exd4", "Nxd4", "Nf6", "Nc3", "O-O", "O-O"],
                        {
                            6: "Frappe tout de suite le centre avec d4 contre le passif Fe7 !",
                            8: "Reprends activement avec le cavalier au centre.",
                            10: "Développe le cavalier dame en protégeant e4.",
                            12: "Roque rapidement avec une nette avance de développement.",
                        },
                        {"low": 10, "mid": 8, "high": 4},
                    ),
                ],
            },
            {
                "id": "italian_ch_traps",
                "title": "Défenses au 2e coup & pièges < 1400",
                "subtitle": "Refute Philidor, Petrov, le piège de Blackburne (3...Cd4) et la Défense Damiano (2...f6).",
                "studies": [
                    _s(
                        "italian_philidor",
                        "2...d6 · Défense Philidor",
                        "Frappe le centre dès le 3e coup avec d4 et obtiens un net avantage d'espace.",
                        ["e4", "e5", "Nf3", "d6", "d4", "exd4", "Nxd4", "Nf6", "Nc3", "Be7", "Bc4", "O-O", "O-O"],
                        {
                            4: "Frappe le centre immédiatement contre la passive Philidor avec d4 !",
                            6: "Reprends activement au centre avec le cavalier.",
                            8: "Développe le cavalier en protégeant e4.",
                            10: "Développe le fou sur sa case active c4.",
                            12: "Mets le roi en sécurité avec un net avantage d'espace.",
                        },
                        {"low": 12, "mid": 10, "high": 8},
                    ),
                    _s(
                        "italian_petrov",
                        "2...Cf6 · Défense Petrov",
                        "Prends e5, replie le cavalier en f3 puis prends l'espace central avec d4 et Fd3.",
                        ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5", "Bd3", "Be7", "O-O"],
                        {
                            4: "Capture le pion e5 avec Cxe5.",
                            6: "Replie le cavalier en f3 avant de contester le centre.",
                            8: "Prends le centre avec d4.",
                            10: "Développe le fou en attaquant le cavalier e4.",
                            12: "Roque pour amener la tour sur la colonne e ouverte.",
                        },
                        {"low": 6, "mid": 8, "high": 10},
                    ),
                    _s(
                        "italian_blackburne",
                        "3...Cd4 · Piège de Blackburne",
                        "Ne tombe pas dans le piège Cxe5 (Dg5!) : prends en d4, roque et domine le centre.",
                        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4", "Nxd4", "exd4", "O-O", "d6", "c3", "Nf6", "cxd4", "Be7", "Nc3"],
                        {
                            6: "Ne tombe pas dans le piège Cxe5 (Dg5!) : prends simplement en d4 !",
                            8: "Mets ton roi à l'abri immédiatement avec une grosse avance de développement.",
                            10: "Attaque le pion d4 avancé avec c3.",
                            12: "Reprends pour obtenir un centre puissant de deux pions.",
                            14: "Développe le cavalier dame avec contrôle total du centre.",
                        },
                        {"low": 6, "mid": 4, "high": 1},
                    ),
                    _s(
                        "italian_damiano",
                        "2...f6 · Défense Damiano",
                        "Punis 2...f6 par le sacrifice tactique 3.Cxe5 ! et une énorme avance de développement.",
                        ["e4", "e5", "Nf3", "f6", "Nxe5", "Qe7", "Nf3", "Qxe4+", "Be2", "d5", "O-O", "Nc6", "Nc3"],
                        {
                            4: "Punis 2...f6 immédiatement avec le sacrifice Cxe5 ! (Sur fxe5, Dh5+ est dévastateur).",
                            6: "Recule le cavalier : si les Noirs reprennent e4, tu gagnes plusieurs temps.",
                            8: "Pare l'échec en développant le fou et en préparant le roque.",
                            10: "Roque immédiatement pour menacer Te1 contre la dame noire !",
                            12: "Développe le cavalier en chassant la dame avec gain de temps.",
                        },
                        {"low": 6, "mid": 2, "high": 1},
                    ),
                ],
            },
        ],
    },
    {
        "id": "sicilian",
        "name": "Défense sicilienne · Noirs",
        "color": "b",
        "badge": "Sicilienne",
        "description": "Maîtrise les meilleures répliques noires contre 1.e4 c5 : Najdorf, Moscou, Alapin, Fermée, Bowdler et Smith-Morra.",
        "chapters": [
            {
                "id": "sicilian_ch_open",
                "title": "Sicilienne ouverte (2.Cf3)",
                "subtitle": "Après 1.e4 c5 2.Cf3 d6, maîtrise l'Ouverte (3.d4), la Moscou (3.Fb5+) et 3.Fc4.",
                "studies": [
                    _s(
                        "sicilian_open",
                        "3. d4 · Najdorf classique",
                        "Échange en d4, développe Cf6, joue le coup clé a6 puis prends de l'espace avec e5 !",
                        ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be2", "e5", "Nb3", "Be7", "O-O", "O-O"],
                        {
                            1: "Réponds à 1.e4 par la Sicilienne (1...c5) pour lutter asymétriquement pour d4.",
                            3: "Contrôle e5 et prépare Cf6 sans laisser e5 gagner de temps.",
                            5: "Échange le pion c contre le pion central d4.",
                            7: "Développe le cavalier en attaquant e4.",
                            9: "Coup clé de la Najdorf : contrôle b5 et prépare e5 ou b5.",
                            11: "Prends de l'espace au centre et chasse le cavalier d4.",
                            13: "Développe le fou et prépare le roque.",
                            15: "Mets le roi en sécurité.",
                        },
                        {"low": 14, "mid": 22, "high": 32},
                    ),
                    _s(
                        "sicilian_moscow",
                        "3. Fb5+ · Attaque Moscou",
                        "Pare l'échec avec Fd7, échange les fous de cases noires et prends le centre avec d5/cxd4.",
                        ["e4", "c5", "Nf3", "d6", "Bb5+", "Bd7", "Bxd7+", "Qxd7", "O-O", "Nc6", "c3", "Nf6", "Re1", "e6", "d4", "cxd4"],
                        {
                            5: "Pare l'échec en proposant l'échange des fous de cases noires.",
                            7: "Reprends avec la dame pour garder le cavalier c6 libre !",
                            9: "Développe le cavalier vers le centre.",
                            11: "Développe le cavalier roi en mettant la pression sur e4.",
                            13: "Solide : ouvre le fou f8 et prépare Fe7 puis O-O.",
                            15: "Échange au centre pour obtenir un jeu fluide sur la colonne c.",
                        },
                        {"low": 6, "mid": 10, "high": 16},
                    ),
                    _s(
                        "sicilian_bc4_late",
                        "3. Fc4 · Fou c4 après 2.Cf3",
                        "Développe tranquillement Cf6, e6, Fe7, O-O puis frappe le centre avec d5.",
                        ["e4", "c5", "Nf3", "d6", "Bc4", "Nf6", "d3", "e6", "O-O", "Be7", "Bb3", "O-O", "c3", "Nc6", "Re1", "d5"],
                        {
                            5: "Développe le cavalier roi en attaquant e4.",
                            7: "Ferme la diagonale du fou c4 et prépare d5.",
                            9: "Prépare le petit roque.",
                            11: "Mets ton roi à l'abri avant d'ouvrir le centre.",
                            13: "Développe le cavalier dame vers le centre.",
                            15: "Frappe le centre avec la poussée libératrice d5 !",
                        },
                        {"low": 10, "mid": 8, "high": 4},
                    ),
                ],
            },
            {
                "id": "sicilian_ch_anti",
                "title": "Anti-Siciliennes (2.c3 / 2.Cc3)",
                "subtitle": "Réponds sereinement à l'Alapin, à la Sicilienne fermée et à l'attaque Grand Prix.",
                "studies": [
                    _s(
                        "sicilian_alapin",
                        "2. c3 · Sicilienne Alapin",
                        "Attaque tout de suite e4 avec 2...Cf6, installe le cavalier en d5 et sape le centre avec d6.",
                        ["e4", "c5", "c3", "Nf6", "e5", "Nd5", "d4", "cxd4", "Nf3", "Nc6", "cxd4", "d6", "Bc4", "Nb6", "Bb5", "dxe5"],
                        {
                            3: "Attaque immédiatement le pion e4 non défendu !",
                            5: "Replace le cavalier sur une belle case centrale en d5.",
                            7: "Échange au centre pour éviter que les Blancs ne gardent un centre massif.",
                            9: "Développe le cavalier avec pression sur d4 et e5.",
                            11: "Sape le pion e5 avancé.",
                            13: "Évite l'échange défavorable et attaque le fou c4.",
                            15: "Prends le pion central e5 et ouvre la position.",
                        },
                        {"low": 12, "mid": 16, "high": 20},
                    ),
                    _s(
                        "sicilian_closed",
                        "2. Cc3 · Sicilienne fermée",
                        "Développe Cc6, d6, pare Fb5 par Fd7 puis Cf6, e6 et Fe7 pour un solide jeu de contre-attaque.",
                        ["e4", "c5", "Nc3", "Nc6", "Nf3", "d6", "Bb5", "Bd7", "O-O", "Nf6", "d3", "e6", "Re1", "Be7"],
                        {
                            3: "Développe le cavalier en contrôlant d4.",
                            5: "Soutiens e5 et ouvre la diagonale du fou c8.",
                            7: "Décloue le cavalier c6 en développant le fou.",
                            9: "Développe le cavalier roi.",
                            11: "Solide : contrôle d5 et libère le fou f8.",
                            13: "Prépare le petit roque.",
                        },
                        {"low": 14, "mid": 14, "high": 12},
                    ),
                    _s(
                        "sicilian_grand_prix",
                        "2. Cc3 3. f4 · Attaque Grand Prix",
                        "Place le fou en fianchetto g7, développe e6-Cge7 puis contre-attaque au centre avec d5 !",
                        ["e4", "c5", "Nc3", "Nc6", "f4", "g6", "Nf3", "Bg7", "Bc4", "e6", "O-O", "Nge7", "d3", "O-O", "Qe1", "d5"],
                        {
                            5: "Prépare le fianchetto en g7 pour dominer la grande diagonale.",
                            7: "Installe le fou sur la diagonale h8-a1 visant d4.",
                            9: "Neutralise le fou c4 et prépare Cge7 et d5.",
                            11: "Développe le cavalier en e7 sans bloquer le fou g7 !",
                            13: "Mets ton roi en sécurité.",
                            15: "Contre-attaque au centre avec d5 avant que l'attaque blanche n'arrive !",
                        },
                        {"low": 8, "mid": 10, "high": 10},
                    ),
                ],
            },
            {
                "id": "sicilian_ch_traps",
                "title": "Pièges & lignes < 1400 ELO",
                "subtitle": "Démonte l'attaque Bowdler (2.Fc4), le gambit Smith-Morra et la sortie précoce de dame.",
                "studies": [
                    _s(
                        "sicilian_bowdler",
                        "2. Fc4 · Attaque Bowdler",
                        "Joue 2...e6 puis 3...d5 pour prendre tout le centre avec gain de temps sur le fou c4.",
                        ["e4", "c5", "Bc4", "e6", "Nf3", "d5", "exd5", "exd5", "Bb5+", "Bd7", "Bxd7+", "Nxd7", "O-O", "Ngf6", "d4", "Be7"],
                        {
                            3: "Prépare d5 pour gagner un temps sur le fou c4 !",
                            5: "Frappe le centre et chasse le fou c4 avec d5.",
                            7: "Reprends du pion e pour obtenir un centre fort.",
                            9: "Pare l'échec en développant le fou et en proposant l'échange.",
                            11: "Reprends avec le cavalier pour contrôler e5 et f6.",
                            13: "Développe le cavalier roi.",
                            15: "Prépare le petit roque en développant le fou.",
                        },
                        {"low": 26, "mid": 18, "high": 4},
                    ),
                    _s(
                        "sicilian_morra",
                        "2. d4 3. c3 · Gambit Smith-Morra",
                        "Refuse le gambit proprement avec 3...Cf6 pour transposer dans une Alapin favorable !",
                        ["e4", "c5", "d4", "cxd4", "c3", "Nf6", "e5", "Nd5", "cxd4", "d6", "Nf3", "Nc6", "Bc4", "Nb6", "Bb5", "dxe5"],
                        {
                            3: "Prends le pion central d4.",
                            5: "Refuse le gambit proprement avec Cf6, transposant dans une bonne Alapin !",
                            7: "Installe le cavalier sur la forte case centrale d5.",
                            9: "Sape le pion e5 avancé avec d6.",
                            11: "Développe le cavalier dame avec pression centrale.",
                            13: "Recule en b6 en attaquant le fou c4.",
                            15: "Prends le pion central e5.",
                        },
                        {"low": 10, "mid": 8, "high": 8},
                    ),
                    _s(
                        "sicilian_qxd4",
                        "2. d4 3. Dxd4 · Sortie de dame",
                        "Gagne un temps immédiat avec 3...Cc6, puis développe Cf6, e6, Fb4 et frappe le centre avec d5.",
                        ["e4", "c5", "d4", "cxd4", "Qxd4", "Nc6", "Qd1", "Nf6", "Nc3", "e6", "Nf3", "Bb4", "Bd3", "d5", "exd5", "Nxd5"],
                        {
                            5: "Gagne un temps précieux en chassant la dame avec Cc6 !",
                            7: "Développe le cavalier en attaquant e4.",
                            9: "Ouvre la diagonale du fou f8 et prépare d5.",
                            11: "Cloue le cavalier c3 et mets la pression sur e4.",
                            13: "Frappe le centre avec d5.",
                            15: "Reprends activement avec le cavalier.",
                        },
                        {"low": 12, "mid": 8, "high": 6},
                    ),
                ],
            },
        ],
    },
    {
        "id": "french",
        "name": "Défense française · Noirs",
        "color": "b",
        "badge": "Française",
        "description": "Structure solide avec 1...e6 2...d5 et contre-jeu explosif avec ...c5 contre toutes les réponses blanches.",
        "chapters": [
            {
                "id": "french_ch_advance",
                "title": "Variante d'avance (3.e5)",
                "subtitle": "Après 3.e5 c5, maîtrise 4.c3 (ligne principale), 4.dxc5 et 4.Cf3.",
                "studies": [
                    _s(
                        "french_advance",
                        "4. c3 · Chaîne principale (Db6)",
                        "Accumule la pression sur d4 avec Cc6, Db6, cxd4 puis la manœuvre thématique Ch6-Cf5 !",
                        ["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6", "Be2", "cxd4", "cxd4", "Nh6", "Nc3", "Nf5"],
                        {
                            1: "Prépare d5 avec la Défense française.",
                            3: "Conteste le centre blanc avec d5.",
                            5: "Attaque immédiatement la base de la chaîne de pions avec c5 !",
                            7: "Ajoute de la pression sur le pion d4.",
                            9: "Sortie thématique Db6 : pression simultanée sur d4 et b2.",
                            11: "Clarifie le centre avec cxd4.",
                            13: "Route thématique Ch6-Cf5 pour attaquer encore d4 !",
                            15: "Installe le cavalier en f5 avec une forte pression sur d4.",
                        },
                        {"low": 16, "mid": 20, "high": 24},
                    ),
                    _s(
                        "french_adv_dxc5",
                        "4. dxc5 · Prise en c5",
                        "Récupère le pion c5 avec tempo, développe Cge7-Cg6 et vise le pion e5 affaibli.",
                        ["e4", "e6", "d4", "d5", "e5", "c5", "dxc5", "Nc6", "Nf3", "Bxc5", "Bd3", "Nge7", "O-O", "Ng6", "Re1", "O-O"],
                        {
                            7: "Développe le cavalier en attaquant e5 et c5.",
                            9: "Récupère le pion c5 tout en développant le fou !",
                            11: "Développe le cavalier roi en e7 vers g6 pour attaquer e5.",
                            13: "Place le cavalier en g6 avec pression sur le pion e5.",
                            15: "Mets ton roi en sécurité avec une excellente position.",
                        },
                        {"low": 10, "mid": 10, "high": 8},
                    ),
                    _s(
                        "french_adv_nf3",
                        "4. Cf3 · Sans c3",
                        "Échange tout de suite en d4 pour sortir la dame blanche, développe Cc6, Fd7 et pousse c5 !",
                        ["e4", "e6", "d4", "d5", "e5", "c5", "Nf3", "cxd4", "Qxd4", "Nc6", "Bb5", "Bd7", "Bxc6", "bxc6", "O-O", "c5"],
                        {
                            7: "Ouvre le centre : sans c3, les Blancs perdent leur chaîne de pions !",
                            9: "Gagne un temps précieux sur la dame d4 avec Cc6.",
                            11: "Décloue le cavalier et garde la pression sur d4.",
                            13: "Reprends vers le centre pour renforcer d5 et préparer c5.",
                            15: "Chasse la dame et construis un centre de pions massif !",
                        },
                        {"low": 8, "mid": 8, "high": 6},
                    ),
                ],
            },
            {
                "id": "french_ch_main",
                "title": "Classique & Tarrasch (3.Cc3 / 3.Cd2)",
                "subtitle": "Les réponses sérieuses contre 3.Cc3 et 3.Cd2 avec contre-jeu actif sur d4.",
                "studies": [
                    _s(
                        "french_classical",
                        "3. Cc3 · Variante classique",
                        "Attaque e4 avec 3...Cf6, replie en d7 puis détruis le centre avec c5 et Fc5.",
                        ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "e5", "Nfd7", "f4", "c5", "Nf3", "Nc6", "Be3", "cxd4", "Nxd4", "Bc5"],
                        {
                            5: "Attaque le pion e4 avec Cf6.",
                            7: "Replie le cavalier en d7 pour préparer c5.",
                            9: "Frappe le centre avec le coup thématique c5.",
                            11: "Augmente la pression sur d4.",
                            13: "Ouvre la position centrale.",
                            15: "Développe activement le fou en mettant la pression sur d4.",
                        },
                        {"low": 10, "mid": 14, "high": 24},
                    ),
                    _s(
                        "french_tarrasch",
                        "3. Cd2 · Variante Tarrasch",
                        "Frappe immédiatement avec 3...c5 ! Sans Cc3, les Blancs ne peuvent pas tenir d4.",
                        ["e4", "e6", "d4", "d5", "Nd2", "c5", "exd5", "exd5", "Ngf3", "Nc6", "Bb5", "Bd6", "dxc5", "Bxc5", "O-O", "Ne7"],
                        {
                            5: "Contre-attaque immédiate au centre avec c5 !",
                            7: "Reprends du pion e pour libérer tes pièces.",
                            9: "Développe le cavalier vers le centre.",
                            11: "Développe le fou en d6.",
                            13: "Reprends le pion c5 avec tempo.",
                            15: "Développe le cavalier roi en e7 avant de roquer.",
                        },
                        {"low": 8, "mid": 10, "high": 18},
                    ),
                ],
            },
            {
                "id": "french_ch_exchange",
                "title": "Échange & lignes < 1400 ELO",
                "subtitle": "Développe toutes tes pièces facilement contre 3.exd5, 2.Fc4 et 2.Cf3.",
                "studies": [
                    _s(
                        "french_exchange",
                        "3. exd5 · Variante d'échange",
                        "Ton fou c8 est libéré : développe Cf6, Fd6, O-O, Fg4 et Cd7 sans aucun souci.",
                        ["e4", "e6", "d4", "d5", "exd5", "exd5", "Nf3", "Nf6", "Bd3", "Bd6", "O-O", "O-O", "Bg5", "Bg4", "Nbd2", "Nbd7"],
                        {
                            5: "Reprends du pion e : ton fou c8 est maintenant complètement libéré !",
                            7: "Développe le cavalier roi en f6.",
                            9: "Place le fou sur sa meilleure diagonale en d6.",
                            11: "Mets ton roi à l'abri avec le petit roque.",
                            13: "Développe le fou de cases claires en clouant le cavalier f3.",
                            15: "Complète le développement avec Cd7.",
                        },
                        {"low": 26, "mid": 22, "high": 12},
                    ),
                    _s(
                        "french_bc4",
                        "2. Fc4 · Fou c4 amateur",
                        "Pousse tout de suite 2...d5 pour gagner un temps sur le fou c4 et prendre l'initiative.",
                        ["e4", "e6", "Bc4", "d5", "exd5", "exd5", "Bb3", "Nf6", "d4", "Bd6", "Nf3", "O-O", "O-O", "Bg4"],
                        {
                            3: "Gagne immédiatement un temps sur le fou c4 avec d5 !",
                            5: "Reprends et libère ton fou c8 tout en repoussant le fou blanc.",
                            7: "Développe le cavalier en f6.",
                            9: "Développe le fou sur une excellente diagonale.",
                            11: "Roque rapidement.",
                            13: "Développe le fou c8 en clouant le cavalier f3.",
                        },
                        {"low": 18, "mid": 10, "high": 4},
                    ),
                    _s(
                        "french_nf3",
                        "2. Cf3 · Ligne 2.Cf3 d5",
                        "Contre 2.Cf3, pousse d5 immédiatement : tu transposes dans une excellente variante d'échange.",
                        ["e4", "e6", "Nf3", "d5", "exd5", "exd5", "d4", "Nf6", "Bd3", "Bd6", "O-O", "O-O", "Bg5", "Bg4"],
                        {
                            3: "Frappe le centre avec d5 dès le 2e coup.",
                            5: "Reprends du pion e et libère toutes tes pièces.",
                        },
                        {"low": 10, "mid": 8, "high": 4},
                    ),
                ],
            },
        ],
    },
    {
        "id": "vienna",
        "name": "Partie viennoise · Blancs",
        "color": "w",
        "badge": "Viennoise",
        "description": "Le répertoire offensif 1.e4 e5 2.Cc3 (style Chessly) : Gambit Viennois 3.f4!, attaque 4.Dg4! et pièges club.",
        "chapters": [
            {
                "id": "vienna_ch_gambit",
                "title": "Gambit Viennois (2...Cf6 3.f4!)",
                "subtitle": "L'arme principale contre 2...Cf6 : punis 3...exf4 par 4.e5! et 3...d5 par 5.Df3!.",
                "studies": [
                    _s(
                        "vienna_gambit_acc",
                        "3...exf4 · Gambit accepté (4.e5!)",
                        "Chasse le cavalier en g8 avec 4.e5!, puis prends tout le centre avec Cf3, d4 et Fxf4.",
                        ["e4", "e5", "Nc3", "Nf6", "f4", "exf4", "e5", "Ng8", "Nf3", "d6", "d4", "dxe5", "Qe2", "Bb4", "Bxf4"],
                        {
                            0: "Prends le centre avec 1.e4.",
                            2: "Lance la Partie Viennoise avec 2.Cc3 pour préparer f4 !",
                            4: "Le Gambit Viennois : attaque e5 et ouvre la colonne f !",
                            6: "Coup clé : 4.e5 ! Le cavalier f6 est forcé de rentrer en g8 !",
                            8: "Développe le cavalier en empêchant Dh4+.",
                            10: "Prends un centre massif avec d4 !",
                            12: "Coup phare Chessly : 7.De2 ! Cloue le pion e5 et prépare le grand roque ou Fxf4.",
                            14: "Récupère le pion f4 en développant ton fou avec une énorme avance.",
                        },
                        {"low": 26, "mid": 22, "high": 12},
                    ),
                    _s(
                        "vienna_gambit_d5",
                        "3...d5 · Contre-attaque centrale (5.Df3!)",
                        "Contre la meilleure réplique noire 3...d5, joue 4.fxe5 Cxe4 5.Df3! pour reprendre avec bxc3 et d4.",
                        ["e4", "e5", "Nc3", "Nf6", "f4", "d5", "fxe5", "Nxe4", "Qf3", "Nxc3", "bxc3", "Be7", "d4", "O-O", "Bd3"],
                        {
                            6: "Capture en e5 en attaquant le cavalier f6.",
                            8: "Coup signature Chessly : 5.Df3 ! Attaque le cavalier e4 et prépare d4.",
                            10: "Reprends vers le centre avec bxc3 pour renforcer d4 et ouvrir la colonne b !",
                            12: "Occupe le centre avec d4.",
                            14: "Vise le roque noir avec Fd3 : tes pièces sont prêtes à attaquer !",
                        },
                        {"low": 10, "mid": 18, "high": 32},
                    ),
                    _s(
                        "vienna_gambit_d6",
                        "3...d6 · Gambit refusé",
                        "Contre le prudent 3...d6, développe Cf3, Fb5, d3 et roque avec une attaque prête sur la colonne f.",
                        ["e4", "e5", "Nc3", "Nf6", "f4", "d6", "Nf3", "Nc6", "Bb5", "Bd7", "d3", "Be7", "O-O", "O-O", "Bxc6"],
                        {
                            6: "Développe le cavalier en augmentant la pression sur e5.",
                            8: "Cloue le cavalier c6 qui défend le pion e5 !",
                            10: "Consolide e4 et libère le fou c1.",
                            12: "Roque pour activer ta tour sur la colonne f semi-ouverte !",
                            14: "Échange en c6 pour gagner le contrôle des cases centrales.",
                        },
                        {"low": 16, "mid": 14, "high": 10},
                    ),
                ],
            },
            {
                "id": "vienna_ch_nc6",
                "title": "Contre 2...Cc6 (3.Fc4)",
                "subtitle": "Développe le fou en c4 : punis 3...Fc5 par 4.Dg4! et construis f4 contre 3...Cf6 ou 3...d6.",
                "studies": [
                    _s(
                        "vienna_qg4",
                        "3...Fc5 · L'attaque 4.Dg4!",
                        "Le coup coup-de-poing Chessly : 4.Dg4! attaque g7 immédiatement et désorganise le roque noir.",
                        ["e4", "e5", "Nc3", "Nc6", "Bc4", "Bc5", "Qg4", "g6", "Qf3", "Nf6", "Nge2", "d6", "d3", "Bg4", "Qg3"],
                        {
                            4: "Développe le fou sur la diagonale d'attaque c4-f7.",
                            6: "Coup signature Chessly : 4.Dg4 ! Menace Dxg7 sur la tour h8 !",
                            8: "Menace mat en f7 (Dxf7#) tout en laissant les cases noires adverses affaiblies.",
                            10: "Développe le cavalier en e2 sans bloquer la dame ni le pion f.",
                            12: "Consolide e4 et ouvre le fou c1.",
                            14: "Recule activement la dame en g3 en gardant la pression sur l'aile roi.",
                        },
                        {"low": 22, "mid": 18, "high": 12},
                    ),
                    _s(
                        "vienna_max_lange",
                        "3...Cf6 · Ligne classique (4.d3)",
                        "Défends e4 avec 4.d3 puis lance 5.f4 pour obtenir une attaque fluide à l'aile roi.",
                        ["e4", "e5", "Nc3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "f4", "d6", "Nf3", "Bg4", "Na4", "Bb6", "Nxb6"],
                        {
                            6: "Protège e4 tranquillement et ouvre la diagonale du fou c1.",
                            8: "Lance l'attaque thématique f4 maintenant que le centre est stable !",
                            10: "Développe le cavalier roi en contrôlant le centre.",
                            12: "Chasse le puissant fou c5 noir avec Ca4 !",
                            14: "Élimine le fou de cases noires adverse et double ses pions.",
                        },
                        {"low": 14, "mid": 18, "high": 24},
                    ),
                    _s(
                        "vienna_nc6_d6",
                        "3...d6 · Défense passive",
                        "Profite de la passivité noire pour placer d3, f4, Cf3 et roquer avec un fort jeu d'attaque.",
                        ["e4", "e5", "Nc3", "Nc6", "Bc4", "d6", "d3", "Nf6", "f4", "Be7", "Nf3", "O-O", "O-O"],
                        {
                            6: "Prépare f4 et libère ton fou de cases noires.",
                            8: "Prends l'initiative à l'aile roi avec f4 !",
                            10: "Développe le cavalier roi.",
                            12: "Roque pour mettre la tour en f1 sur la colonne f.",
                        },
                        {"low": 12, "mid": 10, "high": 6},
                    ),
                ],
            },
            {
                "id": "vienna_ch_sidelines",
                "title": "Réponses < 1400 ELO (2...Fc5 / 2...d6)",
                "subtitle": "Élimine le fou c5 avec Ca4 et domine le centre contre les coups amateurs au 2e coup.",
                "studies": [
                    _s(
                        "vienna_bc5",
                        "2...Fc5 · Fou c5 précoce",
                        "Développe Cf3 puis élimine immédiatement le fou c5 avec Ca4 avant d'ouvrir le centre avec d4.",
                        ["e4", "e5", "Nc3", "Bc5", "Nf3", "d6", "Na4", "Bb6", "Nxb6", "axb6", "d4", "exd4", "Qxd4"],
                        {
                            4: "Développe le cavalier en attaquant le pion e5.",
                            6: "Traque immédiatement le fou c5 pour obtenir la paire de fous !",
                            8: "Prends le fou et crée des pions doublés à l'aile dame.",
                            10: "Ouvre le centre immédiatement avec d4 !",
                            12: "Reprends activement avec la dame en attaquant g7.",
                        },
                        {"low": 12, "mid": 8, "high": 4},
                    ),
                    _s(
                        "vienna_d6",
                        "2...d6 · Philidor viennoise",
                        "Développe Fc4, d3, f4 et Cf3 : les Noirs sont à l'étroit pendant que ton attaque se déploie.",
                        ["e4", "e5", "Nc3", "d6", "Bc4", "Nf6", "d3", "Be7", "f4", "O-O", "Nf3", "Nc6", "O-O"],
                        {
                            4: "Place ton fou sur sa meilleure diagonale visant f7.",
                            6: "Consolide e4 et prépare la poussée f4.",
                            8: "Lance l'offensive thématique f4 !",
                            10: "Développe le cavalier roi.",
                            12: "Mets ton roi à l'abri et active la tour f1.",
                        },
                        {"low": 10, "mid": 6, "high": 2},
                    ),
                ],
            },
        ],
    },
    {
        "id": "queens_gambit",
        "name": "Gambit Dame · Blancs",
        "color": "w",
        "badge": "Gambit Dame",
        "description": "Prends un contrôle maximal du centre avec 1.d4 d5 2.c4 contre le Refusé, la Slave, l'Accepté et les pièges < 1400.",
        "chapters": [
            {
                "id": "qg_ch_declined",
                "title": "Refusé (2...e6), Slave & Marshall",
                "subtitle": "Développe tes pièces vers le centre et punis 2...Cf6 (Défense Marshall) par un grand centre e4.",
                "studies": [
                    _s(
                        "qg_declined",
                        "2...e6 · Gambit Dame Refusé",
                        "Cloue le cavalier f6 avec Fg5, développe e3, Cf3, Fd3 et active ta tour sur la colonne c.",
                        ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "Nbd7", "Rc1", "c6", "Bd3"],
                        {
                            0: "Occupe le centre avec 1.d4.",
                            2: "Propose le Gambit Dame pour saper le pion central d5 !",
                            4: "Développe le cavalier en augmentant la pression sur d5.",
                            6: "Cloue le cavalier f6 qui protège d5.",
                            8: "Consolide le centre et ouvre le fou f1.",
                            10: "Développe le cavalier roi en f3.",
                            12: "Place la tour sur la colonne c semi-ouverte.",
                            14: "Active le fou en d3 avant de roquer.",
                        },
                        {"low": 22, "mid": 28, "high": 34},
                    ),
                    _s(
                        "qg_slav",
                        "2...c6 · Défense Slave",
                        "Développe Cf3 et Cc3, empêche ...b5 avec a4 puis récupère le pion c4 avec Fxc4.",
                        ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6", "Bxc4", "Bb4", "O-O"],
                        {
                            4: "Développe le cavalier roi en contrôlant e5 et d4.",
                            6: "Mets la pression sur d5 avec Cc3.",
                            8: "Coup clé contre la Slave : a4 empêche les Noirs de garder le pion avec ...b5 !",
                            10: "Ouvre la diagonale du fou f1 pour reprendre c4.",
                            12: "Récupère le pion c4 avec un excellent centre.",
                            14: "Mets ton roi en sécurité.",
                        },
                        {"low": 14, "mid": 18, "high": 24},
                    ),
                    _s(
                        "qg_marshall",
                        "2...Cf6 · Défense Marshall (< 1400)",
                        "Très courant sous 1400 ELO : échange en d5 puis prends tout le centre avec 4.e4 !",
                        ["d4", "d5", "c4", "Nf6", "cxd5", "Nxd5", "Nf3", "Bf5", "Nbd2", "Nf6", "Qb3", "b6", "e3", "e6", "Bb5+"],
                        {
                            4: "Échange immédiatement : les Noirs n'ont plus de pion pour reprendre en d5 !",
                            6: "Développe Cf3 (prépare e4 avec gain de temps sur le cavalier d5).",
                            8: "Prépare e4 en soutenant c4 et e4.",
                            10: "Profite de la sortie du fou c8 pour attaquer b7 avec Db3 !",
                            12: "Consolide le centre et ouvre le fou f1.",
                            14: "Développe le fou avec échec en gardant l'initiative.",
                        },
                        {"low": 24, "mid": 16, "high": 4},
                    ),
                ],
            },
            {
                "id": "qg_ch_accepted",
                "title": "Accepté (2...dxc4) & pièges < 1400",
                "subtitle": "Récupère tranquillement c4 et punis le piège classique 3...b5 par 6.Df3! qui gagne une pièce.",
                "studies": [
                    _s(
                        "qg_accepted",
                        "2...dxc4 · Gambit Dame Accepté",
                        "Ouvre le fou avec 3.e3, reprends c4, roque et développe tes pièces avec un beau centre.",
                        ["d4", "d5", "c4", "dxc4", "e3", "Nf6", "Bxc4", "e6", "Nf3", "c5", "O-O", "a6", "Qe2", "Nc6", "Rd1"],
                        {
                            4: "Ouvre la diagonale du fou f1 pour récupérer c4 dès le coup suivant !",
                            6: "Récupère le pion c4 en développant ton fou sur une superbe diagonale.",
                            8: "Développe le cavalier roi en f3.",
                            10: "Mets ton roi à l'abri.",
                            12: "Développe la dame pour libérer d1 pour la tour.",
                            14: "Installe la tour sur la colonne d centrale face à la dame noire.",
                        },
                        {"low": 20, "mid": 18, "high": 20},
                    ),
                    _s(
                        "qg_b5_trap",
                        "3...b5 · Le piège de la tour a8 (6.Df3!)",
                        "Quand les Noirs s'accrochent au pion avec 3...b5, joue 4.a4 c6 5.axb5 cxb5 6.Df3! : la tour a8 tombe !",
                        ["d4", "d5", "c4", "dxc4", "e3", "b5", "a4", "c6", "axb5", "cxb5", "Qf3", "Nc6", "Qxc6+", "Bd7", "Qa6"],
                        {
                            6: "Sape immédiatement le pion b5 avec 4.a4 !",
                            8: "Ouvre la grande diagonale h1-a8 !",
                            10: "Coup gagnant : 6.Df3 ! Attaque la tour a8 sans défense — tu gagnes du matériel !",
                            12: "Capture le cavalier c6 avec échec !",
                            14: "Replace la dame activement en a6 avec une pièce entière d'avance !",
                        },
                        {"low": 14, "mid": 10, "high": 2},
                    ),
                    _s(
                        "qg_chigorin",
                        "2...Cc6 · Défense Chigorin (< 1400)",
                        "Développe Cf3, prends en d5 et occupe le centre avec Cc3 et e4.",
                        ["d4", "d5", "c4", "Nc6", "Nf3", "Bg4", "cxd5", "Bxf3", "gxf3", "Qxd5", "e3", "e5", "Nc3", "Bb4", "Bd2"],
                        {
                            4: "Développe le cavalier roi en contrôlant d4 et e5.",
                            6: "Échange en d5 pour désorganiser les pièces noires.",
                            8: "Reprends du pion g pour conserver un centre fort et ouvrir la colonne g.",
                            10: "Renforce d4 et prépare Cc3 avec gain de temps sur la dame.",
                            12: "Chasse la dame d5 en développant ton cavalier !",
                            14: "Décloue le cavalier c3 avec Fd2 : tu as la paire de fous et un gros centre.",
                        },
                        {"low": 10, "mid": 8, "high": 4},
                    ),
                ],
            },
        ],
    },
    {
        "id": "slav",
        "name": "Défense Slave · Noirs",
        "color": "b",
        "badge": "Slave",
        "description": "Le pilier anti-prise de tête contre 1.d4 : soutiens d5 avec c6, sors le fou en f5 avant e6 (même plan que la Caro-Kann !).",
        "chapters": [
            {
                "id": "slav_ch_main",
                "title": "Contre le Gambit Dame (2.c4 c6)",
                "subtitle": "Le plan en 3 mots : c6, Cf6, puis sors le fou en f5 avant de fermer avec e6 !",
                "studies": [
                    _s(
                        "slav_main_nc3",
                        "3. Cf3 / 4. Cc3 · Slave classique",
                        "Développe Cf6, prends en c4 sur 4.Cc3 puis sors ton fou en f5 avant e6.",
                        ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6", "Bxc4", "Bb4", "O-O", "O-O"],
                        {
                            1: "Occupe immédiatement le centre avec d5.",
                            3: "Soutiens d5 avec c6 : ton fou c8 reste libre (contrairement à 2...e6) !",
                            5: "Développe le cavalier roi en contrôlant e4 et d5.",
                            7: "Capture en c4 pour sortir librement le fou en f5 !",
                            9: "Sors le fou de cases claires en f5 avant de jouer e6 !",
                            11: "Consolide solidement la structure et libère le fou f8.",
                            13: "Cloue le cavalier c3 et prépare le petit roque.",
                            15: "Mets ton roi à l'abri : position de roc !",
                        },
                        {"low": 16, "mid": 22, "high": 28},
                    ),
                    _s(
                        "slav_exchange",
                        "3. cxd5 · Variante d'échange (< 1400)",
                        "Très fréquent sous 1400 : reprends du pion c, puis développe Cf6, Cc6, Ff5 et e6 !",
                        ["d4", "d5", "c4", "c6", "cxd5", "cxd5", "Nc3", "Nf6", "Nf3", "Nc6", "Bf4", "Bf5", "e3", "e6", "Bd3", "Bxd3"],
                        {
                            5: "Reprends du pion c pour ouvrir la colonne c !",
                            7: "Développe le cavalier roi en f6.",
                            9: "Développe le cavalier dame vers le centre.",
                            11: "Sors le fou c8 en f5 avant de fermer avec e6.",
                            13: "Consolide d5 et ouvre la diagonale du fou f8.",
                            15: "Échange les fous de cases noires pour obtenir un jeu parfaitement égal.",
                        },
                        {"low": 26, "mid": 22, "high": 14},
                    ),
                    _s(
                        "slav_e3_bf5",
                        "3. Cf3 4. e3 · Slave calme (4...Ff5)",
                        "Si les Blancs jouent 4.e3 sans Cc3, sors tout de suite le fou en f5 puis e6, Cbd7 et Fd6 !",
                        ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "e3", "Bf5", "Nc3", "e6", "Bd3", "Bxd3", "Qxd3", "Nbd7", "O-O", "Bd6"],
                        {
                            7: "Sors ton fou en f5 dès que possible avant de jouer e6 !",
                            9: "Bétonne d5 et libère le fou f8.",
                            11: "Échange le bon fou blanc en d3.",
                            13: "Développe le cavalier dame en d7 sans bloquer c6.",
                            15: "Place ton fou en d6 et prépare le petit roque.",
                        },
                        {"low": 16, "mid": 16, "high": 14},
                    ),
                ],
            },
            {
                "id": "slav_ch_london",
                "title": "Contre Londres & lignes 1.d4 < 1400",
                "subtitle": "Le même plan Slave marche aussi contre le Système de Londres (2.Ff4) et 2.Cf3 !",
                "studies": [
                    _s(
                        "slav_vs_london",
                        "2. Ff4 · Contre le Système de Londres",
                        "Joue c5 ! Contre le Londres, attaque immédiatement d4 et développe Cc6, Cf6 et e6.",
                        ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "e6", "Ngf3", "Bd6", "Bg3", "O-O", "Bd3", "b6"],
                        {
                            3: "Développe le cavalier roi en f6.",
                            5: "Frappe le centre blanc immédiatement avec c5 !",
                            7: "Ajoute de la pression sur d4 avec Cc6.",
                            9: "Consolide d5 et libère le fou f8.",
                            11: "Conteste directement le fou f4 blanc avec Fd6.",
                            13: "Roque rapidement.",
                            15: "Prépare Fb7 pour activer ton fou sur la grande diagonale.",
                        },
                        {"low": 24, "mid": 22, "high": 18},
                    ),
                    _s(
                        "slav_vs_nf3",
                        "2. Cf3 · Système Colle / calme",
                        "Développe Cf6, sors ton fou en f5 avant e6 puis construis tranquillement c6 et Fd6.",
                        ["d4", "d5", "Nf3", "Nf6", "e3", "Bf5", "Bd3", "Bxd3", "Qxd3", "e6", "O-O", "c6", "Nbd2", "Nbd7", "e4", "dxe4"],
                        {
                            3: "Développe naturellement Cf6.",
                            5: "Sors le fou c8 en f5 avant de fermer avec e6 !",
                            7: "Échange le dangereux fou d3 blanc.",
                            9: "Consolide le centre et libère le fou f8.",
                            11: "Renforce d5 avec la structure Slave c6.",
                            13: "Développe le cavalier dame en d7.",
                            15: "Échange en e4 pour éviter que les Blancs ne gardent un centre massif.",
                        },
                        {"low": 18, "mid": 14, "high": 8},
                    ),
                ],
            },
        ],
    },
]


def build_library() -> dict[str, Any]:
    out_openings: list[dict[str, Any]] = []

    for course in COURSES:
        user_color = chess.WHITE if course["color"] == "w" else chess.BLACK
        nodes: dict[str, dict[str, Any]] = {}
        variations: list[dict[str, Any]] = []
        chapters_out: list[dict[str, Any]] = []

        # Track conflicts on user-turn FENs
        user_move_owners: dict[str, tuple[str, str]] = {}

        for ch_idx, chapter in enumerate(course["chapters"], start=1):
            studies_out: list[dict[str, Any]] = []
            for st_idx, study in enumerate(chapter["studies"], start=1):
                board = chess.Board()
                uci_moves: list[str] = []
                san_moves_clean: list[str] = []
                ply_notes: dict[str, str] = {}

                for ply, san_str in enumerate(study["san_moves"]):
                    try:
                        move = board.parse_san(san_str)
                    except ValueError as exc:
                        raise ValueError(
                            f"Illegal SAN '{san_str}' at ply {ply} in {course['id']}/{study['id']}: {exc}"
                        ) from exc

                    uci = move.uci()
                    canonical_san = board.san(move)
                    key = _fen_key(board)
                    turn_char = "w" if board.turn == chess.WHITE else "b"
                    note = study["notes"].get(ply, "")

                    if board.turn == user_color:
                        if key in user_move_owners and user_move_owners[key][0] != uci:
                            prev_uci, prev_study = user_move_owners[key]
                            raise ValueError(
                                f"REPERTOIRE CONFLICT in {course['id']} at FEN '{key}': "
                                f"{prev_study} plays {prev_uci}, {study['id']} plays {uci}"
                            )
                        user_move_owners[key] = (uci, study["id"])

                        node = nodes.setdefault(key, {"turn": turn_char, "best": [], "best_san": []})
                        if uci not in node["best"]:
                            node["best"].append(uci)
                            node["best_san"].append(canonical_san)
                        if note and not node.get("note"):
                            node["note"] = note
                        if note:
                            ply_notes[str(ply)] = note
                    else:
                        node = nodes.setdefault(key, {"turn": turn_char, "opponent": []})
                        opp_list = node.setdefault("opponent", [])
                        existing = next((o for o in opp_list if o["uci"] == uci), None)
                        if existing is None:
                            existing = {
                                "uci": uci,
                                "san": canonical_san,
                                "label": study["title"],
                                "variation_ids": [],
                                "weights": {"low": 0, "mid": 0, "high": 0},
                            }
                            opp_list.append(existing)
                        if study["id"] not in existing["variation_ids"]:
                            existing["variation_ids"].append(study["id"])
                            for band in ("low", "mid", "high"):
                                existing["weights"][band] += study["weights"][band]

                    uci_moves.append(uci)
                    san_moves_clean.append(canonical_san)
                    board.push(move)

                final_fen = board.fen()
                user_moves_count = sum(
                    1 for idx in range(len(uci_moves)) if (idx % 2 == 0) == (user_color == chess.WHITE)
                )

                variations.append(
                    {
                        "id": study["id"],
                        "label": study["title"],
                        "chapter_id": chapter["id"],
                        "chapter_title": chapter["title"],
                        "weights": study["weights"],
                        "moves": uci_moves,
                    }
                )
                studies_out.append(
                    {
                        "id": study["id"],
                        "variation_id": study["id"],
                        "number": st_idx,
                        "title": study["title"],
                        "summary": study["summary"],
                        "moves": uci_moves,
                        "moves_san": san_moves_clean,
                        "notes": ply_notes,
                        "user_moves_count": user_moves_count,
                        "final_fen": final_fen,
                        "weights": study["weights"],
                    }
                )

            chapters_out.append(
                {
                    "id": chapter["id"],
                    "number": ch_idx,
                    "title": chapter["title"],
                    "subtitle": chapter["subtitle"],
                    "studies": studies_out,
                }
            )

        # Clean up multi-variation opponent labels
        for node in nodes.values():
            for opp in node.get("opponent", []):
                if len(opp["variation_ids"]) > 1:
                    opp["label"] = f"{opp['san']} ({len(opp['variation_ids'])} études)"

        out_openings.append(
            {
                "id": course["id"],
                "name": course["name"],
                "color": course["color"],
                "badge": course["badge"],
                "description": course["description"],
                "chapters": chapters_out,
                "variations": variations,
                "nodes": nodes,
            }
        )

    return {"version": 2, "openings": out_openings}


def main() -> None:
    lib = build_library()
    OUT_PATH.write_text(json.dumps(lib, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    total_chapters = sum(len(op["chapters"]) for op in lib["openings"])
    total_studies = sum(len(ch["studies"]) for op in lib["openings"] for ch in op["chapters"])
    total_nodes = sum(len(op["nodes"]) for op in lib["openings"])
    print(f"Built {OUT_PATH}: {len(lib['openings'])} openings, {total_chapters} chapters, {total_studies} studies, {total_nodes} nodes.")
    for op in lib["openings"]:
        ch_desc = ", ".join(f"{ch['title']} ({len(ch['studies'])})" for ch in op["chapters"])
        print(f"  - {op['id']}: {ch_desc}")


if __name__ == "__main__":
    main()
