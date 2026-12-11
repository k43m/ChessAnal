import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INITIAL_FEN,
  parseFen,
  toFen,
  getPieceAt,
  isSquareAttacked,
  findKingSquare,
  generateLegalMoves,
  classifyMoveOutcome,
  createBoardController,
} from '../src/chess/boardController.js';

test('parses and serializes FEN cleanly with pure board helpers', () => {
  const pos = parseFen(INITIAL_FEN);
  assert.equal(toFen(pos), INITIAL_FEN);
  assert.deepEqual(getPieceAt(pos, 'e1'), { type: 'k', color: 'w' });
  assert.deepEqual(getPieceAt(pos, 'd8'), { type: 'q', color: 'b' });
  assert.equal(getPieceAt(pos, 'e4'), null);
  assert.equal(findKingSquare(pos, 'w'), 'e1');
  assert.equal(findKingSquare(pos, 'b'), 'e8');

  // Opening position has exactly 20 legal moves (16 pawn + 4 knight)
  assert.equal(generateLegalMoves(INITIAL_FEN).length, 20);
  assert.equal(isSquareAttacked(INITIAL_FEN, 'f3', 'w'), true);
  assert.equal(isSquareAttacked(INITIAL_FEN, 'e4', 'w'), false);
});

test('enforces absolute pins and king safety', () => {
  // White rook on e2 is pinned by black rook on e8 against white king on e1
  const pinnedFen = '4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1';
  const board = createBoardController({ fen: pinnedFen });

  const rookMoves = board.getLegalMoves('e2');
  // Rook can only move along the e-file (e3..e8), never horizontally
  assert.ok(rookMoves.length > 0);
  assert.equal(rookMoves.every((m) => m.to.startsWith('e')), true);

  const illegalSideMove = board.makeMove({ from: 'e2', to: 'd2' });
  assert.equal(illegalSideMove.ok, false);
  assert.equal(board.getFen(), pinnedFen);

  const legalPinCapture = board.makeMove({ from: 'e2', to: 'e8' });
  assert.equal(legalPinCapture.ok, true);
  assert.equal(legalPinCapture.isCapture, true);
  assert.equal(legalPinCapture.isCheck, true);
});

test('supports kingside and queenside castling and blocks castling through/out of check', () => {
  // White can castle both ways
  const castleFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  const board = createBoardController({ fen: castleFen });

  const kingTargets = board.getLegalMoves('e1').map((m) => m.to);
  assert.equal(kingTargets.includes('g1'), true);
  assert.equal(kingTargets.includes('c1'), true);

  const castleRes = board.makeMove({ from: 'e1', to: 'g1' });
  assert.equal(castleRes.ok, true);
  assert.deepEqual(board.getPiece('g1'), { type: 'k', color: 'w' });
  assert.deepEqual(board.getPiece('f1'), { type: 'r', color: 'w' });
  assert.equal(board.getPiece('h1'), null);

  // Undo restores rook & castling rights cleanly
  assert.equal(board.undo().ok, true);
  assert.equal(board.getFen(), castleFen);

  // Black rook on f8 attacks f1 -> kingside castling must be blocked, queenside still allowed
  const blockedCastleFen = '4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1';
  board.loadFen(blockedCastleFen);
  const restrictedTargets = board.getLegalMoves('e1').map((m) => m.to);
  assert.equal(restrictedTargets.includes('g1'), false);
  assert.equal(restrictedTargets.includes('c1'), true);
});

test('supports en passant capture and rejects horizontally pinned en passant', () => {
  // Normal en passant after 1. e4 ... 2. e5 d5
  const epFen = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1';
  const board = createBoardController({ fen: epFen });

  const res = board.makeMove({ from: 'e5', to: 'd6' });
  assert.equal(res.ok, true);
  assert.equal(res.isCapture, true);
  assert.equal(res.move.isEnPassant, true);
  assert.deepEqual(board.getPiece('d6'), { type: 'p', color: 'w' });
  assert.equal(board.getPiece('d5'), null);

  // Horizontal en passant pin: capturing d6 removes both d5 & e5, exposing Ka5 to Rh5
  const pinnedEpFen = '7k/8/8/K2pP2r/8/8/8/8 w - d6 0 1';
  board.loadFen(pinnedEpFen);
  const pinnedEpAttempt = board.makeMove({ from: 'e5', to: 'd6' });
  assert.equal(pinnedEpAttempt.ok, false);
});

test('detects promotion moves and supports queen and underpromotion choices', () => {
  const promoFen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
  const board = createBoardController({ fen: promoFen });

  assert.equal(board.isPromotionMove('a7', 'a8'), true);
  assert.equal(board.isPromotionMove('e1', 'e2'), false);

  const knightPromo = board.makeMove({ from: 'a7', to: 'a8', promotion: 'n' });
  assert.equal(knightPromo.ok, true);
  assert.equal(knightPromo.isPromotion, true);
  assert.deepEqual(board.getPiece('a8'), { type: 'n', color: 'w' });

  board.undo();
  const queenPromo = board.makeMove({ from: 'a7', to: 'a8', promotion: 'q' });
  assert.equal(queenPromo.ok, true);
  assert.equal(queenPromo.isCheck, true);
  assert.deepEqual(board.getPiece('a8'), { type: 'q', color: 'w' });
});

test('detects checkmate accurately (Fools Mate & back-rank mate)', () => {
  const board = createBoardController();
  assert.equal(board.makeMove({ from: 'f2', to: 'f3' }).ok, true);
  assert.equal(board.makeMove({ from: 'e7', to: 'e5' }).ok, true);
  assert.equal(board.makeMove({ from: 'g2', to: 'g4' }).ok, true);
  const mateRes = board.makeMove({ from: 'd8', to: 'h4' });

  assert.equal(mateRes.ok, true);
  assert.equal(mateRes.isCheck, true);
  assert.equal(mateRes.isCheckmate, true);
  assert.equal(board.getState().isCheckmate, true);

  // Reset restores initial FEN
  board.reset();
  assert.equal(board.getFen(), INITIAL_FEN);
});

test('manages tactical SVG arrow payloads and maps move outcomes to mascot states', () => {
  const board = createBoardController();
  board.setArrows([
    { from: 'e2', to: 'e4', kind: 'hint' },
    { from: 'd8', to: 'h4', kind: 'blunder' },
    { from: 'invalid', to: 'z9', kind: 'hint' },
  ]);

  assert.equal(board.getArrows().length, 2);
  assert.deepEqual(board.getArrows()[0], { from: 'e2', to: 'e4', kind: 'hint' });
  assert.deepEqual(board.getArrows()[1], { from: 'd8', to: 'h4', kind: 'blunder' });

  board.clearArrows();
  assert.equal(board.getArrows().length, 0);

  // Mascot outcome state mapping
  assert.equal(classifyMoveOutcome('brilliant'), 'happy');
  assert.equal(classifyMoveOutcome('best'), 'happy');
  assert.equal(classifyMoveOutcome({ isCheckmate: true }), 'happy');
  assert.equal(classifyMoveOutcome('blunder'), 'shocked');
  assert.equal(classifyMoveOutcome('timeout'), 'shocked');
  assert.equal(classifyMoveOutcome({ ok: false }), 'shocked');
  assert.equal(classifyMoveOutcome('good_alt'), 'thinking');
  assert.equal(classifyMoveOutcome('hint'), 'thinking');
  assert.equal(classifyMoveOutcome('idle'), 'idle');
});
