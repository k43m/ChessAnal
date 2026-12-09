"""Local Chess.com performance dashboard."""

from __future__ import annotations

import io
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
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

API_ROOT = "https://api.chess.com/pub/player"
HEADERS = {"User-Agent": "ChessAnal-local/1.0 (personal chess analysis)"}
DEFAULT_STOCKFISH = Path(__file__).parent / "stockfish-windows-x86-64-universal" / "stockfish" / "stockfish-windows-x86-64-universal.exe"
DEFAULT_USERNAME = "kh43m"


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


OPENING_DRILLS = {
    "Système de Londres · Blancs": {
        "color": chess.WHITE,
        "line": "d2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3 b8c6 b1d2 f8e7 f1d3 e8g8 e1g1 b7b6 h2h3 c8b7",
    },
    "Défense Caro-Kann · Noirs": {
        "color": chess.BLACK,
        "line": "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 b1c3 e7e6 g1f3 b8d7 f1d3 f5g6 e1g1 g8e7 h2h4 h7h6 h4h5 g6h7",
    },
    "Défense sicilienne · Noirs": {
        "color": chess.BLACK,
        "line": "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6 f2f3 f8e7",
    },
    "Défense française · Noirs": {
        "color": chess.BLACK,
        "line": "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4 c7c5 g1f3 b8c6 c1e3 d8b6 d1d2 b6b2",
    },
    "Partie italienne · Blancs": {
        "color": chess.WHITE,
        "line": "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 c1d2 b4d2 b1d2",
    },
}


def quality_from_loss(loss_cp: int) -> tuple[int, str]:
    if loss_cp <= 20:
        return 100, "Excellent"
    if loss_cp <= 50:
        return 90, "Très bon"
    if loss_cp <= 100:
        return 75, "Bon"
    if loss_cp <= 200:
        return 55, "Imprécision"
    if loss_cp <= 400:
        return 30, "Erreur"
    return 10, "Grosse erreur"


def render_chessboard(board: chess.Board, *, flipped: bool = False, size: int = 440) -> None:
    svg = chess.svg.board(board, size=size, flipped=flipped).replace(f'width="{size}"', 'width="100%"')
    components.html(svg, height=size + 25, scrolling=False)


def interactive_chessboard(board: chess.Board, *, flipped: bool, key: str, last_move: str | None = None) -> str | None:
    value = chessboard_component(
        fen=board.fen(),
        legal_moves=[move.uci() for move in board.legal_moves],
        orientation="black" if flipped else "white",
        last_move=last_move,
        animation_moves=st.session_state.get("opening_training", {}).get("animation_moves", []),
        animation_id=st.session_state.get("opening_training", {}).get("animation_id", 0),
        key=key,
        default=None,
    )
    if isinstance(value, dict):
        return value.get("move")
    return None


