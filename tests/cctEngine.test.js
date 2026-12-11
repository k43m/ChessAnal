import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CCT_SCAN_BONUS_NUTS,
  findChecks,
  findCaptures,
  findImmediateThreats,
  analyzeCct,
  createCctDrill,
} from '../src/drills/cctEngine.js';

test('findChecks detects all legal checking moves and checkmates', () => {
  // Back-rank mate available with Rd1-d8# and also Qa4-e8# or check
  const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  const checks = findChecks(fen);

  assert.equal(checks.length, 1);
  assert.equal(checks[0].uci, 'd1d8');
  assert.equal(checks[0].isCheckmate, true);
});

test('findCaptures detects regular captures, en passant, piece values, and hanging targets', () => {
  // White queen on d1 can capture undefended black rook on d5; white pawn on e5 can capture en passant d6
  const fen = '4k3/8/8/3rpP2/8/8/8/3QK3 w - e6 0 1';
  const captures = findCaptures(fen);

  const rookCap = captures.find((c) => c.uci === 'd1d5');
  assert.ok(rookCap, 'Expected Qxd5 capture to be found');
  assert.equal(rookCap.capturedPiece, 'r');
  assert.equal(rookCap.capturedValue, 5);
  assert.equal(rookCap.isTargetUndefended, true);
  assert.equal(rookCap.isHangingTarget, true);

  const epCap = captures.find((c) => c.uci === 'f5e6');
  assert.ok(epCap, 'Expected en passant fxe6 capture to be found');
  assert.equal(epCap.isEnPassant, true);
  assert.equal(epCap.capturedPiece, 'p');
  assert.equal(epCap.capturedValue, 1);
});

test('findImmediateThreats detects hanging pieces, lower-value attacks, and mate-in-1 threats', () => {
  // Open b-file: black rook on b8 attacks undefended white knight on b3.
  // Simultaneously, black rook on d8 threatens back-rank mate Rd1#.
  const threatFen = '1r1rk3/8/8/8/8/1N6/5PPP/6K1 w - - 0 1';
  const threats = findImmediateThreats(threatFen);

  const hangingKnight = threats.find((t) => t.kind === 'piece_threat' && t.targetSquare === 'b3');
  assert.ok(hangingKnight, 'Expected hanging knight on b3 to be detected');
  assert.equal(hangingKnight.isHanging, true);
  assert.equal(hangingKnight.targetPiece, 'n');
  assert.ok(hangingKnight.attackerSquares.includes('b8'));

  const mateThreat = threats.find((t) => t.kind === 'mate_threat');
  assert.ok(mateThreat, 'Expected immediate mate-in-1 threat Rd1# to be detected');
  assert.equal(mateThreat.to, 'd1');
  assert.equal(mateThreat.reason, 'mate_in_1');

  const summary = analyzeCct(threatFen).summary;
  assert.equal(summary.hasThreats, true);
  assert.ok(summary.threatCount >= 2);
});

test('Guided mode (<1000 Elo) spotlights non-spoiler squares and awards +5 scan bonus when all 3 chips scanned', () => {
  // White can capture hanging black rook on d5 with Qxd5 (best), or play a safe alt Kf1
  const fen = '4k3/8/8/3r4/8/8/6PP/3Q2K1 w - - 0 1';
  const guidedDrill = createCctDrill({
    fen,
    bestMoves: ['d1d5'],
    safeAlts: ['g1f1'],
    eloBand: 800,
  });

  assert.equal(guidedDrill.getState().guided, true);

  const checkScan = guidedDrill.scanChip('checks');
  assert.equal(checkScan.ok, true);
  assert.ok(checkScan.spotlightSquares.includes('d1'));
  assert.equal(checkScan.hintKey, 'cct.guided_hint_check');

  const capScan = guidedDrill.scanChip('captures');
  assert.ok(capScan.spotlightSquares.includes('d5'));
  assert.equal(capScan.allScanned, false);

  const threatScan = guidedDrill.scanChip('threats');
  assert.equal(threatScan.allScanned, true);

  const evalRes = guidedDrill.evaluateDrillMove({ from: 'd1', to: 'd5' });
  assert.equal(evalRes.ok, true);
  assert.equal(evalRes.solved, true);
  assert.equal(evalRes.firstTry, true);
  assert.equal(evalRes.classification, 'brilliant');
  assert.equal(evalRes.mascotState, 'happy');
  assert.equal(evalRes.scanBonusNuts, CCT_SCAN_BONUS_NUTS);
  assert.equal(evalRes.xpEarned, 15);
  assert.equal(evalRes.nutsEarned, 15);
});

test('Solo mode (1000-1400 Elo) omits chip spotlights unless Hint is requested', () => {
  const fen = '4k3/8/8/3r4/8/8/6PP/3Q2K1 w - - 0 1';
  const soloDrill = createCctDrill({
    fen,
    bestMoves: ['d1d5'],
    eloBand: 1150,
  });

  assert.equal(soloDrill.getState().guided, false);
  const capScan = soloDrill.scanChip('captures');
  assert.deepEqual(capScan.spotlightSquares, []);

  const hint = soloDrill.requestHint();
  assert.equal(hint.mascotState, 'thinking');
  assert.deepEqual(hint.arrows, [{ from: 'd1', to: 'd5', kind: 'hint' }]);
});

test('classifies safe alternative (good_alt -> free retry) and blunder (shocked + arrows + mistake callback)', () => {
  const fen = '4k3/8/8/3r4/8/8/6PP/3Q2K1 w - - 0 1';
  const loggedMistakes = [];
  const drill = createCctDrill({
    fen,
    bestMoves: ['d1d5'],
    safeAlts: ['g1f1'],
    eloBand: 'under_800',
    onMistake: (mistake) => loggedMistakes.push(mistake),
  });

  // Safe alternative gives free retry without logging a blunder
  const altRes = drill.evaluateDrillMove({ from: 'g1', to: 'f1' });
  assert.equal(altRes.ok, true);
  assert.equal(altRes.classification, 'good_alt');
  assert.equal(altRes.mascotState, 'thinking');
  assert.equal(altRes.allowRetry, true);
  assert.equal(altRes.loggedMistake, false);
  assert.equal(loggedMistakes.length, 0);

  // Blunder (hanging queen to d5 rook via Qd4) triggers shocked state, danger + hint arrows, and mistake log
  const blunderRes = drill.evaluateDrillMove({ from: 'd1', to: 'd4' });
  assert.equal(blunderRes.ok, true);
  assert.equal(blunderRes.classification, 'blunder');
  assert.equal(blunderRes.mascotState, 'shocked');
  assert.equal(blunderRes.allowRetry, true);
  assert.equal(blunderRes.loggedMistake, true);
  assert.equal(loggedMistakes.length, 1);
  assert.equal(loggedMistakes[0].playedMove, 'd1d4');
  assert.ok(blunderRes.arrows.some((a) => a.kind === 'blunder'));
  assert.ok(blunderRes.arrows.some((a) => a.kind === 'hint' && a.from === 'd1' && a.to === 'd5'));

  // Solving after blunder still succeeds ('best') with retry reward and zero scan bonus
  const retrySolve = drill.evaluateDrillMove({ from: 'd1', to: 'd5' });
  assert.equal(retrySolve.solved, true);
  assert.equal(retrySolve.firstTry, false);
  assert.equal(retrySolve.classification, 'best');
  assert.equal(retrySolve.mascotState, 'happy');
  assert.equal(retrySolve.scanBonusNuts, 0);
});
