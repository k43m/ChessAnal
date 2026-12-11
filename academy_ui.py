"""Interactive < 1400 ELO Academy UI for Streamlit: 5s Blunder Check, Save the Furniture,
Blind Eval, Schoolyard Traps, Survival Endgames, Thematic Puzzles + CCT Checklist."""

from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

import chess
import streamlit as st

ACADEMY_PATH = Path(__file__).parent / "mobile" / "academy_content.json"
PIECES_DIR = Path(__file__).parent / "mobile" / "pieces" / "wood"
LOGO_PATH = Path(__file__).parent / "mobile" / "logo.png"
COACH_PATH = Path(__file__).parent / "mobile" / "coach_nutty.png"
THEME_TOKENS_PATH = Path(__file__).parent / "src" / "theme" / "tokens.css"


def _load_theme_host_css() -> str:
    if not THEME_TOKENS_PATH.is_file():
        return ""
    return THEME_TOKENS_PATH.read_text(encoding="utf-8").replace(":root {", ":host {", 1)


@st.cache_data(show_spinner=False)
def load_academy_content() -> dict[str, Any]:
    return json.loads(ACADEMY_PATH.read_text(encoding="utf-8"))


@st.cache_data(show_spinner=False)
def _load_piece_uris() -> dict[str, str]:
    uris: dict[str, str] = {}
    for code in ["wk", "wq", "wr", "wb", "wn", "wp", "bk", "bq", "br", "bb", "bn", "bp"]:
        p = PIECES_DIR / f"{code}.png"
        if p.is_file():
            uris[code] = "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode("ascii")
    return uris


@st.cache_data(show_spinner=False)
def _load_coach_uri() -> str:
    target = COACH_PATH if COACH_PATH.is_file() else LOGO_PATH
    if not target.is_file():
        return ""
    return "data:image/png;base64," + base64.b64encode(target.read_bytes()).decode("ascii")


# ---------------------------------------------------------------------------
# 5-Second Timed Blunder Check (CCv2 Component — 60fps JS timer, zero lag)
# ---------------------------------------------------------------------------

_BLUNDER_CHECK_HTML = '<div id="bc-root" class="bc-shell"></div>'

