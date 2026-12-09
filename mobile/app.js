import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const openings = {
  london: { name: "Système de Londres · Blancs", color: "w", line: "d2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3 b8c6 b1d2 f8e7 f1d3 e8g8 e1g1 b7b6 h2h3 c8b7" },
  caro: { name: "Défense Caro-Kann · Noirs", color: "b", line: "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 b1c3 e7e6 g1f3 b8d7 f1d3 f5g6 e1g1 g8e7 h2h4 h7h6 h4h5 g6h7" },
  sicilian: { name: "Défense sicilienne · Noirs", color: "b", line: "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6 f2f3 f8e7" },
  french: { name: "Défense française · Noirs", color: "b", line: "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4 c7c5 g1f3 b8c6 c1e3 d8b6 d1d2 b6b2" },
  italian: { name: "Partie italienne · Blancs", color: "w", line: "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 c1d2 b4d2 b1d2" }
};
const $ = (id) => document.getElementById(id);
let game = null, drill = null, targetMoves = 8, userMoves = 0, onLine = true, scores = [], history = [], phase = "opening", selectedSquare = null, mini = null, miniSelected = null;
let pointerDrag = null, suppressClick = false;
const forceChildMode = new URLSearchParams(location.search).get("junior") === "1";
if (forceChildMode) { localStorage.setItem("chessanal-child-mode", "true"); history.replaceState(null, "", location.pathname); }
let childMode = forceChildMode || localStorage.getItem("chessanal-child-mode") === "true", lastFeedback = "";
let totalStars = Number(localStorage.getItem("chessanal-stars") || 0), earnedStars = 0;

for (const [key, value] of Object.entries(openings)) $("opening").add(new Option(value.name, key));
$("limit").addEventListener("input", () => $("limit-value").value = $("limit").value);
$("start").addEventListener("click", startDrill);
$("continue").addEventListener("click", () => { phase = "game"; $("continue").hidden = true; $("phase-title").textContent = "Partie libre"; $("status").textContent = "Note figée. L'adversaire joue des coups légaux au hasard."; render(); });
$("reset").addEventListener("click", resetDrill);
$("child-mode").addEventListener("click", () => { childMode = !childMode; localStorage.setItem("chessanal-child-mode", String(childMode)); applyMode(); if (game) render(); });
document.querySelectorAll(".game-card").forEach((card) => card.addEventListener("click", () => {
  if (card.dataset.game === "opening") { $("game-menu").hidden = true; $("opening-setup").hidden = false; $("back-to-games").hidden = false; }
  else startMiniGame(card.dataset.game);
}));
$("back-to-games").addEventListener("click", () => { $("opening-setup").hidden = true; $("back-to-games").hidden = true; $("game-menu").hidden = false; });
$("mini-exit").addEventListener("click", exitMiniGame);
$("mini-restart").addEventListener("click", () => startMiniGame(mini?.type));
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); window.installPrompt = event; $("install").hidden = false; });
$("install").addEventListener("click", async () => { if (window.installPrompt) { await window.installPrompt.prompt(); window.installPrompt = null; $("install").hidden = true; } });
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
applyMode();

function applyMode() {
  document.body.classList.toggle("junior", childMode);
  document.title = childMode ? "ChessAnal Junior" : "ChessAnal";
  $("child-mode").setAttribute("aria-pressed", String(childMode));
  $("child-mode").textContent = childMode ? "Mode classique" : "Mode enfant 🌟";
  $("setup-eyebrow").textContent = childMode ? "MISSION DU JOUR" : "TON ENTRAÎNEMENT";
  $("setup-title").textContent = childMode ? "Prêt·e pour ton défi ?" : "Travaille tes ouvertures.";
  $("intro-copy").textContent = childMode ? "Choisis une ouverture, retrouve les coups de sa ligne et gagne des étoiles !" : "Choisis une ligne, joue tes coups, puis mesure ta mémorisation. L'entraînement fonctionne hors ligne après le premier chargement.";
  $("opening-label-form").textContent = childMode ? "Choisis ton ouverture" : "Ouverture";
  $("limit-label").textContent = childMode ? "Combien de tes coups veux-tu essayer ?" : "Tes coups à noter";
  $("start").textContent = childMode ? "C'est parti !" : "Commencer";
  $("score-label").textContent = childMode ? "Étoiles gagnées" : "Note de ligne";
  $("progress-label").textContent = childMode ? "Coups du défi" : "Coups notés";
  $("continue").textContent = childMode ? "Continuer à jouer !" : "Continuer la partie";
  $("game-menu").hidden = !childMode;
  $("opening-setup").hidden = childMode;
  $("back-to-games").hidden = true;
  $("stars-total").hidden = !childMode;
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
}

