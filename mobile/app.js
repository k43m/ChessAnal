import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const $ = (id) => document.getElementById(id);
const HISTORY_KEY = "chessanal-opening-history";

let library = null;
let openingsById = new Map();
let game = null;
let session = null;
let selectedSquare = null;
let mini = null;
let miniSelected = null;
let pointerDrag = null;
let suppressClick = false;
let childMode = localStorage.getItem("chessanal-child-mode") === "true" || new URLSearchParams(location.search).get("junior") === "1";
let totalStars = Number(localStorage.getItem("chessanal-stars") || 0);
let activeSetupTab = "train";

function fenKey(fen) {
  return fen.split(" ").slice(0, 3).join(" ");
}

function eloBand(elo) {
  if (elo < 1000) return "low";
  if (elo < 1400) return "mid";
  return "high";
}

function eloDescription(elo) {
  if (elo < 1000) return "Bibliothèque de réponses classiques débutant (< 1000 ELO)";
  if (elo < 1400) return "Bibliothèque de réponses classiques club (< 1400 ELO)";
  return "Réponses théoriques avancées (>= 1400 ELO)";
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return { version: 1, mistakes: {}, sessions: [] };
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      mistakes: parsed.mistakes || {},
      sessions: parsed.sessions || [],
    };
  } catch {
    return { version: 1, mistakes: {}, sessions: [] };
  }
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function mistakeKey(openingId, posKey) {
  return `${openingId}::${posKey}`;
}

function recordMistake(payload) {
  const history = loadHistory();
  const key = mistakeKey(payload.openingId, payload.fenKey);
  const prev = history.mistakes[key];
  const now = new Date().toISOString();
  history.mistakes[key] = {
    key,
    openingId: payload.openingId,
    openingName: payload.openingName,
    variationId: payload.variationId || prev?.variationId || null,
    variationLabel: payload.variationLabel || prev?.variationLabel || "Ligne principale",
    fen: payload.fen,
    fenKey: payload.fenKey,
    userColor: payload.userColor,
    movesSan: [...payload.movesSan],
    movesUci: [...payload.movesUci],
    playedSan: payload.playedSan,
    bestUci: payload.bestUci,
    bestSan: payload.bestSan,
    note: payload.note || prev?.note || "",
    elo: payload.elo,
    mistakesCount: (prev?.mistakesCount || 0) + 1,
    reworkSuccesses: prev?.reworkSuccesses || 0,
    mastered: false,
    lastSeen: now,
  };
  saveHistory(history);
}

function recordReworkSuccess(openingId, posKey) {
  const history = loadHistory();
  const key = mistakeKey(openingId, posKey);
  if (!history.mistakes[key]) return false;
  history.mistakes[key].reworkSuccesses = (history.mistakes[key].reworkSuccesses || 0) + 1;
  history.mistakes[key].mastered = true;
  history.mistakes[key].lastReviewed = new Date().toISOString();
  saveHistory(history);
  return true;
}

function recordSessionSummary(s) {
  const history = loadHistory();
  history.sessions.unshift({
    date: new Date().toISOString(),
    openingId: s.opening.id,
    openingName: s.opening.name,
    variationLabel: s.variationLabel,
    elo: s.elo,
    totalMoves: s.userMoves,
    firstTryCorrect: s.firstTryCorrect,
    mistakesCount: s.mistakesCount,
    mastered: s.mistakesCount === 0 && s.userMoves > 0,
  });
  history.sessions = history.sessions.slice(0, 60);
  saveHistory(history);
}

function getUnmasteredMistakes() {
  const history = loadHistory();
  return Object.values(history.mistakes)
    .filter((item) => !item.mastered)
    .sort((a, b) => (b.mistakesCount - a.mistakesCount) || String(b.lastSeen).localeCompare(String(a.lastSeen)));
}

function weightedChoice(options, band) {
  const total = options.reduce((sum, opt) => sum + Math.max(1, Number(opt.weights?.[band] ?? 1)), 0);
  let r = Math.random() * total;
  for (const opt of options) {
    r -= Math.max(1, Number(opt.weights?.[band] ?? 1));
    if (r <= 0) return opt;
  }
  return options[options.length - 1];
}

function findVariationLabel(opening, varId) {
  if (!opening || !varId) return null;
  return opening.variations?.find((v) => v.id === varId)?.label || null;
}

function detectVariation(opening, movesUci) {
  if (!opening?.variations) return { id: null, label: "Ligne principale" };
  let best = null;
  let bestLen = 0;
  for (const v of opening.variations) {
    let common = 0;
    while (common < movesUci.length && common < v.moves.length && movesUci[common] === v.moves[common]) common++;
    if (common > bestLen) {
      bestLen = common;
      best = v;
    }
  }
  if (best && bestLen >= 2) return { id: best.id, label: best.label };
  return { id: null, label: "Réponses classiques" };
}

function populateVariations() {
  const op = openingsById.get($("opening").value);
  const select = $("variation");
  select.innerHTML = "";
  select.add(new Option("Aléatoire (réponses classiques selon l'ELO)", ""));
  if (op?.variations) {
    for (const v of op.variations) select.add(new Option(v.label, v.id));
  }
  $("opening-desc").textContent = op?.description || "";
}