_BLUNDER_CHECK_CSS = _load_theme_host_css() + """
:host { display: block; font-family: var(--cn-font-body); }
* { box-sizing: border-box; }
button:focus-visible { outline: 2px solid var(--cn-border-focus); outline-offset: 2px; }
.bc-shell {
  background: var(--cn-bg-surface);
  border: 1px solid var(--cn-border-default);
  border-radius: var(--cn-radius-lg);
  padding: var(--cn-space-5);
  color: var(--cn-text-primary);
  box-shadow: var(--cn-shadow-card);
}
.bc-top { display: flex; align-items: center; justify-content: space-between; gap: var(--cn-space-3); flex-wrap: wrap; margin-bottom: var(--cn-space-3); }
.bc-mascot { display: flex; align-items: center; gap: 10px; }
.bc-mascot img {
  width: 48px;
  height: 48px;
  border-radius: var(--cn-radius-md);
  border: 2px solid var(--cn-acorn-500);
  background: var(--cn-bg-surface-elevated);
  object-fit: cover;
  transition: border-color var(--cn-dur-fast) var(--cn-ease-standard), box-shadow var(--cn-dur-fast) var(--cn-ease-standard);
}
.bc-mascot img[data-mascot-state="happy"] { border-color: var(--cn-mascot-happy-ring); background: var(--cn-mascot-happy-bg); box-shadow: 0 0 18px var(--cn-mascot-happy-glow); }
.bc-mascot img[data-mascot-state="shocked"] { border-color: var(--cn-mascot-shocked-ring); background: var(--cn-mascot-shocked-bg); box-shadow: 0 0 18px var(--cn-mascot-shocked-glow); }
.bc-mascot img[data-mascot-state="thinking"] { border-color: var(--cn-mascot-thinking-ring); background: var(--cn-mascot-thinking-bg); box-shadow: 0 0 18px var(--cn-mascot-thinking-glow); }
.bc-title { margin: 0; font-family: var(--cn-font-display); font-size: var(--cn-text-lg); font-weight: 700; color: var(--cn-text-primary); }
.bc-sub { margin: 2px 0 0; font-size: var(--cn-text-xs); color: var(--cn-text-muted); }
.bc-stats { display: flex; gap: var(--cn-space-2); }
.bc-pill { padding: 5px 11px; border-radius: var(--cn-radius-pill); background: var(--cn-bg-surface-teal); border: 1px solid var(--cn-border-teal); font-family: var(--cn-font-mono); font-size: var(--cn-text-xs); font-weight: 700; color: var(--cn-text-teal); }
.bc-timer-track { height: 9px; border-radius: var(--cn-radius-pill); background: var(--cn-bg-canvas); border: 1px solid var(--cn-border-default); overflow: hidden; margin-bottom: var(--cn-space-3); }
.bc-timer-fill { height: 100%; width: 100%; border-radius: var(--cn-radius-pill); background: linear-gradient(90deg, var(--cn-forest-400), var(--cn-teal-400), var(--cn-acorn-500)); transition: width 60ms linear; }
.bc-timer-fill.is-urgent { background: linear-gradient(90deg, var(--cn-danger), var(--cn-squirrel-400)); }
.bc-grid { display: grid; grid-template-columns: minmax(0, 420px) minmax(0, 1fr); gap: 18px; align-items: start; }
@media (max-width: 720px) { .bc-grid { grid-template-columns: 1fr; } }
.bc-board { width: 100%; aspect-ratio: 1; display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); border-radius: var(--cn-radius-sm); overflow: hidden; border: 3px solid var(--cn-board-frame); box-shadow: var(--cn-shadow-card); user-select: none; }
.bc-sq { position: relative; border: 0; padding: 0; display: grid; place-items: center; cursor: pointer; }
.bc-sq.light { background: var(--cn-board-light); }
.bc-sq.dark { background: var(--cn-board-dark); }
.bc-sq.last { box-shadow: inset 0 0 0 999px var(--cn-square-last-to); }
.bc-sq.hit { box-shadow: inset 0 0 0 5px var(--cn-success); background-image: radial-gradient(circle, var(--cn-square-best) 0 100%); }
.bc-sq.miss { box-shadow: inset 0 0 0 5px var(--cn-danger); background-image: radial-gradient(circle, var(--cn-square-blunder) 0 100%); }
.bc-sq.target-reveal { box-shadow: inset 0 0 0 5px var(--cn-acorn-500); background-image: radial-gradient(circle, var(--cn-square-selected) 0 100%); }
.bc-sq img { width: 88%; height: 88%; object-fit: contain; pointer-events: none; filter: drop-shadow(0 2px 1px rgba(0, 0, 0, 0.5)); }
.bc-coord { position: absolute; font: 700 10px/1 var(--cn-font-mono); pointer-events: none; }
.bc-coord.r { top: 2px; left: 3px; }
.bc-coord.f { bottom: 2px; right: 3px; }
.bc-coord.on-d { color: var(--cn-board-coord-dark); }
.bc-coord.on-l { color: var(--cn-board-coord-light); }
.bc-side { display: flex; flex-direction: column; gap: var(--cn-space-3); }
.bc-prompt { padding: 13px 14px; border-radius: var(--cn-radius-md); background: var(--cn-bg-surface-elevated); border: 1px solid var(--cn-border-default); font-size: var(--cn-text-sm); font-weight: 700; color: var(--cn-text-primary); line-height: 1.5; }
.bc-prompt.is-ok { border-color: var(--cn-success); background: var(--cn-success-soft); color: var(--cn-forest-100); }
.bc-prompt.is-bad { border-color: var(--cn-danger); background: var(--cn-danger-soft); color: var(--cn-danger-light); }
.bc-btn { min-height: var(--cn-touch-comfort); border: 0; border-radius: var(--cn-radius-md); padding: 11px 16px; font-family: inherit; font-size: var(--cn-text-sm); font-weight: 800; cursor: pointer; background: var(--cn-action-primary-bg); color: var(--cn-action-primary-text); box-shadow: var(--cn-shadow-tactile-primary); transition: transform var(--cn-dur-instant) var(--cn-ease-snap), background-color var(--cn-dur-fast) var(--cn-ease-standard); }
.bc-btn:hover { background: var(--cn-action-primary-hover); }
.bc-btn:active { transform: translateY(2px); }
"""