function startDrill() {
  drill = openings[$("opening").value]; targetMoves = Number($("limit").value); userMoves = 0; onLine = true; scores = []; history = []; phase = "opening"; game = new Chess(); lastFeedback = ""; earnedStars = 0;
  const uci = drill.line.split(" ");
  if (drill.color === "b") makeUci(uci[0]);
  $("setup").hidden = true; $("trainer").hidden = false; $("opening-label").textContent = drill.name; $("phase-title").textContent = "Ouverture"; $("continue").hidden = true; render();
}
function makeUci(uci) { const result = game.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}); if (result) history.push(result.san); return result; }
function expectedMove() {
  if (!onLine) return null;
  const uci = drill.line.split(" ")[game.history({verbose:true}).length];
  if (!uci) return null;
  const found = game.moves({verbose:true}).find((move) => move.from === uci.slice(0,2) && move.to === uci.slice(2,4));
  return found || null;
}
function playMove(san) {
  if (!san) return;
  const expected = expectedMove();
  const move = game.move(san); if (!move) return;
  const animationMoves = [`${move.from}${move.to}${move.promotion || ""}`];
  history.push(move.san);
  selectedSquare = null;
  if (phase === "opening") {
    const matched = expected && move.from === expected.from && move.to === expected.to;
    scores.push(matched ? 100 : 0); userMoves++;
    if (matched && childMode) { totalStars++; earnedStars++; localStorage.setItem("chessanal-stars", String(totalStars)); $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`; }
    if (!matched) onLine = false;
    lastFeedback = childMode ? (matched ? "Super coup ! Tu gagnes une étoile ⭐" : expected ? `Bien tenté ! La ligne proposait ${expected.san}.` : "Bien joué, la ligne de référence est finie.") : "";
  }
  if (!game.isGameOver()) {
    const reply = opponentReply();
    if (reply) animationMoves.push(`${reply.from}${reply.to}${reply.promotion || ""}`);
  }
  render(animationMoves);
  if (phase === "opening" && userMoves >= targetMoves) { phase = "complete"; $("phase-title").textContent = childMode ? "Défi terminé !" : "Bilan de l'ouverture"; $("continue").hidden = false; }
}
function opponentReply() {
  if (onLine) {
    const uci = drill.line.split(" ")[game.history({verbose:true}).length];
    if (uci) { const reply = makeUci(uci); if (reply) return reply; onLine = false; }
  }
  const choices = game.moves();
  if (choices.length) { const reply = game.move(choices[Math.floor(Math.random() * choices.length)]); history.push(reply.san); return reply; }
}
function render(animationMoves = []) {
  const board = game.board(), root = $("board");
  const previousRects = new Map(Array.from(root.querySelectorAll(".square")).map((square) => [square.dataset.square, square.getBoundingClientRect()]));
  root.replaceChildren(); selectedSquare = null;
  const reverse = drill.color === "b";
  const lastMove = game.history({verbose:true}).at(-1);
  for (let row=0; row<8; row++) for (let col=0; col<8; col++) {
    const r = reverse ? 7-row : row, c = reverse ? 7-col : col, piece = board[r][c], square = document.createElement("button");
    const name = `${String.fromCharCode(97+c)}${8-r}`;
    square.type = "button"; square.className = `square ${(r+c)%2 ? "dark" : "light"}${lastMove && [lastMove.from,lastMove.to].includes(name) ? " last" : ""}`; square.dataset.square = name;
    square.setAttribute("aria-label", `${name}${piece ? ` ${piece.color === "w" ? "blanche" : "noire"} ${piece.type}` : ""}`);
    if (piece) {
      const pieceGlyph = document.createElement("img");
      pieceGlyph.classList.add("piece"); pieceGlyph.alt = ""; pieceGlyph.draggable = false;
      pieceGlyph.src = `pieces/wood/${piece.color}${piece.type}.png`;
      square.append(pieceGlyph);
      if (piece.color === game.turn()) pieceGlyph.addEventListener("pointerdown", (event) => beginPieceDrag(event, name, pieceGlyph));
    }
    const coordTone = (r+c)%2 ? "coord-dark" : "coord-light";
    if (col === 0) { const coord = document.createElement("span"); coord.className = `coord rank ${coordTone}`; coord.textContent = String(8-r); square.append(coord); }
    if (row === 7) { const coord = document.createElement("span"); coord.className = `coord file ${coordTone}`; coord.textContent = String.fromCharCode(97+c); square.append(coord); }
    square.addEventListener("click", () => { if (suppressClick) { suppressClick = false; return; } selectSquare(name); });
    root.append(square);
  }
  const expected = expectedMove();
  $("status").textContent = lastFeedback || (phase === "opening" && expected && onLine ? (childMode ? `Petit indice : essaie ${expected.san} ✨` : `Repère théorique : ${expected.san}`) : phase === "opening" && !onLine ? (childMode ? "Tu explores une autre idée : continue !" : "Hors de la ligne de référence : continue à jouer.") : phase === "game" ? (childMode ? "À toi de jouer !" : "Choisis ton prochain coup.") : (childMode ? `Défi fini ! Tu as gagné ${earnedStars} étoile(s).` : "Ouverture terminée."));
  $("progress").textContent = `${Math.min(userMoves,targetMoves)}/${targetMoves}`;
  $("score").textContent = childMode ? `⭐ ${earnedStars} (${totalStars} au total)` : scores.length ? `${Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)}%` : "—";
  $("move-log").innerHTML = `<strong>Coups :</strong> ${history.join(" ")}`;
  if (game.isGameOver()) $("status").textContent = `Partie terminée · ${game.isDraw() ? "Nulle" : "Échec et mat"}`;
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
  if (!piece || piece.color !== game.turn() || game.isGameOver() || phase === "complete") return;
  selectedSquare = square;
  updateSelection();
}

function tryMove(from, to) {
  if (!from || !to || game.isGameOver() || phase === "complete") return false;
  const candidates = game.moves({verbose:true}).filter((move) => move.from === from && move.to === to);
  if (!candidates.length) return false;
  const chosen = candidates.find((move) => move.promotion === "q") || candidates[0];
  playMove(chosen.san);
  return true;
}

function beginPieceDrag(event, from, pieceElement) {
  if (event.pointerType !== "mouse" || pointerDrag || !game.moves({verbose:true}).some((move) => move.from === from)) return;
  event.preventDefault();
  pieceElement.setPointerCapture(event.pointerId);
  selectedSquare = from;
  updateSelection();
  const ghost = pieceElement.cloneNode(true);
  ghost.classList.add("drag-ghost");
  document.body.append(ghost);
  pointerDrag = {from, pointerId:event.pointerId, ghost};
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
  game.moves({verbose:true}).filter((move) => move.from === selectedSquare).forEach((move) => {
    document.querySelector(`[data-square="${move.to}"]`)?.classList.add(game.get(move.to) ? "capture" : "target");
  });
}
function resetDrill() { game = null; drill = null; $("trainer").hidden = true; $("setup").hidden = false; }

function awardStars(count) {
  totalStars += count;
  localStorage.setItem("chessanal-stars", String(totalStars));
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
}

function startMiniGame(type) {
  game = null; miniSelected = null;
  mini = type === "pawns"
    ? { type, board: Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>r===6&&[1,3,5].includes(c)?"w":r===1&&[2,4,6].includes(c)?"b":null)), done:false }
    : { type:"queen", queen:{r:7,c:3}, stars:[[1,1],[1,6],[3,0],[4,7],[6,4]], moves:0, done:false };
  $("setup").hidden = true; $("trainer").hidden = true; $("mini-game").hidden = false;
  $("mini-title").textContent = type === "pawns" ? "La course des pions" : "La chasse aux étoiles";
  renderMini();
}

function exitMiniGame() {
  mini = null; miniSelected = null; $("mini-game").hidden = true; $("setup").hidden = false;
  $("game-menu").hidden = !childMode; $("opening-setup").hidden = childMode;
}

function renderMini() {
  if (!mini) return;
  const root = $("mini-board"); root.replaceChildren();
  if (mini.type === "queen") {
    const starsLeft = mini.stars.length;
    $("mini-status").textContent = mini.done ? `Bravo ! Tu as trouvé tous les trésors en ${mini.moves} coups. ⭐` : miniSelected ? `Trésors trouvés : ${5-starsLeft}/5 · Choisis une case sur la ligne de la dame.` : `Trésors trouvés : ${5-starsLeft}/5 · Touche la dame pour choisir son chemin.`;
    for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
      const square = document.createElement("button"); square.type="button"; square.className=`square ${(r+c)%2?"dark":"light"}`;
      if (mini.queen.r===r&&mini.queen.c===c) square.textContent="♕";
      else if (mini.stars.some(([sr,sc])=>sr===r&&sc===c)) square.textContent="⭐";
      if (miniSelected && (mini.queen.r===r&&mini.queen.c===c)) square.classList.add("selected");
      else if (miniSelected && (r===mini.queen.r||c===mini.queen.c||Math.abs(r-mini.queen.r)===Math.abs(c-mini.queen.c))) square.classList.add("target");
      square.addEventListener("click",()=>queenClick(r,c)); root.append(square);
    }
  } else {
    $("mini-status").textContent = mini.done || mini.winner ? mini.winner === "w" ? "Tu as gagné la course ! 🌟" : mini.winner === "b" ? "Le robot est arrivé le premier. On recommence ?" : "Égalité ! Belle course !" : "À toi : choisis un pion blanc et avance-le vers l’autre côté.";
    for (let r=0;r<8;r++) for(let c=0;c<8;c++) {
      const square=document.createElement("button"); square.type="button"; square.className=`square ${(r+c)%2?"dark":"light"}`; square.dataset.rc=`${r},${c}`;
      if(mini.board[r][c]) square.textContent=mini.board[r][c]==="w"?"♙":"♟";
      if(miniSelected?.r===r&&miniSelected?.c===c) square.classList.add("selected");
      else if(miniSelected&&pawnTargets(miniSelected.r,miniSelected.c,"w").some((target)=>target.r===r&&target.c===c)) square.classList.add("target");
      square.addEventListener("click",()=>pawnClick(r,c)); root.append(square);
    }
  }
}

function pawnTargets(r,c,color) {
  const dir=color==="w"?-1:1, next=r+dir, board=mini.board, targets=[];
  if(next<0||next>7)return targets;
  if(!board[next][c]) { targets.push({r:next,c}); const start=color==="w"?6:1, twice=r+2*dir; if(r===start&&!board[twice][c])targets.push({r:twice,c}); }
  for(const dc of [-1,1]) { const cc=c+dc; if(cc>=0&&cc<8&&board[next][cc]&&board[next][cc]!==color)targets.push({r:next,c:cc}); }
  return targets;
}

function pawnClick(r,c) {
  if(mini.done||mini.winner)return;
  const piece=mini.board[r][c];
  if(miniSelected) {
    const target=pawnTargets(miniSelected.r,miniSelected.c,"w").find((p)=>p.r===r&&p.c===c);
    if(target) { const from=miniSelected; mini.board[r][c]="w"; mini.board[from.r][from.c]=null; miniSelected=null;
      if(r===0){mini.winner="w";mini.done=true;awardStars(3);} else computerPawnMove(); renderMini(); return; }
  }
  if(piece==="w")miniSelected={r,c}; else miniSelected=null;
  renderMini();
}

function computerPawnMove() {
  const options=[]; for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(mini.board[r][c]==="b")for(const to of pawnTargets(r,c,"b"))options.push({from:{r,c},to,capture:!!mini.board[to.r][to.c]});
  options.sort((a,b)=>Number(b.capture)-Number(a.capture)||b.to.r-a.to.r);
  if(!options.length){mini.done=true;mini.winner="w";awardStars(3);return;}
  const move=options[0]; mini.board[move.to.r][move.to.c]="b"; mini.board[move.from.r][move.from.c]=null;
  if(move.to.r===7){mini.winner="b";mini.done=true;}
}

function queenClick(r,c) {
  if(mini.done)return;
  if(miniSelected) {
    const dr=r-mini.queen.r,dc=c-mini.queen.c,legal=dr===0||dc===0||Math.abs(dr)===Math.abs(dc);
    if(legal&&(dr!==0||dc!==0)) {
      mini.queen={r,c};mini.moves++;mini.stars=mini.stars.filter(([rr,cc])=>rr!==r||cc!==c);miniSelected=null;if(!mini.stars.length){mini.done=true;awardStars(3);}renderMini();return;
    }
  }
  if(mini.queen.r===r&&mini.queen.c===c)miniSelected={r,c};else miniSelected=null;
  renderMini();
}