function renderReworkList() {
  const items = getUnmasteredMistakes();
  $("rework-badge").textContent = String(items.length);
  $("start-rework-all").hidden = items.length === 0;
  $("start-rework-all").textContent = `Réviser toutes les erreurs (${items.length})`;
  const history = loadHistory();
  $("clear-history").hidden = Object.keys(history.mistakes).length === 0 && history.sessions.length === 0;

  const container = $("rework-list");
  container.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "small-note";
    empty.textContent = "Aucune erreur enregistrée. Tes positions ratées apparaîtront ici pour les retravailler.";
    container.append(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement("div");
    card.className = "rework-card";

    const title = document.createElement("strong");
    title.textContent = `${item.openingName} · ${item.variationLabel}`;
    card.append(title);

    const meta = document.createElement("div");
    meta.className = "rework-meta";
    meta.textContent = `${item.elo} ELO · ${item.mistakesCount} erreur(s) · Dernière erreur : ${item.playedSan}`;
    card.append(meta);

    if (item.movesSan?.length) {
      const moves = document.createElement("div");
      moves.className = "rework-moves";
      moves.textContent = item.movesSan.join(" ");
      card.append(moves);
    }

    const actions = document.createElement("div");
    actions.className = "rework-actions";

    const btnPos = document.createElement("button");
    btnPos.type = "button";
    btnPos.className = "primary";
    btnPos.textContent = "Rejouer position";
    btnPos.addEventListener("click", () => startRework([item]));
    actions.append(btnPos);

    const btnLine = document.createElement("button");
    btnLine.type = "button";
    btnLine.className = "secondary";
    btnLine.textContent = "Depuis le début";
    btnLine.addEventListener("click", () => {
      const op = openingsById.get(item.openingId);
      if (op) {
        startDrill(op, {
          elo: item.elo || 1100,
          targetMoves: Math.max(6, Math.floor((item.movesUci?.length || 6) / 2) + 2),
          targetVariationId: item.variationId || null,
          forcedMoves: item.movesUci || null,
        });
      }
    });
    actions.append(btnLine);

    card.append(actions);
    container.append(card);
  }
}

function setSetupTab(tab) {
  activeSetupTab = tab;
  document.querySelectorAll(".tab").forEach((el) => el.classList.toggle("active", el.dataset.tab === tab));
  $("tab-train").hidden = tab !== "train";
  $("tab-rework").hidden = tab !== "rework";
  if (tab === "rework") renderReworkList();
}

function applyMode() {
  document.body.classList.toggle("junior", childMode);
  document.title = childMode ? "ChessAnal Junior" : "ChessAnal";
  $("child-mode").setAttribute("aria-pressed", String(childMode));
  $("child-mode").textContent = childMode ? "Mode classique" : "Mode enfant 🌟";
  $("setup-eyebrow").textContent = childMode ? "MISSION DU JOUR" : "TON ENTRAÎNEMENT";
  $("setup-title").textContent = childMode ? "Quel mini-jeu choisis-tu ?" : "Travaille tes ouvertures.";
  $("intro-copy").textContent = childMode
    ? "Fais courir tes pions jusqu’à l’arrivée ou ramasse toutes les étoiles avec la dame !"
    : "Joue uniquement les meilleurs coups face aux réponses classiques (< 1400 ELO). Chaque erreur indique le coup manqué et s'enregistre pour être retravaillée.";
  $("opening-label-form").textContent = childMode ? "Choisis ton ouverture" : "Ouverture";
  $("limit-label").textContent = childMode ? "Combien de tes coups veux-tu essayer ?" : "Tes coups à entraîner";
  $("start").textContent = childMode ? "C'est parti !" : "Commencer";
  $("score-label").textContent = childMode ? "Étoiles" : "1er coup juste";
  $("progress-label").textContent = childMode ? "Coups du défi" : "Coups";
  $("continue").textContent = childMode ? "Continuer à jouer !" : "Continuer la partie";
  $("game-menu").hidden = !childMode;
  $("opening-setup").hidden = childMode;
  $("elo-wrap").hidden = childMode;
  $("variation-wrap").hidden = childMode;
  $("setup-tabs").hidden = childMode;
  $("stars-total").hidden = !childMode;
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
  if (childMode) setSetupTab("train");
}

function makeUciMove(uci) {
  const result = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return result;
}

function pickOpponentMove() {
  if (!session || session.mode !== "drill") return null;
  const ply = game.history().length;
  if (session.forcedMoves && ply < session.forcedMoves.length) {
    const forced = makeUciMove(session.forcedMoves[ply]);
    if (forced) return { move: forced, source: "Ligne à retravailler" };
  }
  const node = session.opening.nodes[fenKey(game.fen())];
  const oppList = node?.opponent || [];
  if (oppList.length) {
    let pool = oppList;
    if (session.targetVariationId) {
      const matching = oppList.filter((o) => o.variation_ids?.includes(session.targetVariationId));
      if (matching.length) pool = matching;
    }
    const chosen = weightedChoice(pool, eloBand(session.elo));
    const move = makeUciMove(chosen.uci);
    if (move) {
      const varIds = chosen.variation_ids || [];
      if (varIds.length === 1) {
        session.variationId = varIds[0];
        session.variationLabel = findVariationLabel(session.opening, varIds[0]) || chosen.label;
      } else if (chosen.label && !session.variationId) {
        session.variationLabel = chosen.label;
      }
      return { move, source: `Bibliothèque (${session.elo} ELO)` };
    }
  }
  if (session.phase === "game") {
    const legal = game.moves({ verbose: true });
    if (legal.length) {
      const pick = legal[Math.floor(Math.random() * legal.length)];
      const move = game.move(pick.san);
      return { move, source: "Partie libre" };
    }
  }
  return null;
}