def opening_training_ui(engine_path: str, depth: int, *, child_mode: bool = False) -> None:
    st.subheader("Mission ouverture ⭐" if child_mode else "Entraînement d’ouverture")
    st.caption("Choisis ton défi, joue tes coups et gagne des étoiles ! Stockfish t’accompagne." if child_mode else "Choisis une ouverture et suis sa ligne de référence. Stockfish répond à tes écarts. La note estime la perte d’avantage de chacun de tes coups.")
    if child_mode:
        st.session_state.setdefault("junior_stars", 0)
        st.metric("Mes étoiles", f"⭐ {st.session_state.junior_stars}")
    current = st.session_state.get("opening_training")
    if current:
        current.setdefault("animation_moves", [])
        current.setdefault("animation_id", 0)
        current.setdefault("component_key", f"playboard_{uuid4().hex}")

    if not current:
        col1, col2 = st.columns(2)
        with col1:
            opening_name = st.selectbox("Ton défi" if child_mode else "Ouverture", list(OPENING_DRILLS), key="opening_choice")
        with col2:
            move_limit = st.slider("Combien de tes coups veux-tu essayer ?" if child_mode else "Nombre de coups à noter (tes coups)", 4, 15, 8, key="opening_move_limit")
        if st.button("Jouer ma mission !" if child_mode else "Commencer l’entraînement", type="primary", key="start_opening_training"):
            if not engine_path or not Path(engine_path).is_file():
                st.error("Stockfish est introuvable. Vérifie son chemin dans la barre latérale.")
            else:
                drill = OPENING_DRILLS[opening_name]
                board = chess.Board()
                reference_line = [chess.Move.from_uci(uci) for uci in drill["line"].split()]
                move_log = []
                if drill["color"] == chess.BLACK:
                    first_move = reference_line[0]
                    move_log.append(f"1. {board.san(first_move)}")
                    board.push(first_move)
                st.session_state.opening_training = {
                    "name": opening_name,
                    "user_color": drill["color"],
                    "move_limit": move_limit,
                    "user_moves": 0,
                    "fen": board.fen(),
                    "last_move": drill["line"].split()[0] if drill["color"] == chess.BLACK else None,
                    "animation_moves": [],
                    "animation_id": 0,
                    "component_key": f"playboard_{uuid4().hex}",
                    "moves": move_log,
                    "ratings": [],
                    "records": [],
                    "reference_line": drill["line"].split(),
                    "reference_active": True,
                    "off_line": 0,
                    "opening_complete": False,
                    "continued": False,
                }
                st.rerun()
        return

    board = chess.Board(current["fen"])
    user_color = current["user_color"]
    st.markdown(f"### {current['name']}\n\nTu joues les **{'Blancs' if user_color else 'Noirs'}** · Défi : **{current['user_moves']}/{current['move_limit']} coups**" if child_mode else f"**{current['name']}** · Tu joues les {'Blancs' if user_color else 'Noirs'} · {current['user_moves']}/{current['move_limit']} coups notés")
    if not current["continued"]:
        current_scores = current["ratings"]
        provisional = sum(current_scores) / len(current_scores) if current_scores else None
        if provisional is not None:
            st.metric("Mon score du défi" if child_mode else "Note provisoire de l’ouverture", f"{provisional:.0f}/100")
    else:
        st.info("La phase d’ouverture est terminée. Les coups suivants ne comptent plus dans la note.")

    move_uci = interactive_chessboard(
        board,
        flipped=(user_color == chess.BLACK),
        key=current["component_key"],
        last_move=current.get("last_move"),
    )
    st.markdown("**Coups joués**")
    st.code(" ".join(current["moves"]) or "La partie commence", language=None)
    if current["records"]:
        last_record = current["records"][-1]
        line_status = " · dans la ligne de référence" if last_record["follows_reference"] else " · écart à la ligne" if last_record["follows_reference"] is False else ""
        st.caption(f"Dernier coup : {last_record['san']} · {last_record['label']} ({last_record['loss_cp'] / 100:.2f} pion de perte estimée), meilleur choix moteur : {last_record['best_san']}{line_status}")

    if current["opening_complete"] and not current["continued"]:
        average = sum(current["ratings"]) / max(len(current["ratings"]), 1)
        off_line = " · ligne de référence quittée" if current["off_line"] else " · ligne de référence suivie"
        st.success(f"Défi terminé : **{average:.0f}/100**. Bravo ! Tu peux continuer la partie. 🏆" if child_mode else f"Ouverture terminée : **{average:.0f}/100** sur {len(current['ratings'])} coups évalués{off_line}.")
        if st.button("Continuer la partie !" if child_mode else "Continuer la partie contre Stockfish", key="continue_opening_game"):
            current["continued"] = True
            st.rerun()
    elif board.is_game_over():
        st.info("La partie est terminée.")
    elif board.turn == user_color:
        legal_moves = list(board.legal_moves)
        expected_uci = current["reference_line"][board.ply()] if current["reference_active"] and board.ply() < len(current["reference_line"]) else None
        if expected_uci:
            expected_move = chess.Move.from_uci(expected_uci)
            st.info(f"Coup de référence : **{board.san(expected_move)}**" if expected_move in legal_moves else "La ligne de référence est terminée.")
        st.caption("Touche une pièce, puis sa case d’arrivée. Sur ordinateur, tu peux aussi la faire glisser.")
        if move_uci and move_uci in {move.uci() for move in legal_moves}:
            if not engine_path or not Path(engine_path).is_file():
                st.error("Stockfish est introuvable. Vérifie son chemin dans la barre latérale.")
            else:
                user_move = chess.Move.from_uci(move_uci)
                before = board.copy()
                reference_index = before.ply()
                expected_uci = current["reference_line"][reference_index] if current["reference_active"] and reference_index < len(current["reference_line"]) else None
                follows_reference = expected_uci == user_move.uci() if expected_uci else None
                try:
                    engine = chess.engine.SimpleEngine.popen_uci(engine_path)
                except (OSError, chess.engine.EngineError) as exc:
                    st.error(f"Stockfish n’a pas pu démarrer : {exc}")
                    return
                try:
                    info_before = engine.analyse(before, chess.engine.Limit(depth=depth))
                    best_move = info_before.get("pv", [None])[0]
                    best_san = before.san(best_move) if best_move else "Inconnu"
                    san = before.san(user_move)
                    board.push(user_move)
                    current["animation_moves"] = [user_move.uci()]
                    current["animation_id"] += 1
                    current["last_move"] = user_move.uci()
                    info_after = engine.analyse(board, chess.engine.Limit(depth=depth))
                    score_before = info_before["score"].pov(user_color).score(mate_score=10000)
                    score_after = info_after["score"].pov(user_color).score(mate_score=10000)
                    loss_cp = max(0, score_before - score_after)
                    if not current["continued"]:
                        quality, label = quality_from_loss(loss_cp)
                        current["ratings"].append(quality)
                        current["records"].append({"san": san, "best_san": best_san, "loss_cp": loss_cp, "label": label, "follows_reference": follows_reference})
                    else:
                        quality, label = 0, "Partie"
                    if follows_reference is False:
                        current["off_line"] += 1
                        current["reference_active"] = False
                    current["moves"].append(f"{before.fullmove_number}{'.' if user_color else '...'} {san}")
                    current["user_moves"] += 1
                    if not board.is_game_over():
                        next_reference_index = board.ply()
                        if current["reference_active"] and next_reference_index < len(current["reference_line"]):
                            reply = chess.Move.from_uci(current["reference_line"][next_reference_index])
                            if reply not in board.legal_moves:
                                reply = None
                        else:
                            reply = None
                        if reply is None:
                            info_reply = engine.analyse(board, chess.engine.Limit(depth=depth))
                            reply = info_reply.get("pv", [None])[0]
                        if reply:
                            reply_san = board.san(reply)
                            move_prefix = f"{board.fullmove_number}. " if board.turn == chess.WHITE else ""
                            current["moves"].append(f"{move_prefix}{reply_san}")
                            current["animation_moves"].append(reply.uci())
                            current["last_move"] = reply.uci()
                            board.push(reply)
                    current["fen"] = board.fen()
                    if not current["continued"] and current["user_moves"] >= current["move_limit"]:
                        current["opening_complete"] = True
                    st.session_state.opening_training = current
                except (OSError, RuntimeError, chess.engine.EngineError) as exc:
                    st.error(f"L’analyse de cette position a échoué : {exc}")
                finally:
                    engine.quit()
                if st.session_state.get("opening_training", {}).get("fen") != board.fen():
                    return
                st.rerun()

    if st.button("Terminer / recommencer", key="reset_opening_training"):
        del st.session_state.opening_training
        st.rerun()