_BLUNDER_CHECK_JS = """
function parseFen(fen) {
  const rows = fen.split(" ")[0].split("/");
  const pieces = {};
  rows.forEach((row, ri) => {
    let f = 0;
    for (const ch of row) {
      if (/\\d/.test(ch)) f += Number(ch);
      else { pieces[`${String.fromCharCode(97 + f)}${8 - ri}`] = ch; f++; }
    }
  });
  return pieces;
}

export default function (component) {
  const { data, parentElement } = component;
  const root = parentElement.querySelector("#bc-root");
  if (!root || !data || !data.items?.length) return;

  const items = data.items;
  const pieceUris = data.pieceUris || {};
  const logoUri = data.logoUri || "";
  let idx = 0, score = 0, streak = 0, state = "ready", clickedSq = null, elapsedMs = 0, timerId = null, startTs = 0;

  function clearTimer() { if (timerId) { window.clearInterval(timerId); timerId = null; } }

  function startRound() {
    clearTimer();
    state = "playing";
    clickedSq = null;
    elapsedMs = 0;
    startTs = performance.now();
    render();
    timerId = window.setInterval(() => {
      elapsedMs = performance.now() - startTs;
      const pct = Math.max(0, 100 - (elapsedMs / 5000) * 100);
      const fill = root.querySelector(".bc-timer-fill");
      const secEl = root.querySelector("#bc-sec");
      if (fill) { fill.style.width = `${pct}%`; fill.classList.toggle("is-urgent", pct < 35); }
      if (secEl) secEl.textContent = `${Math.max(0, (5000 - elapsedMs) / 1000).toFixed(1)}s`;
      if (elapsedMs >= 5000) {
        clearTimer();
        state = "timeout";
        streak = 0;
        render();
      }
    }, 50);
  }

  function onSquareClick(sq) {
    if (state !== "playing") return;
    clearTimer();
    clickedSq = sq;
    const item = items[idx];
    if (item.target_squares.includes(sq)) {
      state = "hit";
      score += 1;
      streak += 1;
    } else {
      state = "miss";
      streak = 0;
    }
    render();
  }

  function render() {
    const item = items[idx];
    const pieces = parseFen(state === "ready" ? item.fen_before : item.fen);
    const lastSqs = state === "ready" ? [] : [item.opp_move_uci.slice(0, 2), item.opp_move_uci.slice(2, 4)];
    const files = item.color === "b" ? "hgfedcba" : "abcdefgh";
    const ranks = item.color === "b" ? "12345678" : "87654321";

    let boardHtml = "";
    for (const rank of ranks) {
      for (const file of files) {
        const sq = `${file}${rank}`;
        const isDark = ((file.charCodeAt(0) - 97 + Number(rank)) % 2) === 1;
        const cls = ["bc-sq", isDark ? "dark" : "light"];
        if (lastSqs.includes(sq)) cls.push("last");
        if (state === "hit" && sq === clickedSq) cls.push("hit");
        if (state === "miss" && sq === clickedSq) cls.push("miss");
        if ((state === "miss" || state === "timeout") && item.target_squares.includes(sq)) cls.push("target-reveal");
        const p = pieces[sq];
        let imgHtml = "";
        if (p) {
          const code = (p === p.toUpperCase() ? "w" : "b") + p.toLowerCase();
          if (pieceUris[code]) imgHtml = `<img src="${pieceUris[code]}" alt="">`;
        }
        const cCls = isDark ? "on-d" : "on-l";
        const rCoord = ((item.color === "w" && file === "a") || (item.color === "b" && file === "h")) ? `<span class="bc-coord r ${cCls}">${rank}</span>` : "";
        const fCoord = ((item.color === "w" && rank === "1") || (item.color === "b" && rank === "8")) ? `<span class="bc-coord f ${cCls}">${file}</span>` : "";
        boardHtml += `<button type="button" class="${cls.join(" ")}" data-sq="${sq}">${imgHtml}${rCoord}${fCoord}</button>`;
      }
    }

    let promptCls = "bc-prompt";
    let promptText = `<strong>Défi ${idx + 1}/${items.length} · ${item.title}</strong><br>Prêt ? L'adversaire va jouer un coup — tu auras <strong>5 secondes</strong> pour cliquer sur la menace !`;
    let btnHtml = `<button type="button" class="bc-btn" id="bc-action">▶ Lancer le chrono (5s)</button>`;

    if (state === "playing") {
      promptText = `<strong>Coup adverse : ${item.opp_move_san} !</strong><br>${item.prompt}`;
      btnHtml = "";
    } else if (state === "hit") {
      promptCls += " is-ok";
      promptText = `⚡ <strong>Réflexe éclair en ${(elapsedMs / 1000).toFixed(2)}s !</strong><br>${item.explanation}`;
      btnHtml = `<button type="button" class="bc-btn" id="bc-next">${idx + 1 < items.length ? "Défi suivant →" : "Recommencer la série ↻"}</button>`;
    } else if (state === "miss") {
      promptCls += " is-bad";
      promptText = `🐿️ <strong>CRACK ! Raté (${clickedSq}) !</strong> La cible était <strong>${item.target_squares.join(" / ")}</strong> (en doré).<br>${item.explanation}`;
      btnHtml = `<button type="button" class="bc-btn" id="bc-next">${idx + 1 < items.length ? "Défi suivant →" : "Recommencer la série ↻"}</button>`;
    } else if (state === "timeout") {
      promptCls += " is-bad";
      promptText = `⏱️ <strong>Temps écoulé !</strong> La cible était <strong>${item.target_squares.join(" / ")}</strong> (en doré).<br>${item.explanation}`;
      btnHtml = `<button type="button" class="bc-btn" id="bc-next">${idx + 1 < items.length ? "Défi suivant →" : "Recommencer la série ↻"}</button>`;
    }

    const timeText = state === "playing" ? `${Math.max(0, (5000 - elapsedMs) / 1000).toFixed(1)}s` : state === "ready" ? "5.0s" : state === "hit" ? `${(elapsedMs / 1000).toFixed(1)}s` : "0.0s";
    const barPct = state === "ready" ? 100 : state === "playing" ? Math.max(0, 100 - (elapsedMs / 5000) * 100) : state === "hit" ? Math.max(8, 100 - (elapsedMs / 5000) * 100) : 0;

    const mascotState = state === "hit" ? "happy" : (state === "miss" || state === "timeout") ? "shocked" : state === "playing" ? "thinking" : "idle";
    const mascotAnim = `cn-mascot-${mascotState}`;

    root.innerHTML = `
      <div class="bc-top">
        <div class="bc-mascot">
          ${logoUri ? `<img src="${logoUri}" alt="Master Nutty" class="${mascotAnim}" data-mascot-state="${mascotState}">` : ""}
          <div>
            <h4 class="bc-title">⚡ Réflexe Anti-Gaffe · Maître Noisette (5s)</h4>
            <p class="bc-sub">Gland Pion sort sa loupe : repère la pièce en prise ou le mat en moins de 5 secondes !</p>
          </div>
        </div>
        <div class="bc-stats">
          <span class="bc-pill">⏱️ <span id="bc-sec">${timeText}</span></span>
          <span class="bc-pill">🎯 ${score}/${items.length}</span>
          <span class="bc-pill">🔥 ${streak}</span>
        </div>
      </div>
      <div class="bc-timer-track"><div class="bc-timer-fill" style="width:${barPct}%"></div></div>
      <div class="bc-grid">
        <div class="bc-board">${boardHtml}</div>
        <div class="bc-side">
          <div class="${promptCls}">${promptText}</div>
          ${btnHtml}
        </div>
      </div>
    `;

    root.querySelectorAll("[data-sq]").forEach((el) => {
      el.addEventListener("click", () => onSquareClick(el.getAttribute("data-sq")));
    });
    const startBtn = root.querySelector("#bc-action");
    if (startBtn) startBtn.addEventListener("click", startRound);
    const nextBtn = root.querySelector("#bc-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (idx + 1 < items.length) idx += 1;
        else { idx = 0; score = 0; streak = 0; }
        startRound();
      });
    }
  }

  render();
  return () => clearTimer();
}
"""