function startDrill(opening, options = {}) {
  const elo = options.elo ?? Number($("elo").value);
  const targetMoves = options.targetMoves ?? Number($("limit").value);
  const targetVariationId = options.targetVariationId ?? ($("variation").value || null);
  const forcedMoves = options.forcedMoves || null;

  game = new Chess();
  session = {
    mode: "drill",
    opening,
    userColor: opening.color,
    elo,
    targetMoves,
    targetVariationId,
    forcedMoves,
    variationId: targetVariationId,
    variationLabel: findVariationLabel(opening, targetVariationId) || "Réponses classiques",
    userMoves: 0,
    firstTryCorrect: 0,
    mistakesCount: 0,
    currentFailed: false,
    earnedStars: 0,
    movesSan: [],
    movesUci: [],
    phase: "opening",
    hintMove: null,
    wrongMove: null,
    statusText: childMode ? "À toi de jouer : trouve le meilleur coup !" : "À toi de jouer : trouve le meilleur coup.",
    statusKind: "",
    lastMove: null,
    sessionSaved: false,
  };

  if (opening.color === "b") {
    const reply = pickOpponentMove();
    if (reply?.move) {
      session.movesSan.push(`1. ${reply.move.san}`);
      session.movesUci.push(`${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`);
      session.lastMove = session.movesUci.at(-1);
    }
  }

  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = false;
  render();
}

function startRework(items) {
  if (!items.length) return;
  const first = items[0];
  game = new Chess(first.fen);
  session = {
    mode: "rework",
    queue: items.map((x) => ({ ...x })),
    index: 0,
    solvedClean: 0,
    opening: openingsById.get(first.openingId),
    userColor: first.userColor,
    elo: first.elo || 1100,
    variationLabel: first.variationLabel || "Ligne principale",
    currentFailed: false,
    movesSan: [...(first.movesSan || [])],
    movesUci: [...(first.movesUci || [])],
    phase: "rework",
    hintMove: null,
    wrongMove: null,
    statusText: "Retrouve le meilleur coup sans erreur pour valider cette position.",
    statusKind: "",
    lastMove: first.movesUci?.at(-1) || null,
  };
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = false;
  render();
}

function formatMoveSan(turnBefore, moveNumber, san) {
  return turnBefore === "w" ? `${moveNumber}. ${san}` : `${moveNumber}... ${san}`;
}

function getExpectedForCurrentPosition() {
  if (!session) return null;
  if (session.mode === "rework") {
    const item = session.queue[session.index];
    const node = session.opening?.nodes?.[fenKey(game.fen())];
    const list = node?.best ? [...node.best] : [];
    if (item?.bestUci && !list.includes(item.bestUci)) list.unshift(item.bestUci);
    return { best: list, note: item?.note || node?.note || "" };
  }
  const node = session.opening?.nodes?.[fenKey(game.fen())];
  if (!node?.best?.length) return null;
  return { best: node.best, note: node.note || "" };
}

function uciToSan(uci) {
  const move = game.moves({ verbose: true }).find(
    (m) => m.from === uci.slice(0, 2) && m.to === uci.slice(2, 4) && (!uci[4] || m.promotion === uci[4])
  );
  return move ? move.san : uci;
}

