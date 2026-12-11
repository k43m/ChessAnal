import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
import { mascotStates } from "./theme/index.js";

const MODULES = [
  { id: "blunder_check", label: "⚡ Réflexe 5s" },
  { id: "nut_lessons", label: "🌰 Leçons" },
  { id: "schoolyard_traps", label: "🐿️ Survie" },
  { id: "save_furniture", label: "🛟 Sauve" },
  { id: "blind_eval", label: "🙈 Aveugle" },
  { id: "endgames", label: "🏁 Finales" },
  { id: "tactical_puzzles", label: "🧩 Puzzles" },
];

function esc(v) {
  return String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function parseFenPieces(fen) {
  const rows = fen.split(" ")[0].split("/");
  const out = {};
  rows.forEach((row, ri) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else { out[`${String.fromCharCode(97 + f)}${8 - ri}`] = ch; f++; }
    }
  });
  return out;
}

export function createAcademyController(rootEl) {
  let content = null;
  let activeModule = "blunder_check";

  // 5s Blunder Check state
  let bcIdx = 0, bcScore = 0, bcStreak = 0, bcState = "ready", bcClicked = null, bcElapsed = 0, bcTimer = null, bcStart = 0;
  // Blind Eval state
  let beIdx = 0, beWinner = "white", beReason = "material", beRevealed = false;
  // Traps state
  let trapIdx = 0, trapPly = 1, trapHint = null, trapWrong = null, trapMsg = "", trapKind = "";
  // Tactical theme filter
  let activeTheme = "pin";
  // Generic puzzle runner state per mode
  const pState = {
    save_furniture: { idx: 0, ply: 0, sel: null, hint: null, wrong: null, msg: "", kind: "", cct: [false, false, false] },
    endgames: { idx: 0, ply: 0, sel: null, hint: null, wrong: null, msg: "", kind: "", cct: [false, false, false] },
    tactical_puzzles: { idx: 0, ply: 0, sel: null, hint: null, wrong: null, msg: "", kind: "", cct: [false, false, false] },
  };
  let trapSel = null;

  function stopBcTimer() {
    if (bcTimer) { window.clearInterval(bcTimer); bcTimer = null; }
  }

  function renderBoardHtml(fen, orientation, opts = {}) {
    const pieces = parseFenPieces(fen);
    const files = orientation === "b" ? "hgfedcba" : "abcdefgh";
    const ranks = orientation === "b" ? "12345678" : "87654321";
    const lastSqs = opts.lastMove ? [opts.lastMove.slice(0, 2), opts.lastMove.slice(2, 4)] : [];
    const hintFrom = opts.hintMove ? opts.hintMove.slice(0, 2) : null;
    const hintTo = opts.hintMove ? opts.hintMove.slice(2, 4) : null;
    const wrongTo = opts.wrongMove ? opts.wrongMove.slice(2, 4) : null;
    const targets = new Set(opts.targets || []);
    const reveals = new Set(opts.revealSquares || []);

    let html = "";
    for (const rank of ranks) {
      for (const file of files) {
        const sq = `${file}${rank}`;
        const isDark = ((file.charCodeAt(0) - 97 + Number(rank)) % 2) === 1;
        const cls = ["ac-sq", isDark ? "dark" : "light"];
        if (lastSqs.includes(sq)) cls.push("last");
        if (opts.selected === sq) cls.push("selected");
        if (targets.has(sq)) cls.push(pieces[sq] ? "capture" : "target");
        if (sq === hintFrom) cls.push("hint-from");
        if (sq === hintTo) cls.push("hint-to");
        if (sq === wrongTo) cls.push("wrong-to");
        if (opts.hitSquare === sq) cls.push("hit");
        if (opts.missSquare === sq) cls.push("miss");
        if (reveals.has(sq)) cls.push("reveal");
        const p = pieces[sq];
        let img = "";
        if (p) {
          const code = (p === p.toUpperCase() ? "w" : "b") + p.toLowerCase();
          img = `<img src="pieces/wood/${code}.png" alt="" draggable="false">`;
        }
        const tone = isDark ? "on-d" : "on-l";
        const rc = ((orientation !== "b" && file === "a") || (orientation === "b" && file === "h")) ? `<span class="ac-coord r ${tone}">${rank}</span>` : "";
        const fc = ((orientation !== "b" && rank === "1") || (orientation === "b" && rank === "8")) ? `<span class="ac-coord f ${tone}">${file}</span>` : "";
        html += `<button type="button" class="${cls.join(" ")}" data-ac-sq="${sq}">${img}${rc}${fc}</button>`;
      }
    }
    return `<div class="ac-board">${html}</div>`;
  }

  function startBcRound() {
    stopBcTimer();
    bcState = "playing";
    bcClicked = null;
    bcElapsed = 0;
    bcStart = performance.now();
    render();
    bcTimer = window.setInterval(() => {
      bcElapsed = performance.now() - bcStart;
      const pct = Math.max(0, 100 - (bcElapsed / 5000) * 100);
      const fill = rootEl.querySelector(".ac-timer-fill");
      const secEl = rootEl.querySelector("#ac-bc-sec");
      if (fill) { fill.style.width = `${pct}%`; fill.classList.toggle("is-urgent", pct < 35); }
      if (secEl) secEl.textContent = `${Math.max(0, (5000 - bcElapsed) / 1000).toFixed(1)}s`;
      if (bcElapsed >= 5000) {
        stopBcTimer();
        bcState = "timeout";
        bcStreak = 0;
        render();
      }
    }, 50);
  }

  function renderBlunderCheck() {
    const items = content.blunder_check;
    const item = items[bcIdx];
    const fen = bcState === "ready" ? item.fen_before : item.fen;
    const lastMove = bcState === "ready" ? null : item.opp_move_uci;
    const timeTxt = bcState === "ready" ? "5.0s" : bcState === "playing" ? `${Math.max(0, (5000 - bcElapsed) / 1000).toFixed(1)}s` : bcState === "hit" ? `${(bcElapsed / 1000).toFixed(1)}s` : "0.0s";
    const pct = bcState === "ready" ? 100 : bcState === "playing" ? Math.max(0, 100 - (bcElapsed / 5000) * 100) : bcState === "hit" ? Math.max(8, 100 - (bcElapsed / 5000) * 100) : 0;

    let statusCls = "ac-box";
    let statusHtml = `<strong>Défi ${bcIdx + 1}/${items.length} · ${esc(item.title)}</strong><br>L'adversaire va jouer : tu auras <strong>5 secondes</strong> pour toucher la menace !`;
    let btnHtml = `<button type="button" class="primary ac-btn" id="ac-bc-start">▶ Lancer le chrono (5s)</button>`;
    if (bcState === "playing") {
      statusHtml = `<strong>Coup adverse : ${esc(item.opp_move_san)} !</strong><br>${esc(item.prompt)}`;
      btnHtml = "";
    } else if (bcState === "hit") {
      statusCls += " is-ok";
      statusHtml = `⚡ <strong>Réflexe éclair en ${(bcElapsed / 1000).toFixed(2)}s !</strong><br>${esc(item.explanation)}`;
      btnHtml = `<button type="button" class="primary ac-btn" id="ac-bc-next">${bcIdx + 1 < items.length ? "Défi suivant →" : "Recommencer ↻"}</button>`;
    } else if (bcState === "miss" || bcState === "timeout") {
      statusCls += " is-bad";
      const head = bcState === "timeout" ? "⏱️ Temps écoulé !" : `🐿️ CRACK ! Raté (${esc(bcClicked)}) !`;
      statusHtml = `<strong>${head}</strong> Cible : <strong>${esc(item.target_squares.join(" / "))}</strong> (en doré).<br>${esc(item.explanation)}`;
      btnHtml = `<button type="button" class="primary ac-btn" id="ac-bc-next">${bcIdx + 1 < items.length ? "Défi suivant →" : "Recommencer ↻"}</button>`;
    }

    return `
      <div class="ac-stats-row">
        <span class="c-hud-chip">⏱️ <strong id="ac-bc-sec">${timeTxt}</strong></span>
        <span class="c-hud-chip">🎯 <strong>${bcScore}/${items.length}</strong></span>
        <span class="c-hud-chip">🔥 <strong>${bcStreak}</strong></span>
      </div>
      <div class="ac-timer-track"><div class="ac-timer-fill" style="width:${pct}%"></div></div>
      ${renderBoardHtml(fen, item.color, {
        lastMove,
        hitSquare: bcState === "hit" ? bcClicked : null,
        missSquare: bcState === "miss" ? bcClicked : null,
        revealSquares: (bcState === "miss" || bcState === "timeout") ? item.target_squares : [],
      })}
      <div class="${statusCls}">${statusHtml}</div>
      ${btnHtml}
    `;
  }

  function renderBlindEval() {
    const items = content.blind_eval;
    const item = items[beIdx];
    const wOpts = [["white", "Blancs gagnent"], ["equal", "Équilibré"], ["black", "Noirs gagnent"]];
    const rOpts = [
      ["material", "Avantage matériel"],
      ["king_safety", "Roi exposé / fourchette"],
      ["trapped_or_hanging", "Pièce non défendue"],
      ["passed_pawn", "Pion passé décisif"],
      ["balanced", "Position équilibrée"],
    ];
    let verdictHtml = "";
    if (beRevealed) {
      const okW = beWinner === item.winner;
      const okR = beReason === item.reason;
      const cls = okW && okR ? "ac-box is-ok" : okW ? "ac-box" : "ac-box is-bad";
      const lead = okW && okR ? "🌰 Gland d'Or !" : okW ? "👍 Bon camp !" : "🐿️ Maître Noisette :";
      verdictHtml = `<div class="${cls}"><strong>${lead}</strong> ${esc(item.explanation)}</div>`;
    }
    return `
      <div class="ac-subhead"><strong>${beIdx + 1}/${items.length} · ${esc(item.title)}</strong></div>
      ${renderBoardHtml(item.fen, item.color, { revealSquares: beRevealed ? item.highlight_squares : [] })}
      <div class="ac-choice-group">
        <div class="ac-choice-label">1. Qui a l'avantage ?</div>
        <div class="ac-pills">${wOpts.map(([k, l]) => `<button type="button" class="ac-pill ${beWinner === k ? "is-on" : ""}" data-be-w="${k}">${l}</button>`).join("")}</div>
      </div>
      <div class="ac-choice-group">
        <div class="ac-choice-label">2. Pourquoi ?</div>
        <div class="ac-pills">${rOpts.map(([k, l]) => `<button type="button" class="ac-pill ${beReason === k ? "is-on" : ""}" data-be-r="${k}">${l}</button>`).join("")}</div>
      </div>
      ${verdictHtml}
      <div class="ac-btn-row">
        <button type="button" class="primary ac-btn" id="ac-be-check">Vérifier</button>
        <button type="button" class="secondary ac-btn" id="ac-be-next">Suivante →</button>
      </div>
    `;
  }

  function renderNutLessons() {
    const lessons = content.nut_lessons || [];
    return lessons
      .map((les) => `
        <div class="cn-lesson-card">
          <div class="cn-lesson-head">
            <strong>${les.icon} Leçon ${les.number} · ${esc(les.title)}</strong>
            <span class="c-hud-chip">${esc(les.duration)}</span>
          </div>
          <p class="small-note">${esc(les.subtitle)}</p>
          <div class="ac-box">${esc(les.coach_quote)}</div>
          <ul class="cn-lesson-list">${(les.takeaways || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          ${les.cta_module === "tactics" || les.cta_module === "endgames"
            ? `<button type="button" class="primary ac-btn" data-nut-jump="${les.cta_module === "tactics" ? "tactical_puzzles" : "endgames"}">${esc(les.cta_label)}</button>`
            : ""}
        </div>
      `)
      .join("");
  }

  function renderTraps() {
    const traps = content.schoolyard_traps;
    const trap = traps[trapIdx];
    const chess = new Chess();
    let lastMove = null;
    for (const uci of trap.moves.slice(0, trapPly)) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      lastMove = uci;
    }
    const done = trapPly >= trap.moves.length;
    const legalTargets = trapSel ? chess.moves({ verbose: true }).filter((m) => m.from === trapSel).map((m) => m.to) : [];
    return `
      <select id="ac-trap-sel" class="ac-select">${traps.map((t, i) => `<option value="${i}" ${i === trapIdx ? "selected" : ""}>${esc(t.title)} (${esc(t.badge)})</option>`).join("")}</select>
      <div class="ac-box"><strong>📚 Théorie express (1 min) :</strong> ${esc(trap.express_idea)}</div>
      ${renderBoardHtml(chess.fen(), trap.color, { lastMove, selected: trapSel, targets: legalTargets, hintMove: trapHint, wrongMove: trapWrong })}
      <div class="ac-box ${done ? "is-ok" : trapKind}">
        ${done ? "🎉 Piège neutralisé ! Tu ne tomberas plus jamais dedans." : esc(trapMsg || `À toi (${trap.color === "w" ? "Blancs" : "Noirs"}) : joue la parade anti-piège !`)}
      </div>
      <div class="ac-btn-row">
        ${done ? "" : `<button type="button" class="quiet ac-btn" id="ac-trap-hint">Voir la parade</button>`}
        <button type="button" class="secondary ac-btn" id="ac-trap-rst">Recommencer</button>
      </div>
    `;
  }

  function getPuzzleList(mode) {
    if (mode === "tactical_puzzles") return content.tactical_puzzles.filter((p) => p.theme === activeTheme);
    return content[mode] || [];
  }

  function renderPuzzleMode(mode) {
    const list = getPuzzleList(mode);
    const st = pState[mode];
    if (!list.length) return `<p class="small-note">Aucun exercice disponible.</p>`;
    st.idx = st.idx % list.length;
    const p = list[st.idx];
    const chess = new Chess(p.fen);
    let lastMove = null;
    for (const uci of p.solution.slice(0, st.ply)) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      lastMove = uci;
    }
    const solved = st.ply >= p.solution.length;
    const legalTargets = st.sel ? chess.moves({ verbose: true }).filter((m) => m.from === st.sel).map((m) => m.to) : [];

    const themeBar = mode === "tactical_puzzles"
      ? `<div class="ac-pills">${content.tactical_themes.map((t) => `<button type="button" class="ac-pill ${activeTheme === t.id ? "is-on" : ""}" data-ac-theme="${t.id}">${t.icon} ${esc(t.label)}</button>`).join("")}</div>`
      : "";

    const cctItems = [
      { label: "Échecs", cls: "ac-cct-check" },
      { label: "Prises", cls: "ac-cct-capture" },
      { label: "Menaces", cls: "ac-cct-threat" },
    ];
    const cctBar = !solved
      ? `<div class="ac-cct"><span>🔍 Zéro Paresse (C.C.T.) :</span>${cctItems.map((item, i) => `<label class="${item.cls}"><input type="checkbox" data-cct="${i}" ${st.cct[i] ? "checked" : ""}> ${item.label}</label>`).join("")}</div>`
      : "";

    return `
      ${themeBar}
      <div class="ac-subhead"><strong>${st.idx + 1}/${list.length} · ${esc(p.title)}</strong><span>${p.color === "w" ? "Blancs" : "Noirs"} · CCT : ${esc(p.cct)}</span></div>
      ${p.intro ? `<p class="small-note">${esc(p.intro)}</p>` : ""}
      ${cctBar}
      ${renderBoardHtml(chess.fen(), p.color, { lastMove, selected: st.sel, targets: legalTargets, hintMove: st.hint, wrongMove: st.wrong })}
      <div class="ac-box ${solved ? "is-ok" : st.kind}">
        ${solved ? `✅ ${esc(p.explanation)}` : esc(st.msg || "Trouve le meilleur coup sur l'échiquier.")}
      </div>
      <div class="ac-btn-row">
        ${solved ? "" : `<button type="button" class="quiet ac-btn" id="ac-puz-hint">Indice</button>`}
        <button type="button" class="secondary ac-btn" id="ac-puz-prev">← Préc.</button>
        <button type="button" class="${solved ? "primary" : "secondary"} ac-btn" id="ac-puz-next">Suivant →</button>
      </div>
    `;
  }

  function handlePuzzleSquare(mode, sq) {
    const list = getPuzzleList(mode);
    const st = pState[mode];
    const p = list[st.idx];
    if (!p || st.ply >= p.solution.length) return;
    const chess = new Chess(p.fen);
    for (const uci of p.solution.slice(0, st.ply)) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

    if (st.sel) {
      const candidates = chess.moves({ verbose: true }).filter((m) => m.from === st.sel && m.to === sq);
      if (candidates.length) {
        const chosen = candidates.find((m) => m.promotion === "q") || candidates[0];
        const uci = `${chosen.from}${chosen.to}${chosen.promotion || ""}`;
        const expected = p.solution[st.ply];
        const test = new Chess(chess.fen());
        test.move(chosen.san);
        st.sel = null;
        if (uci === expected || test.isCheckmate()) {
          st.ply = test.isCheckmate() ? p.solution.length : st.ply + 1;
          if (st.ply < p.solution.length) st.ply += 1;
          st.hint = null; st.wrong = null; st.cct = [false, false, false];
          st.msg = st.ply >= p.solution.length ? "" : "Bien vu ! Continue la séquence…";
          st.kind = "is-ok";
        } else {
          st.hint = expected; st.wrong = uci;
          st.msg = `🐿️ Maître Noisette : « ${chosen.san} n'est pas le coup gagnant ! Essaie ${p.solution_san[st.ply]} (${expected.slice(0, 2)} → ${expected.slice(2, 4)}). »`;
          st.kind = "is-bad";
        }
        render();
        return;
      }
      if (st.sel === sq) { st.sel = null; render(); return; }
    }
    const piece = chess.get(sq);
    if (piece && piece.color === chess.turn()) { st.sel = sq; render(); }
  }

  function handleTrapSquare(sq) {
    const trap = content.schoolyard_traps[trapIdx];
    if (trapPly >= trap.moves.length) return;
    const chess = new Chess();
    for (const uci of trap.moves.slice(0, trapPly)) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (trapSel) {
      const candidates = chess.moves({ verbose: true }).filter((m) => m.from === trapSel && m.to === sq);
      if (candidates.length) {
        const chosen = candidates.find((m) => m.promotion === "q") || candidates[0];
        const uci = `${chosen.from}${chosen.to}${chosen.promotion || ""}`;
        const expected = trap.moves[trapPly];
        trapSel = null;
        if (uci === expected) {
          trapMsg = `Parfait (${trap.moves_san[trapPly]}) ! ${trap.notes[String(trapPly)] || ""}`;
          trapKind = "is-ok";
          trapPly += 1;
          if (trapPly < trap.moves.length) trapPly += 1;
          trapHint = null; trapWrong = null;
        } else {
          trapHint = expected; trapWrong = uci;
          trapMsg = `Attention au piège ! La parade est ${trap.moves_san[trapPly]} (${expected.slice(0, 2)} → ${expected.slice(2, 4)}). ${trap.notes[String(trapPly)] || ""}`;
          trapKind = "is-bad";
        }
        render();
        return;
      }
      if (trapSel === sq) { trapSel = null; render(); return; }
    }
    const piece = chess.get(sq);
    if (piece && piece.color === chess.turn()) { trapSel = sq; render(); }
  }

  function resolveAcademyMascotState() {
    if (activeModule === "blunder_check") {
      if (bcState === "hit") return "happy";
      if (bcState === "miss" || bcState === "timeout") return "shocked";
      if (bcState === "playing") return "thinking";
      return "idle";
    }
    if (activeModule === "blind_eval") {
      if (!beRevealed) return "thinking";
      const item = content.blind_eval[beIdx];
      return beWinner === item.winner ? "happy" : "shocked";
    }
    if (activeModule === "schoolyard_traps") {
      const trap = content.schoolyard_traps[trapIdx];
      if (trap && trapPly >= trap.moves.length) return "happy";
      if (trapKind === "is-bad") return "shocked";
      if (trapKind === "is-ok") return "happy";
      return trapSel ? "thinking" : "idle";
    }
    if (activeModule === "nut_lessons") return "idle";
    const st = pState[activeModule];
    const list = getPuzzleList(activeModule);
    const p = list[st?.idx || 0];
    if (p && st && st.ply >= p.solution.length) return "happy";
    if (st?.kind === "is-bad") return "shocked";
    if (st?.kind === "is-ok") return "happy";
    return st?.sel ? "thinking" : "idle";
  }

  function render() {
    if (!rootEl || !content) return;
    const navHtml = MODULES.map((m) => `<button type="button" class="ac-mod-btn ${activeModule === m.id ? "is-active" : ""}" data-ac-mod="${m.id}">${m.label}</button>`).join("");
    let body = "";
    if (activeModule === "blunder_check") body = renderBlunderCheck();
    else if (activeModule === "nut_lessons") body = renderNutLessons();
    else if (activeModule === "blind_eval") body = renderBlindEval();
    else if (activeModule === "schoolyard_traps") body = renderTraps();
    else body = renderPuzzleMode(activeModule);

    const mState = resolveAcademyMascotState();
    const mAnim = (mascotStates[mState] || mascotStates.idle).animation;

    rootEl.innerHTML = `
      <div class="ac-banner">
        <img src="coach_nutty.png" alt="Master Nutty" class="cn-mascot-avatar ${mAnim}" data-mascot-state="${mState}">
        <div>
          <strong>🐿️ Académie de Maître Noisette (&lt; 1400 ELO)</strong>
          <small>« Tu as calculé ça, ou tu as juste cliqué en priant ? » — Leçons &lt;3 min, Survie Écureuil, Réflexe 5s &amp; C.C.T.</small>
        </div>
      </div>
      <div class="ac-mod-bar">${navHtml}</div>
      <div class="ac-stage">${body}</div>
    `;

    rootEl.querySelectorAll("[data-ac-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopBcTimer();
        activeModule = btn.dataset.acMod;
        bcState = "ready";
        render();
      });
    });

    if (activeModule === "nut_lessons") {
      rootEl.querySelectorAll("[data-nut-jump]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeModule = btn.dataset.nutJump;
          render();
        });
      });
    } else if (activeModule === "blunder_check") {
      rootEl.querySelector("#ac-bc-start")?.addEventListener("click", startBcRound);
      rootEl.querySelector("#ac-bc-next")?.addEventListener("click", () => {
        if (bcIdx + 1 < content.blunder_check.length) bcIdx += 1;
        else { bcIdx = 0; bcScore = 0; bcStreak = 0; }
        startBcRound();
      });
      rootEl.querySelectorAll("[data-ac-sq]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (bcState !== "playing") return;
          stopBcTimer();
          bcClicked = btn.dataset.acSq;
          const item = content.blunder_check[bcIdx];
          if (item.target_squares.includes(bcClicked)) { bcState = "hit"; bcScore++; bcStreak++; }
          else { bcState = "miss"; bcStreak = 0; }
          render();
        });
      });
    } else if (activeModule === "blind_eval") {
      rootEl.querySelectorAll("[data-be-w]").forEach((b) => b.addEventListener("click", () => { beWinner = b.dataset.beW; render(); }));
      rootEl.querySelectorAll("[data-be-r]").forEach((b) => b.addEventListener("click", () => { beReason = b.dataset.beR; render(); }));
      rootEl.querySelector("#ac-be-check")?.addEventListener("click", () => { beRevealed = true; render(); });
      rootEl.querySelector("#ac-be-next")?.addEventListener("click", () => { beIdx = (beIdx + 1) % content.blind_eval.length; beRevealed = false; render(); });
    } else if (activeModule === "schoolyard_traps") {
      rootEl.querySelector("#ac-trap-sel")?.addEventListener("change", (e) => {
        trapIdx = Number(e.target.value);
        trapPly = content.schoolyard_traps[trapIdx].color === "b" ? 1 : 0;
        trapSel = null; trapHint = null; trapWrong = null; trapMsg = ""; trapKind = "";
        render();
      });
      rootEl.querySelector("#ac-trap-hint")?.addEventListener("click", () => {
        const trap = content.schoolyard_traps[trapIdx];
        trapHint = trap.moves[trapPly];
        trapMsg = `Parade : ${trap.moves_san[trapPly]} — ${trap.notes[String(trapPly)] || ""}`;
        trapKind = "";
        render();
      });
      rootEl.querySelector("#ac-trap-rst")?.addEventListener("click", () => {
        trapPly = content.schoolyard_traps[trapIdx].color === "b" ? 1 : 0;
        trapSel = null; trapHint = null; trapWrong = null; trapMsg = ""; trapKind = "";
        render();
      });
      rootEl.querySelectorAll("[data-ac-sq]").forEach((b) => b.addEventListener("click", () => handleTrapSquare(b.dataset.acSq)));
    } else {
      const mode = activeModule;
      const st = pState[mode];
      const list = getPuzzleList(mode);
      rootEl.querySelectorAll("[data-ac-theme]").forEach((b) => b.addEventListener("click", () => {
        activeTheme = b.dataset.acTheme;
        st.idx = 0; st.ply = 0; st.sel = null; st.hint = null; st.wrong = null; st.msg = ""; st.kind = ""; st.cct = [false, false, false];
        render();
      }));
      rootEl.querySelectorAll("[data-cct]").forEach((cb) => cb.addEventListener("change", () => {
        st.cct[Number(cb.dataset.cct)] = cb.checked;
      }));
      rootEl.querySelector("#ac-puz-hint")?.addEventListener("click", () => {
        const p = list[st.idx];
        st.hint = p.solution[st.ply];
        st.msg = p.hint || `Regarde ${p.solution_san[st.ply]} (${st.hint.slice(0, 2)} → ${st.hint.slice(2, 4)}).`;
        st.kind = "";
        render();
      });
      rootEl.querySelector("#ac-puz-prev")?.addEventListener("click", () => {
        st.idx = (st.idx - 1 + list.length) % list.length;
        st.ply = 0; st.sel = null; st.hint = null; st.wrong = null; st.msg = ""; st.kind = ""; st.cct = [false, false, false];
        render();
      });
      rootEl.querySelector("#ac-puz-next")?.addEventListener("click", () => {
        st.idx = (st.idx + 1) % list.length;
        st.ply = 0; st.sel = null; st.hint = null; st.wrong = null; st.msg = ""; st.kind = ""; st.cct = [false, false, false];
        render();
      });
      rootEl.querySelectorAll("[data-ac-sq]").forEach((b) => b.addEventListener("click", () => handlePuzzleSquare(mode, b.dataset.acSq)));
    }
  }

  return {
    async loadAndRender() {
      if (!content) {
        const resp = await fetch("./academy_content.json");
        content = await resp.json();
        trapPly = content.schoolyard_traps[0]?.color === "b" ? 1 : 0;
      }
      render();
    },
    stop: stopBcTimer,
  };
}