_BLUNDER_CHECK_COMPONENT = st.components.v2.component(
    "chessnuts_blunder_check_5s",
    html=_BLUNDER_CHECK_HTML,
    css=_BLUNDER_CHECK_CSS,
    js=_BLUNDER_CHECK_JS,
    isolate_styles=True,
)


def _render_cct_checklist(prefix: str) -> None:
    """Interactive 'Don't Be a Slacker' C.C.T. (Checks, Captures, Threats) pre-move habit widget."""
    with st.container(border=True):
        st.markdown("**🔍 Check-up « Zéro Paresse » de Gland Pion (C.C.T.)**")
        st.caption("🥜 Gland Pion tapote sa loupe : « Attends ! Avant de bouger, as-tu vérifié ce que son Cavalier ou son Fou peut atteindre ? »")
        st.markdown(
            """
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:var(--cn-cct-check-bg, #381818);color:var(--cn-danger-light, #FF8585);border:1px solid var(--cn-cct-check, #E55353);">C · Checks</span>
              <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:var(--cn-cct-capture-bg, #362213);color:var(--cn-squirrel-300, #F4B684);border:1px solid var(--cn-cct-capture, #EA9354);">C · Captures</span>
              <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:var(--cn-cct-threat-bg, #103234);color:var(--cn-teal-300, #7ADCD9);border:1px solid var(--cn-cct-threat, #4AC3C0);">T · Threats</span>
            </div>
            """,
            unsafe_allow_html=True,
        )
        c1, c2, c3 = st.columns(3)
        c1.checkbox("🔴 C · Échecs", key=f"cct_c_{prefix}")
        c2.checkbox("🟠 C · Prises", key=f"cct_cap_{prefix}")
        c3.checkbox("🟦 T · Menaces", key=f"cct_t_{prefix}")