function playMove(moveObj) {
  if (!session || !moveObj) return;
  const uci = `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`;
  const turnBefore = game.turn();
  const moveNumBefore = Number(game.fen().split(" ")[5] || 1);
  const posKey = fenKey(game.fen());
  const posFen = game.fen();

  if (session.mode === "rework" && session.phase === "rework") {
    const item = session.queue[session.index];
    const expected = getExpectedForCurrentPosition();
    const accepted = expected?.best?.includes(uci);
    if (!accepted) {
      const bestUci = expected?.best?.[0] || item.bestUci;
      const bestSan = uciToSan(bestUci);
      session.currentFailed = true;
      session.hintMove = bestUci;
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `${moveObj.san} n'est pas le meilleur coup. Le coup manqué était ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected?.note || ""} Joue ${bestSan} pour continuer.`;
      recordMistake({
        openingId: item.openingId,
        openingName: item.openingName,
        variationId: item.variationId,
        variationLabel: item.variationLabel,
        fen: posFen,
        fenKey: posKey,
        userColor: item.userColor,
        movesSan: item.movesSan || [],
        movesUci: item.movesUci || [],
        playedSan: moveObj.san,
        bestUci,
        bestSan,
        note: expected?.note || item.note || "",
        elo: item.elo || 1100,
      });
      render();
      return;
    }

    const clean = !session.currentFailed;
    if (clean) {
      recordReworkSuccess(item.openingId, item.fenKey);
      session.solvedClean++;
    }
    session.index++;
    if (session.index >= session.queue.length) {
      session.phase = "complete";
      session.hintMove = null;
      session.wrongMove = null;
      session.statusKind = "is-success";
      session.statusText = `Révision terminée ! ${session.solvedClean}/${session.queue.length} position(s) validée(s) du premier coup.`;
      $("hint-btn").hidden = true;
      render();
      return;
    }

    const nextItem = session.queue[session.index];
    game = new Chess(nextItem.fen);
    session.opening = openingsById.get(nextItem.openingId);
    session.userColor = nextItem.userColor;
    session.elo = nextItem.elo || 1100;
    session.variationLabel = nextItem.variationLabel || "Ligne principale";
    session.movesSan = [...(nextItem.movesSan || [])];
    session.movesUci = [...(nextItem.movesUci || [])];
    session.lastMove = nextItem.movesUci?.at(-1) || null;
    session.currentFailed = false;
    session.hintMove = null;
    session.wrongMove = null;
    session.statusKind = "is-success";
    session.statusText = clean
      ? `Bravo ! ${moveObj.san} trouvé du premier coup — position maîtrisée. Suivante !`
      : `Bien joué (${moveObj.san}). À rejouer du premier coup plus tard. Suivante !`;
    render();
    return;
  }

  // Drill mode
  if (session.phase === "opening") {
    const expected = getExpectedForCurrentPosition();
    if (expected && !expected.best.includes(uci)) {
      const bestUci = expected.best[0];
      const bestSan = uciToSan(bestUci);
      if (!session.currentFailed) session.mistakesCount++;
      session.currentFailed = true;
      session.hintMove = bestUci;
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `${moveObj.san} n'est pas le meilleur coup. Le coup manqué était ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected.note ? expected.note + " " : ""}Joue ${bestSan} pour continuer.`;
      const det = detectVariation(session.opening, session.movesUci);
      recordMistake({
        openingId: session.opening.id,
        openingName: session.opening.name,
        variationId: session.variationId || det.id,
        variationLabel: session.variationLabel || det.label,
        fen: posFen,
        fenKey: posKey,
        userColor: session.userColor,
        movesSan: session.movesSan,
        movesUci: session.movesUci,
        playedSan: moveObj.san,
        bestUci,
        bestSan,
        note: expected.note,
        elo: session.elo,
      });
      render();
      return;
    }

    // Best move accepted!
    const wasFirstTry = !session.currentFailed;
    session.userMoves++;
    if (wasFirstTry) {
      session.firstTryCorrect++;
      recordReworkSuccess(session.opening.id, posKey);
      if (childMode) {
        totalStars++;
        session.earnedStars++;
        localStorage.setItem("chessanal-stars", String(totalStars));
        $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
      }
    }
    session.currentFailed = false;
    session.hintMove = null;
    session.wrongMove = null;
    const played = game.move(moveObj.san);
    if (!played) return;
    const anim = [uci];
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;

    let replyText = "";
    if (!game.isGameOver() && session.userMoves < session.targetMoves) {
      const replyTurn = game.turn();
      const replyNum = Number(game.fen().split(" ")[5] || 1);
      const reply = pickOpponentMove();
      if (reply?.move) {
        const replyUci = `${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`;
        session.movesSan.push(formatMoveSan(replyTurn, replyNum, reply.move.san));
        session.movesUci.push(replyUci);
        session.lastMove = replyUci;
        anim.push(replyUci);
        replyText = ` Réponse : ${reply.move.san}.`;
      }
    }

    const det = detectVariation(session.opening, session.movesUci);
    if (det.id && !session.variationId) {
      session.variationId = det.id;
      session.variationLabel = det.label;
    }

    const nextExpected = getExpectedForCurrentPosition();
    const reachedEnd = session.userMoves >= session.targetMoves || !nextExpected || game.turn() !== session.userColor || game.isGameOver();

    if (reachedEnd) {
      session.phase = "complete";
      if (!session.sessionSaved) {
        recordSessionSummary(session);
        session.sessionSaved = true;
      }
      session.statusKind = session.mistakesCount === 0 ? "is-success" : "";
      session.statusText = session.mistakesCount === 0
        ? (childMode ? `Bravo ! Défi réussi sans erreur (${session.earnedStars} ⭐) !` : `Ouverture maîtrisée sans erreur (${session.userMoves}/${session.userMoves} du premier coup) !`)
        : `Ouverture terminée (${session.firstTryCorrect}/${session.userMoves} justes du 1er coup, ${session.mistakesCount} erreur(s) ajoutée(s) dans À retravailler).`;
      $("continue").hidden = false;
      $("replay-btn").hidden = false;
      $("hint-btn").hidden = true;
    } else {
      session.statusKind = "is-success";
      session.statusText = `Meilleur coup : ${played.san} !${expected?.note ? " " + expected.note : ""}${replyText}`;
    }
    render(anim);
    return;
  }

  // Free game continuation
  if (session.phase === "game") {
    const played = game.move(moveObj.san);
    if (!played) return;
    const anim = [uci];
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;
    if (!game.isGameOver()) {
      const replyTurn = game.turn();
      const replyNum = Number(game.fen().split(" ")[5] || 1);
      const reply = pickOpponentMove();
      if (reply?.move) {
        const replyUci = `${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`;
        session.movesSan.push(formatMoveSan(replyTurn, replyNum, reply.move.san));
        session.movesUci.push(replyUci);
        session.lastMove = replyUci;
        anim.push(replyUci);
      }
    }
    session.statusKind = "";
    session.statusText = "À toi de jouer.";
    render(anim);
  }
}

