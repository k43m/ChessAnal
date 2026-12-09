import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const openings = {
  london: { name: "Système de Londres · Blancs", color: "w", line: "d2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3 b8c6 b1d2 f8e7 f1d3 e8g8 e1g1 b7b6 h2h3 c8b7" },
  caro: { name: "Défense Caro-Kann · Noirs", color: "b", line: "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 b1c3 e7e6 g1f3 b8d7 f1d3 f5g6 e1g1 g8e7 h2h4 h7h6 h4h5 g6h7" },
  sicilian: { name: "Défense sicilienne · Noirs", color: "b", line: "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6 f2f3 f8e7" },
  french: { name: "Défense française · Noirs", color: "b", line: "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4 c7c5 g1f3 b8c6 c1e3 d8b6 d1d2 b6b2" },
  italian: { name: "Partie italienne · Blancs", color: "w", line: "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 c1d2 b4d2 b1d2" }
};
const symbols = {k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const $ = (id) => document.getElementById(id);
let game = null, drill = null, targetMoves = 8, userMoves = 0, onLine = true, scores = [], history = [], phase = "opening", selectedSquare = null;

for (const [key, value] of Object.entries(openings)) $("opening").add(new Option(value.name, key));
$("limit").addEventListener("input", () => $("limit-value").value = $("limit").value);
$("start").addEventListener("click", startDrill);
$("continue").addEventListener("click", () => { phase = "game"; $("continue").hidden = true; $("phase-title").textContent = "Partie libre"; $("status").textContent = "Note figée. L'adversaire joue des coups légaux au hasard."; render(); });
$("reset").addEventListener("click", resetDrill);
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); window.installPrompt = event; $("install").hidden = false; });
$("install").addEventListener("click", async () => { if (window.installPrompt) { await window.installPrompt.prompt(); window.installPrompt = null; $("install").hidden = true; } });
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});

function startDrill() {
  drill = openings[$("opening").value]; targetMoves = Number($("limit").value); userMoves = 0; onLine = true; scores = []; history = []; phase = "opening"; game = new Chess();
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
function playMove() {
  const san = $("move").value; if (!san) return;
  const expected = expectedMove();
  const move = game.move(san); if (!move) return;
  history.push(move.san);
  if (phase === "opening") {
    const matched = expected && move.from === expected.from && move.to === expected.to;
    scores.push(matched ? 100 : 0); userMoves++;
    if (!matched) onLine = false;
  }
  if (!game.isGameOver()) opponentReply();
  render();
  if (phase === "opening" && userMoves >= targetMoves) { phase = "complete"; $("phase-title").textContent = "Bilan de l'ouverture"; $("continue").hidden = false; }
}
function opponentReply() {
  if (onLine) {
    const uci = drill.line.split(" ")[game.history({verbose:true}).length];
    if (uci) { const reply = makeUci(uci); if (reply) return; onLine = false; }
  }
  const choices = game.moves();
  if (choices.length) { const reply = game.move(choices[Math.floor(Math.random() * choices.length)]); history.push(reply.san); }
}
function render() {
  const board = game.board(), root = $("board"); root.replaceChildren();
  const reverse = drill.color === "b";
  for (let row=0; row<8; row++) for (let col=0; col<8; col++) {
    const r = reverse ? 7-row : row, c = reverse ? 7-col : col, piece = board[r][c], square = document.createElement("div");
    square.className = `square ${(r+c)%2 ? "dark" : "light"}`;
    if (piece) { const glyph = symbols[piece.type]; square.textContent = piece.color === "w" ? glyph.replace(/[♚♛♜♝♞♟]/, (p) => ({"♚":"♔","♛":"♕","♜":"♖","♝":"♗","♞":"♘","♟":"♙"}[p])) : glyph; }
    root.append(square);
  }
  const options = game.moves(); $("move").replaceChildren(...options.map((san) => new Option(san, san)));
  const expected = expectedMove();
  $("status").textContent = phase === "opening" && expected && onLine ? `Repère théorique : ${expected.san}` : phase === "opening" && !onLine ? "Hors de la ligne de référence : continue à jouer." : phase === "game" ? "Choisis ton prochain coup." : "Ouverture terminée.";
  $("progress").textContent = `${Math.min(userMoves,targetMoves)}/${targetMoves}`;
  $("score").textContent = scores.length ? `${Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)}%` : "—";
  $("move-log").innerHTML = `<strong>Coups :</strong> ${history.join(" ")}`;
  $("play").hidden = game.isGameOver() || phase === "complete";
  if (game.isGameOver()) $("status").textContent = `Partie terminée · ${game.isDraw() ? "Nulle" : "Échec et mat"}`;
}
function resetDrill() { game = null; drill = null; $("trainer").hidden = true; $("setup").hidden = false; }