def _render_puzzle_runner(
    puzzles: list[dict[str, Any]],
    *,
    state_prefix: str,
    interactive_chessboard_fn: Any,
    show_cct: bool = True,
    on_solved_fn: Any = None,
) -> None:
    if not puzzles:
        st.info("Aucun exercice dans cette catégorie.")
        return

    idx_key = f"{state_prefix}_idx"
    ply_key = f"{state_prefix}_ply"
    seq_key = f"{state_prefix}_seq"
    fb_key = f"{state_prefix}_fb"
    hint_key = f"{state_prefix}_hint"
    wrong_key = f"{state_prefix}_wrong"
    anim_key = f"{state_prefix}_anim"
    anim_id_key = f"{state_prefix}_anim_id"

    idx = int(st.session_state.get(idx_key, 0)) % len(puzzles)
    puzzle = puzzles[idx]
    ply = int(st.session_state.get(ply_key, 0))

    # Build current board by pushing solution[:ply]
    board = chess.Board(puzzle["fen"])
    last_move = None
    for uci in puzzle["solution"][:ply]:
        board.push(chess.Move.from_uci(uci))
        last_move = uci

    solved = ply >= len(puzzle["solution"])
    user_color = chess.WHITE if puzzle["color"] == "w" else chess.BLACK

    col_board, col_info = st.columns([1.15, 1])
    with col_board:
        move_uci, seq = interactive_chessboard_fn(
            board,
            flipped=(user_color == chess.BLACK),
            key=f"board_{state_prefix}_{puzzle['id']}",
            last_move=last_move,
            hint_move=st.session_state.get(hint_key),
            wrong_move=st.session_state.get(wrong_key),
            animation_moves=st.session_state.get(anim_key, []),
            animation_id=st.session_state.get(anim_id_key, 0),
        )

    with col_info:
        st.markdown(f"### {idx + 1}/{len(puzzles)} · {puzzle['title']}")
        st.caption(
            f"Tu joues les **{'Blancs' if user_color == chess.WHITE else 'Noirs'}** · "
            f"Indice CCT : **{puzzle.get('cct', 'Tactique')}**"
        )
        if puzzle.get("intro"):
            st.info(puzzle["intro"])

        if show_cct and not solved:
            _render_cct_checklist(f"{state_prefix}_{puzzle['id']}_{ply}")

        fb = st.session_state.get(fb_key)
        if solved:
            st.success(f"Bravo ! {puzzle['explanation']}")
        elif fb:
            if fb["type"] == "error":
                st.error(fb["message"])
            else:
                st.info(fb["message"])

        b1, b2, b3 = st.columns(3)
        with b1:
            if not solved and st.button("Indice", key=f"btn_hint_{state_prefix}", width="stretch"):
                expected_uci = puzzle["solution"][ply]
                st.session_state[hint_key] = expected_uci
                st.session_state[fb_key] = {
                    "type": "info",
                    "message": puzzle.get("hint") or f"Regarde le coup **{puzzle['solution_san'][ply]}** (`{expected_uci[:2]} → {expected_uci[2:4]}`).",
                }
                st.rerun(scope="fragment")
        with b2:
            if st.button("Précédent", key=f"btn_prev_{state_prefix}", width="stretch"):
                st.session_state[idx_key] = (idx - 1) % len(puzzles)
                st.session_state[ply_key] = 0
                st.session_state[fb_key] = None
                st.session_state[hint_key] = None
                st.session_state[wrong_key] = None
                st.rerun(scope="fragment")
        with b3:
            if st.button("Suivant →", type="primary" if solved else "secondary", key=f"btn_next_{state_prefix}", width="stretch"):
                st.session_state[idx_key] = (idx + 1) % len(puzzles)
                st.session_state[ply_key] = 0
                st.session_state[fb_key] = None
                st.session_state[hint_key] = None
                st.session_state[wrong_key] = None
                st.rerun(scope="fragment")

    if not solved and move_uci and seq != st.session_state.get(seq_key) and move_uci in {m.uci() for m in board.legal_moves}:
        st.session_state[seq_key] = seq
        expected_uci = puzzle["solution"][ply]
        user_move = chess.Move.from_uci(move_uci)
        test_board = board.copy()
        test_board.push(user_move)
        # Accept exact solution OR an alternate immediate checkmate!
        if move_uci == expected_uci or test_board.is_checkmate():
            next_ply = len(puzzle["solution"]) if test_board.is_checkmate() else ply + 1
            anim_moves = [move_uci]
            if next_ply < len(puzzle["solution"]):
                anim_moves.append(puzzle["solution"][next_ply])
                next_ply += 1
            st.session_state[ply_key] = next_ply
            st.session_state[hint_key] = None
            st.session_state[wrong_key] = None
            st.session_state[anim_key] = anim_moves
            st.session_state[anim_id_key] = int(st.session_state.get(anim_id_key, 0)) + 1
            if next_ply >= len(puzzle["solution"]):
                st.session_state[fb_key] = None
                if on_solved_fn and not st.session_state.get(f"{state_prefix}_credited_{puzzle['id']}"):
                    st.session_state[f"{state_prefix}_credited_{puzzle['id']}"] = True
                    on_solved_fn("puzzle_solved", 1)
            else:
                st.session_state[fb_key] = {"type": "info", "message": "Bien vu ! Continue la séquence…"}
            st.rerun(scope="fragment")
        else:
            st.session_state[hint_key] = expected_uci
            st.session_state[wrong_key] = move_uci
            st.session_state[fb_key] = {
                "type": "error",
                "message": (
                    f"🐿️ Maître Noisette : « **{board.san(user_move)}** n'est pas le coup gagnant ! "
                    f"Essaie **{puzzle['solution_san'][ply]}** (`{expected_uci[:2]} → {expected_uci[2:4]}`). »"
                ),
            }
            st.rerun(scope="fragment")