function squareCenter(sq, reverse) {
  const fileIdx = sq.charCodeAt(0) - 97;
  const rankIdx = Number(sq[1]) - 1;
  const col = reverse ? 7 - fileIdx : fileIdx;
  const row = reverse ? rankIdx : 7 - rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function renderOverlay(reverse) {
  const svg = $("board-overlay");
  if (!svg || !session) return;
  svg.innerHTML = "";
  const arrows = [];
  if (session.wrongMove && session.wrongMove.length >= 4) {
    arrows.push({ uci: session.wrongMove, color: "rgba(217, 56, 58, 0.72)", dashed: true, id: "m-arrow-wrong" });
  }
  if (session.hintMove && session.hintMove.length >= 4) {
    arrows.push({ uci: session.hintMove, color: "rgba(24, 165, 88, 0.90)", dashed: false, id: "m-arrow-hint" });
  }
  if (!arrows.length) return;
  const ns = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(ns, "defs");
  for (const item of arrows) {
    const marker = document.createElementNS(ns, "marker");
    marker.setAttribute("id", item.id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "6");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "4.2");
    marker.setAttribute("markerHeight", "4.2");
    marker.setAttribute("orient", "auto-start-reverse");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M 0 1 L 10 5 L 0 9 z");
    path.setAttribute("fill", item.color);
    marker.appendChild(path);
    defs.appendChild(marker);
  }
  svg.appendChild(defs);
  for (const item of arrows) {
    const start = squareCenter(item.uci.slice(0, 2), reverse);
    const end = squareCenter(item.uci.slice(2, 4), reverse);
    const dx = end.x - start.x, dy = end.y - start.y;
    const dist = Math.hypot(dx, dy) || 1;
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", String(start.x + (dx / dist) * 18));
    line.setAttribute("y1", String(start.y + (dy / dist) * 18));
    line.setAttribute("x2", String(end.x - (dx / dist) * 24));
    line.setAttribute("y2", String(end.y - (dy / dist) * 24));
    line.setAttribute("stroke", item.color);
    line.setAttribute("stroke-width", item.dashed ? "12" : "16");
    line.setAttribute("stroke-linecap", "round");
    if (item.dashed) line.setAttribute("stroke-dasharray", "16 14");
    line.setAttribute("marker-end", `url(#${item.id})`);
    svg.appendChild(line);
  }
}