st.set_page_config(page_title="ChessAnal", page_icon="♟️", layout="wide")
chessboard_component = components.declare_component("chessanal_chessboard", path=str(Path(__file__).parent / "chessboard_component"))
child_mode = st.toggle("Passer en mode enfant ⭐", key="child_mode_toggle")
st.title("♟️ ChessAnal Junior" if child_mode else "♟️ ChessAnal")
st.caption("On apprend en jouant : choisis un défi et gagne des étoiles !" if child_mode else "Comprends tes parties et transforme les tendances en axes de travail. Les données restent sur ton ordinateur.")
if child_mode:
    st.markdown("<style>.stApp{background:linear-gradient(180deg,#dff5ff 0,#fff7df 100%)} .stButton>button{border-radius:16px;background:#ffbf3f;color:#49300a} [data-testid='stMetric']{background:#fff;border-radius:16px;padding:12px}</style>", unsafe_allow_html=True)

with st.sidebar:
    st.header("Tes parties")
    username = st.text_input("Pseudo Chess.com", value=DEFAULT_USERNAME, placeholder="ex. hikaru").strip()
    months = st.slider("Mois à importer", min_value=1, max_value=24, value=6)
    max_games = st.slider("Nombre maximum de parties", min_value=25, max_value=500, value=150, step=25)
    fetch = st.button("Charger mes parties", type="primary", use_container_width=True)
    st.divider()
    st.subheader("Moteur Stockfish")
    engine_path = st.text_input("Chemin vers Stockfish", value=str(DEFAULT_STOCKFISH) if DEFAULT_STOCKFISH.exists() else "", placeholder=r"C:\\...\\stockfish.exe")
    depth = st.slider("Profondeur", 8, 20, 12)
    st.caption("Utilisé pour les analyses et l’entraînement des ouvertures.")
    st.subheader("Analyse de tes parties")
    engine_count = st.slider("Parties à analyser", 1, 30, 5)