def render_academy_ui(interactive_chessboard_fn: Any, *, on_event_fn: Any = None) -> None:
    """Render the complete ChessNuts < 1400 ELO Academy tab in Streamlit."""
    content = load_academy_content()

    # Duo banner (Coach Squirrel + Acorn Pawn)
    col_img, col_txt = st.columns([0.14, 0.86])
    with col_img:
        avatar = COACH_PATH if COACH_PATH.is_file() else LOGO_PATH
        if avatar.is_file():
            st.image(str(avatar), width=76)
    with col_txt:
        st.markdown("### 🐿️ Académie de Maître Noisette & Gland Pion (< 1400 ELO)")
        st.caption(
            "« Tu as calculé ça, ou tu as juste cliqué en priant ? On va voir ! » — "
            "Leçons Format Noisette (< 3 min), Réflexe 5s, Survie Écureuil anti-pièges, Sauve les meubles, Éval à l'aveugle, Finales & Puzzles C.C.T."
        )

    module = st.segmented_control(
        "Module d'entraînement",
        options=[
            "⚡ Réflexe 5s",
            "🌰 Leçons <3 min",
            "🐿️ Survie Écureuil",
            "🛟 Sauve les meubles",
            "🙈 Éval à l'aveugle",
            "🏁 Finales de survie",
            "🧩 Puzzles par thème",
        ],
        default="⚡ Réflexe 5s",
        key="academy_module_choice",
        label_visibility="collapsed",
    )

    if module == "⚡ Réflexe 5s":
        _BLUNDER_CHECK_COMPONENT(
            data={
                "items": content["blunder_check"],
                "pieceUris": _load_piece_uris(),
                "logoUri": _load_coach_uri(),
            },
            key="academy_blunder_check_widget",
        )

    elif module == "🌰 Leçons <3 min":
        st.caption("Zéro variante de 20 coups à apprendre par cœur : 3 cartes ultra-courtes (< 3 min) pour franchir le cap des 1400 ELO.")
        lessons = content.get("nut_lessons") or []
        for les in lessons:
            with st.container(border=True):
                st.markdown(f"#### {les['icon']} Leçon {les['number']} · {les['title']}  ·  `{les['duration']}`")
                st.caption(les["subtitle"])
                st.info(les["coach_quote"])
                for bullet in les.get("takeaways", []):
                    st.markdown(f"- {bullet}")
                if les.get("cta_module") in ("tactics", "endgames"):
                    target_mod = "🧩 Puzzles par thème" if les["cta_module"] == "tactics" else "🏁 Finales de survie"
                    if st.button(les["cta_label"], key=f"nut_les_cta_{les['id']}", type="primary"):
                        st.session_state["academy_module_choice"] = target_mod
                        st.rerun(scope="fragment")

    elif module == "🛟 Sauve les meubles":
        st.caption("Position désespérée ? Ne clique JAMAIS sur Abandonner avant d'avoir cherché le pat, l'échec du couloir ou la contre-menace !")
        _render_puzzle_runner(
            content["save_furniture"],
            state_prefix="acad_sf",
            interactive_chessboard_fn=interactive_chessboard_fn,
            show_cct=True,
            on_solved_fn=on_event_fn,
        )

    elif module == "🙈 Éval à l'aveugle":
        items = content["blind_eval"]
        idx = int(st.session_state.get("acad_be_idx", 0)) % len(items)
        item = items[idx]
        board = chess.Board(item["fen"])
        col_b, col_q = st.columns([1.15, 1])
        with col_b:
            interactive_chessboard_fn(
                board,
                flipped=(item["color"] == "b"),
                key=f"acad_be_board_{item['id']}",
            )
        with col_q:
            st.markdown(f"### {idx + 1}/{len(items)} · {item['title']}")
            st.caption("Pas de barre d'évaluation ! Devine qui gagne et pourquoi avant le verdict de Maître Noisette.")
            winner_map = {"Les Blancs gagnent": "white", "Position équilibrée": "equal", "Les Noirs gagnent": "black"}
            reason_map = {
                "Avantage matériel": "material",
                "Roi exposé / fourchette": "king_safety",
                "Pièce non défendue": "trapped_or_hanging",
                "Pion passé décisif": "passed_pawn",
                "Position saine et équilibrée": "balanced",
            }
            guess_w = st.radio("1. Qui a l'avantage ?", list(winner_map), key=f"be_w_{item['id']}")
            guess_r = st.radio("2. Pourquoi ?", list(reason_map), key=f"be_r_{item['id']}")

            rev_key = f"be_rev_{item['id']}"
            c1, c2 = st.columns(2)
            with c1:
                if st.button("Vérifier mon jugement", type="primary", key=f"be_check_{item['id']}", width="stretch"):
                    st.session_state[rev_key] = True
            with c2:
                if st.button("Position suivante →", key=f"be_next_{item['id']}", width="stretch"):
                    st.session_state["acad_be_idx"] = (idx + 1) % len(items)
                    st.rerun(scope="fragment")

            if st.session_state.get(rev_key):
                w_ok = winner_map[guess_w] == item["winner"]
                r_ok = reason_map[guess_r] == item["reason"]
                if w_ok and r_ok:
                    if on_event_fn and not st.session_state.get(f"be_credited_{item['id']}"):
                        st.session_state[f"be_credited_{item['id']}"] = True
                        on_event_fn("piece_saved", 1)
                    st.success(f"🌰 **Gland d'Or !** {item['explanation']}")
                elif w_ok:
                    st.info(f"Bon camp ! Pour la raison exacte : {item['explanation']}")
                else:
                    st.warning(f"🐿️ Maître Noisette : « Pas tout à fait ! {item['explanation']} »")

    elif module == "🐿️ Survie Écureuil":
        st.caption("Maître Noisette te lance les pièges les plus vicieux sous 1400 ELO (Coup du Berger, Fried Liver, Gambit Stafford, 2.Dh5…). Ta mission : survivre !")
        traps = content["schoolyard_traps"]
        trap_names = {f"{t['title']} ({t['badge']})": t for t in traps}
        chosen_label = st.selectbox("Choisis un piège à démonter", list(trap_names), key="acad_trap_select")
        trap = trap_names[chosen_label]

        with st.container(border=True):
            st.markdown(f"**📚 Théorie express (1 min) — {trap['title']}**")
            st.write(trap["express_idea"])

        ply_key = f"acad_trap_ply_{trap['id']}"
        seq_key = f"acad_trap_seq_{trap['id']}"
        hint_key = f"acad_trap_hint_{trap['id']}"
        wrong_key = f"acad_trap_wrong_{trap['id']}"
        fb_key = f"acad_trap_fb_{trap['id']}"

        user_color = chess.WHITE if trap["color"] == "w" else chess.BLACK
        default_ply = 1 if user_color == chess.BLACK else 0
        ply = int(st.session_state.get(ply_key, default_ply))

        board = chess.Board()
        last_move = None
        for uci in trap["moves"][:ply]:
            board.push(chess.Move.from_uci(uci))
            last_move = uci
        done = ply >= len(trap["moves"])

        col_b, col_i = st.columns([1.15, 1])
        with col_b:
            move_uci, seq = interactive_chessboard_fn(
                board,
                flipped=(user_color == chess.BLACK),
                key=f"acad_trap_board_{trap['id']}",
                last_move=last_move,
                hint_move=st.session_state.get(hint_key),
                wrong_move=st.session_state.get(wrong_key),
            )
        with col_i:
            st.markdown(f"**Tu joues les {'Blancs' if user_color == chess.WHITE else 'Noirs'}** · Coup {ply}/{len(trap['moves'])}")
            if done:
                st.success("Piège neutralisé ! Tu ne te feras plus jamais avoir en partie.")
            else:
                fb = st.session_state.get(fb_key)
                if fb:
                    if fb["type"] == "error":
                        st.error(fb["message"])
                    else:
                        st.success(fb["message"])
                else:
                    st.info("Joue la parade anti-piège directement sur l'échiquier !")
            c1, c2 = st.columns(2)
            with c1:
                if not done and st.button("Voir la parade", key=f"trap_hint_btn_{trap['id']}", width="stretch"):
                    exp = trap["moves"][ply]
                    st.session_state[hint_key] = exp
                    st.session_state[fb_key] = {"type": "info", "message": f"Parade : **{trap['moves_san'][ply]}** — {trap['notes'].get(str(ply), '')}"}
                    st.rerun(scope="fragment")
            with c2:
                if st.button("Recommencer", key=f"trap_rst_{trap['id']}", width="stretch"):
                    st.session_state[ply_key] = default_ply
                    st.session_state[hint_key] = None
                    st.session_state[wrong_key] = None
                    st.session_state[fb_key] = None
                    st.rerun(scope="fragment")

        if not done and move_uci and seq != st.session_state.get(seq_key) and move_uci in {m.uci() for m in board.legal_moves}:
            st.session_state[seq_key] = seq
            exp = trap["moves"][ply]
            if move_uci == exp:
                note = trap["notes"].get(str(ply), "Excellent coup !")
                next_ply = ply + 1
                if next_ply < len(trap["moves"]):
                    next_ply += 1
                st.session_state[ply_key] = next_ply
                st.session_state[hint_key] = None
                st.session_state[wrong_key] = None
                st.session_state[fb_key] = {"type": "success", "message": f"Parfait (**{trap['moves_san'][ply]}**) ! {note}"}
                if next_ply >= len(trap["moves"]) and on_event_fn and not st.session_state.get(f"trap_credited_{trap['id']}"):
                    st.session_state[f"trap_credited_{trap['id']}"] = True
                    on_event_fn("opening_or_trap", 1)
                st.rerun(scope="fragment")
            else:
                st.session_state[hint_key] = exp
                st.session_state[wrong_key] = move_uci
                st.session_state[fb_key] = {
                    "type": "error",
                    "message": f"Attention au piège ! Le coup juste était **{trap['moves_san'][ply]}** (`{exp[:2]} → {exp[2:4]}`). {trap['notes'].get(str(ply), '')}",
                }
                st.rerun(scope="fragment")

    elif module == "🏁 Finales de survie":
        st.caption("Les 4 finales vitales pour ne plus jamais gâcher une partie gagnée : Escalier à 2 Tours, Mat de la Dame sans pat, Règle du carré et Opposition.")
        _render_puzzle_runner(
            content["endgames"],
            state_prefix="acad_eg",
            interactive_chessboard_fn=interactive_chessboard_fn,
            show_cct=True,
            on_solved_fn=on_event_fn,
        )

    elif module == "🧩 Puzzles par thème":
        themes = content["tactical_themes"]
        theme_labels = {f"{t['icon']} {t['label']}": t for t in themes}
        chosen_t = st.segmented_control(
            "Motif tactique",
            options=list(theme_labels),
            default=list(theme_labels)[0],
            key="acad_tactic_theme",
        )
        theme_obj = theme_labels[chosen_t or list(theme_labels)[0]]
        st.caption(f"**{theme_obj['icon']} {theme_obj['label']}** — {theme_obj['desc']}")
        filtered = [p for p in content["tactical_puzzles"] if p["theme"] == theme_obj["id"]]
        _render_puzzle_runner(
            filtered,
            state_prefix=f"acad_tac_{theme_obj['id']}",
            interactive_chessboard_fn=interactive_chessboard_fn,
            show_cct=True,
            on_solved_fn=on_event_fn,
        )