function render(animationMoves = []) {
  if (!session || !game) return;
  const board = game.board();
  const root = $("board");
  const previousRects = new Map(Array.from(root.querySelectorAll(".square")).map((sq) => [sq.dataset.square, sq.getBoundingClientRect()]));
  root.replaceChildren();
  selectedSquare = null;

  const reverse = session.userColor === "b";
  const lastSquares = session.lastMove ? [session.lastMove.slice(0, 2), session.lastMove.slice(2, 4)] : [];
  const hintFrom = session.hintMove ? session.hintMove.slice(0, 2) : null;
  const hintTo = session.hintMove ? session.hintMove.slice(2, 4) : null;
  const wrongTo = session.wrongMove ? session.wrongMove.slice(2, 4) : null;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const r = reverse ? 7 - row : row;
      const c = reverse ? 7 - col : col;
      const piece = board[r][c];
      const square = document.createElement("button");
      const name = `${String.fromCharCode(97 + c)}${8 - r}`;
      square.type = "button";
      const cls = ["square", (r + c) % 2 ? "dark" : "light"];
      if (lastSquares.includes(name)) cls.push("last");
      if (name === hintFrom) cls.push("hint-from");
      if (name === hintTo) cls.push("hint-to");
      if (name === wrongTo) cls.push("wrong-to");
      square.className = cls.join(" ");
      square.dataset.square = name;
      square.setAttribute("aria-label", `${name}${piece ? ` ${piece.color === "w" ? "blanche" : "noire"} ${piece.type}` : ""}`);
      if (piece) {
        const pieceGlyph = document.createElement("img");
        pieceGlyph.classList.add("piece");
        pieceGlyph.alt = "";
        pieceGlyph.draggable = false;
        pieceGlyph.src = `pieces/wood/${piece.color}${piece.type}.png`;
        square.append(pieceGlyph);
        if (piece.color === game.turn()) pieceGlyph.addEventListener("pointerdown", (event) => beginPieceDrag(event, name, pieceGlyph));
      }
      const coordTone = (r + c) % 2 ? "coord-dark" : "coord-light";
      if (col === 0) {
        const coord = document.createElement("span");
        coord.className = `coord rank ${coordTone}`;
        coord.textContent = String(8 - r);
        square.append(coord);
      }
      if (row === 7) {
        const coord = document.createElement("span");
        coord.className = `coord file ${coordTone}`;
        coord.textContent = String.fromCharCode(97 + c);
        square.append(coord);
      }
      square.addEventListener("click", () => {
        if (suppressClick) { suppressClick = false; return; }
        selectSquare(name);
      });
      root.append(square);
    }
  }

  renderOverlay(reverse);

  if (session.mode === "rework") {
    const total = session.queue.length;
    const idx = Math.min(session.index + 1, total);
    $("opening-label").textContent = session.opening?.name || "Révision";
    $("phase-title").textContent = session.phase === "complete" ? "Révision terminée" : `Révision ${idx}/${total}`;
    $("variation-meta").textContent = `${session.variationLabel} · ${session.elo} ELO`;
    $("score-label").textContent = "Validées";
    $("score").textContent = `${session.solvedClean}/${total}`;
    $("progress-label").textContent = "Position";
    $("progress").textContent = `${idx}/${total}`;
    $("errors-count").textContent = session.currentFailed ? "1" : "0";
  } else {
    $("opening-label").textContent = session.opening.name;
    $("phase-title").textContent = session.phase === "complete" ? "Bilan de l'ouverture" : session.phase === "game" ? "Partie libre" : "Ouverture";
    $("variation-meta").textContent = `${session.variationLabel} · Adversaire ${session.elo} ELO`;
    $("score-label").textContent = childMode ? "Étoiles" : "1er coup juste";
    const pct = session.userMoves ? Math.round((session.firstTryCorrect / session.userMoves) * 100) : null;
    $("score").textContent = childMode ? `⭐ ${session.earnedStars}` : pct !== null ? `${pct}%` : "—";
    $("progress-label").textContent = childMode ? "Coups du défi" : "Coups";
    $("progress").textContent = `${Math.min(session.userMoves, session.targetMoves)}/${session.targetMoves}`;
    $("errors-count").textContent = String(session.mistakesCount);
  }

  const statusEl = $("status");
  statusEl.className = `status ${session.statusKind || ""}`.trim();
  statusEl.textContent = game.isGameOver()
    ? `Partie terminée · ${game.isDraw() ? "Nulle" : "Échec et mat"}`
    : session.statusText;
  $("move-log").innerHTML = `<strong>Coups :</strong> ${session.movesSan.join(" ") || "La partie commence"}`;
  animateMoves(previousRects, animationMoves);
}

function animateMoves(previousRects, moves) {
  moves.forEach((move, index) => {
    const from = move.slice(0, 2), to = move.slice(2, 4), start = previousRects.get(from);
    const destination = document.querySelector(`[data-square="${to}"]`), piece = destination?.querySelector(".piece");
    if (!start || !destination || !piece) return;
    const end = destination.getBoundingClientRect();
    piece.style.transition = "none";
    piece.style.transform = `translate(${start.left - end.left}px, ${start.top - end.top}px)`;
    piece.classList.add("animating");
    window.setTimeout(() => requestAnimationFrame(() => {
      piece.style.transition = "transform 220ms cubic-bezier(.2,.75,.25,1)";
      piece.style.transform = "translate(0, 0)";
    }), index * 250 + 30);
    window.setTimeout(() => piece.classList.remove("animating"), index * 250 + 290);
  });
}

function selectSquare(square) {
  const piece = game.get(square);
  if (selectedSquare) {
    if (tryMove(selectedSquare, square)) return;
    if (selectedSquare === square) { selectedSquare = null; updateSelection(); return; }
  }
  if (!piece || piece.color !== game.turn() || game.isGameOver() || session.phase === "complete") return;
  selectedSquare = square;
  updateSelection();
}

function tryMove(from, to) {
  if (!from || !to || game.isGameOver() || session.phase === "complete") return false;
  const candidates = game.moves({ verbose: true }).filter((move) => move.from === from && move.to === to);
  if (!candidates.length) return false;
  const chosen = candidates.find((move) => move.promotion === "q") || candidates[0];
  playMove(chosen);
  return true;
}

function beginPieceDrag(event, from, pieceElement) {
  if (event.pointerType !== "mouse" || pointerDrag || !game.moves({ verbose: true }).some((move) => move.from === from)) return;
  event.preventDefault();
  pieceElement.setPointerCapture(event.pointerId);
  selectedSquare = from;
  updateSelection();
  const ghost = pieceElement.cloneNode(true);
  ghost.classList.add("drag-ghost");
  document.body.append(ghost);
  pointerDrag = { from, pointerId: event.pointerId, ghost };
  moveDragGhost(event.clientX, event.clientY);
}

function moveDragGhost(x, y) {
  if (!pointerDrag) return;
  pointerDrag.ghost.style.left = `${x}px`;
  pointerDrag.ghost.style.top = `${y}px`;
}