opening_training_ui(engine_path, depth, child_mode=child_mode)
st.divider()
if child_mode:
    st.info("Pour jouer aussi à la course des pions et à la chasse aux étoiles, ouvre les mini-jeux pour enfants.")
    st.link_button("Ouvrir les mini-jeux enfants 🎮", "https://k43m.github.io/ChessAnal/?junior=1", use_container_width=True)
    st.stop()

if fetch:
    if not username or not re.fullmatch(r"[A-Za-z0-9_-]+", username):
        st.error("Entre un pseudo Chess.com valide.")
    else:
        try:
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
        st.dataframe(openings.rename(columns={"Score": "Score (%)"}).style.format({"Score (%)": "{:.0f}%"}), use_container_width=True)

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
        if st.button("Analyser les coups avec Stockfish"):
            try:
                with st.spinner("Stockfish analyse les parties… cela peut prendre quelques minutes."):
                    reviewed, cp_losses, blunders = engine_review(games, username, engine_path, depth, engine_count)
                st.session_state.engine_result = (reviewed, cp_losses, blunders)
            except (OSError, RuntimeError, chess.engine.EngineError) as exc:
                st.error(f"Stockfish n’a pas pu démarrer : {exc}")
        if "engine_result" in st.session_state:
            reviewed, cp_losses, blunders = st.session_state.engine_result
            st.write(f"{reviewed} positions examinées · perte moyenne estimée sur tes coups : {sum(cp_losses) / max(len(cp_losses), 1) / 100:.2f} pions")
            st.caption("Repérage indicatif : une perte d’au moins 2,5 pions est listée. La profondeur choisie et les positions tactiques influencent les estimations.")
            if blunders:
                st.markdown("**Rejoue tes erreurs** — avant de regarder la solution, cherche un meilleur coup dans chaque position.")
                for index, mistake in enumerate(blunders, start=1):
                    with st.expander(f"Position {index} · {mistake['Date']} · coup {mistake['Coup joué']} · perte {mistake['Perte estimée']}"):
                        render_chessboard(chess.Board(mistake["FEN"]), size=420)
                        answer = st.text_input("Quel coup choisirais-tu ? (notation SAN)", key=f"answer_{index}", placeholder="ex. Nf3")
                        if st.button("Vérifier mon coup", key=f"check_{index}") and answer.strip():
                            try:
                                selected_move = chess.Board(mistake["FEN"]).parse_san(answer.strip())
                                best_move = chess.Board(mistake["FEN"]).parse_san(mistake["Meilleur coup moteur"])
                                st.session_state[f"answer_result_{index}"] = selected_move == best_move
                            except ValueError:
                                st.session_state[f"answer_result_{index}"] = False
                        if f"answer_result_{index}" in st.session_state:
                            if st.session_state[f"answer_result_{index}"]:
                                st.success("Exact, tu as trouvé le meilleur coup du moteur !")
                            else:
                                st.info("Ce n’est pas le meilleur coup moteur. Tu peux regarder la solution ci-dessous.")
                        if st.button("Afficher le meilleur coup", key=f"solution_{index}"):
                            st.session_state[f"show_solution_{index}"] = True
                        if st.session_state.get(f"show_solution_{index}"):
                            st.success(f"Le moteur recommande **{mistake['Meilleur coup moteur']}**. Ton coup joué était {mistake['Coup joué'].split('...', 1)[-1].split('.', 1)[-1]}.")
                st.markdown("**Coups repérés par le moteur**")
                st.dataframe(pd.DataFrame(blunders).drop(columns="FEN"), use_container_width=True, hide_index=True)
            else:
                st.success("Aucun coup au-dessus du seuil choisi dans cet échantillon.")
    else:
        st.caption("Pour repérer les erreurs coup par coup, renseigne le chemin d’un exécutable Stockfish dans la barre latérale.")

    st.subheader("Parties récentes")
    st.dataframe(df.head(50), use_container_width=True, hide_index=True)

st.caption("Les données viennent de l’API publique Chess.com. Les statistiques sont descriptives : elles indiquent des tendances, pas une cause certaine.")