window.addEventListener("pointermove", (event) => {
  if (pointerDrag && event.pointerId === pointerDrag.pointerId) moveDragGhost(event.clientX, event.clientY);
});
window.addEventListener("pointerup", (event) => {
  if (!pointerDrag || event.pointerId !== pointerDrag.pointerId) return;
  const drag = pointerDrag;
  pointerDrag = null;
  drag.ghost.remove();
  suppressClick = true;
  const square = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
  if (square && square.dataset.square !== drag.from) tryMove(drag.from, square.dataset.square);
  window.setTimeout(() => { suppressClick = false; }, 0);
});

function updateSelection() {
  document.querySelectorAll(".square").forEach((square) => square.classList.remove("selected", "target", "capture"));
  if (!selectedSquare) return;
  document.querySelector(`[data-square="${selectedSquare}"]`)?.classList.add("selected");
  game.moves({ verbose: true }).filter((move) => move.from === selectedSquare).forEach((move) => {
    document.querySelector(`[data-square="${move.to}"]`)?.classList.add(game.get(move.to) ? "capture" : "target");
  });
}

function resetDrill() {
  game = null;
  session = null;
  $("trainer").hidden = true;
  $("setup").hidden = false;
  renderReworkList();
}

function awardStars(count) {
  totalStars += count;
  localStorage.setItem("chessanal-stars", String(totalStars));
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
}

function startMiniGame(type) {
  game = null;
  session = null;
  miniSelected = null;
  mini = type === "pawns"
    ? { type, board: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => r === 6 && [1, 3, 5].includes(c) ? "w" : r === 1 && [2, 4, 6].includes(c) ? "b" : null)), done: false }
    : { type: "queen", queen: { r: 7, c: 3 }, stars: [[1, 1], [1, 6], [3, 0], [4, 7], [6, 4]], moves: 0, done: false };
  $("setup").hidden = true;
  $("trainer").hidden = true;
  $("mini-game").hidden = false;
  $("mini-title").textContent = type === "pawns" ? "La course des pions" : "La chasse aux étoiles";
  renderMini();
}

function exitMiniGame() {
  mini = null;
  miniSelected = null;
  $("mini-game").hidden = true;
  $("setup").hidden = false;
  $("game-menu").hidden = !childMode;
  $("opening-setup").hidden = childMode;
}

function addMiniPiece(square, color, type) {
  const image = document.createElement("img");
  image.className = "piece";
  image.src = `pieces/wood/${color}${type}.png`;
  image.alt = "";
  image.draggable = false;
  image.setAttribute("aria-hidden", "true");
  square.append(image);
}

function renderMini() {
  if (!mini) return;
  const root = $("mini-board");
  root.replaceChildren();
  if (mini.type === "queen") {
    const starsLeft = mini.stars.length;
    $("mini-status").textContent = mini.done ? `Bravo ! Tu as trouvé tous les trésors en ${mini.moves} coups. ⭐` : miniSelected ? `Trésors trouvés : ${5 - starsLeft}/5 · Choisis une case sur la ligne de la dame.` : `Trésors trouvés : ${5 - starsLeft}/5 · Touche la dame pour choisir son chemin.`;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(r + c) % 2 ? "dark" : "light"}`;
      if (mini.queen.r === r && mini.queen.c === c) addMiniPiece(square, "w", "q");
      else if (mini.stars.some(([sr, sc]) => sr === r && sc === c)) square.textContent = "⭐";
      if (miniSelected && (mini.queen.r === r && mini.queen.c === c)) square.classList.add("selected");
      else if (miniSelected && (r === mini.queen.r || c === mini.queen.c || Math.abs(r - mini.queen.r) === Math.abs(c - mini.queen.c))) square.classList.add("target");
      square.addEventListener("click", () => queenClick(r, c));
      root.append(square);
    }
  } else {
    $("mini-status").textContent = mini.done || mini.winner ? mini.winner === "w" ? "Tu as gagné la course ! 🌟" : mini.winner === "b" ? "Le robot est arrivé le premier. On recommence ?" : "Égalité ! Belle course !" : "À toi : choisis un pion blanc et avance-le vers l’autre côté.";
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(r + c) % 2 ? "dark" : "light"}`;
      square.dataset.rc = `${r},${c}`;
      if (mini.board[r][c]) addMiniPiece(square, mini.board[r][c], "p");
      if (miniSelected?.r === r && miniSelected?.c === c) square.classList.add("selected");
      else if (miniSelected && pawnTargets(miniSelected.r, miniSelected.c, "w").some((target) => target.r === r && target.c === c)) square.classList.add("target");
      square.addEventListener("click", () => pawnClick(r, c));
      root.append(square);
    }
  }
}

function pawnTargets(r, c, color) {
  const dir = color === "w" ? -1 : 1, next = r + dir, board = mini.board, targets = [];
  if (next < 0 || next > 7) return targets;
  if (!board[next][c]) {
    targets.push({ r: next, c });
    const start = color === "w" ? 6 : 1, twice = r + 2 * dir;
    if (r === start && !board[twice][c]) targets.push({ r: twice, c });
  }
  for (const dc of [-1, 1]) {
    const cc = c + dc;
    if (cc >= 0 && cc < 8 && board[next][cc] && board[next][cc] !== color) targets.push({ r: next, c: cc });
  }
  return targets;
}

function pawnClick(r, c) {
  if (mini.done || mini.winner) return;
  const piece = mini.board[r][c];
  if (miniSelected) {
    const target = pawnTargets(miniSelected.r, miniSelected.c, "w").find((p) => p.r === r && p.c === c);
    if (target) {
      const from = miniSelected;
      mini.board[r][c] = "w";
      mini.board[from.r][from.c] = null;
      miniSelected = null;
      if (r === 0) { mini.winner = "w"; mini.done = true; awardStars(3); }
      else computerPawnMove();
      renderMini();
      return;
    }
  }
  if (piece === "w") miniSelected = { r, c };
  else miniSelected = null;
  renderMini();
}

function computerPawnMove() {
  const options = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (mini.board[r][c] === "b") {
      for (const to of pawnTargets(r, c, "b")) options.push({ from: { r, c }, to, capture: !!mini.board[to.r][to.c] });
    }
  }
  options.sort((a, b) => Number(b.capture) - Number(a.capture) || b.to.r - a.to.r);
  if (!options.length) { mini.done = true; mini.winner = "w"; awardStars(3); return; }
  const move = options[0];
  mini.board[move.to.r][move.to.c] = "b";
  mini.board[move.from.r][move.from.c] = null;
  if (move.to.r === 7) { mini.winner = "b"; mini.done = true; }
}

function queenClick(r, c) {
  if (mini.done) return;
  if (miniSelected) {
    const dr = r - mini.queen.r, dc = c - mini.queen.c, legal = dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
    if (legal && (dr !== 0 || dc !== 0)) {
      mini.queen = { r, c };
      mini.moves++;
      mini.stars = mini.stars.filter(([rr, cc]) => rr !== r || cc !== c);
      miniSelected = null;
      if (!mini.stars.length) { mini.done = true; awardStars(3); }
      renderMini();
      return;
    }
  }
  if (mini.queen.r === r && mini.queen.c === c) miniSelected = { r, c };
  else miniSelected = null;
  renderMini();
}

async function init() {
  const response = await fetch("./opening_library.json");
  library = await response.json();
  openingsById = new Map(library.openings.map((op) => [op.id, op]));

  for (const op of library.openings) $("opening").add(new Option(op.name, op.id));
  populateVariations();
  renderReworkList();

  $("opening").addEventListener("change", populateVariations);
  $("elo").addEventListener("input", () => {
    const val = Number($("elo").value);
    $("elo-value").value = String(val);
    $("elo-mode-note").textContent = eloDescription(val);
  });
  $("limit").addEventListener("input", () => { $("limit-value").value = $("limit").value; });
  $("start").addEventListener("click", () => {
    const op = openingsById.get($("opening").value);
    if (op) startDrill(op);
  });
  $("start-rework-all").addEventListener("click", () => startRework(getUnmasteredMistakes()));
  $("clear-history").addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderReworkList();
  });
  document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => setSetupTab(btn.dataset.tab)));
  $("hint-btn").addEventListener("click", () => {
    if (!session || session.phase === "complete") return;
    const expected = getExpectedForCurrentPosition();
    const bestUci = expected?.best?.[0];
    if (!bestUci) return;
    const bestSan = uciToSan(bestUci);
    session.hintMove = bestUci;
    session.currentFailed = true;
    session.statusKind = "";
    session.statusText = `Indice : le meilleur coup est ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected.note || ""}`;
    render();
  });
  $("replay-btn").addEventListener("click", () => {
    if (session?.opening) {
      startDrill(session.opening, {
        elo: session.elo,
        targetMoves: session.targetMoves,
        targetVariationId: session.targetVariationId,
      });
    }
  });
  $("continue").addEventListener("click", () => {
    if (!session) return;
    session.phase = "game";
    session.hintMove = null;
    session.wrongMove = null;
    $("continue").hidden = true;
    $("replay-btn").hidden = true;
    $("hint-btn").hidden = true;
    session.statusKind = "";
    session.statusText = "Partie libre : les coups ne sont plus bloqués.";
    render();
  });
  $("reset").addEventListener("click", resetDrill);
  $("child-mode").addEventListener("click", () => {
    childMode = !childMode;
    localStorage.setItem("chessanal-child-mode", String(childMode));
    game = null;
    session = null;
    mini = null;
    miniSelected = null;
    $("trainer").hidden = true;
    $("mini-game").hidden = true;
    $("setup").hidden = false;
    applyMode();
  });
  document.querySelectorAll(".game-card").forEach((card) => card.addEventListener("click", () => startMiniGame(card.dataset.game)));
  $("mini-exit").addEventListener("click", exitMiniGame);
  $("mini-restart").addEventListener("click", () => startMiniGame(mini?.type));
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    window.installPrompt = event;
    $("install").hidden = false;
  });
  $("install").addEventListener("click", async () => {
    if (window.installPrompt) {
      await window.installPrompt.prompt();
      window.installPrompt = null;
      $("install").hidden = true;
    }
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  applyMode();
}

init().catch((err) => {
  console.error(err);
  $("intro-copy").textContent = "Impossible de charger la bibliothèque d'ouvertures.";
});
