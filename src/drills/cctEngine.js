/**
 * ChessNuts C.C.T. (Checks, Captures, Threats) Engine & Drill Evaluator (Spec 03)
 *
 * Powers interactive C.C.T. tactical scanning, guided vs. solo radar spotlights,
 * +5 Nut full-scan bonus tracking, and Blunder Radar move classification with
 * danger arrows and mistake-queue logging.
 */

import {
  PIECE_VALUES,
  parseFen,
  clonePosition,
  oppositeColor,
  coordsToSquare,
  findKingSquare,
  getAttackersOfSquare,
  isSquareAttacked,
  isInCheck,
  isCheckmate,
  applyMoveToPosition,
  generateLegalMoves,
} from '../chess/boardController.js';

export const CCT_CHIPS = Object.freeze(['checks', 'captures', 'threats']);

export const CCT_HINT_KEYS = Object.freeze({
  checks: 'cct.guided_hint_check',
  captures: 'cct.guided_hint_capture',
  threats: 'cct.guided_hint_threat',
});

export const CCT_SCAN_BONUS_NUTS = 5;

const SKILL_BAND_TO_ELO = Object.freeze({
  brand_new: 600,
  under_800: 800,
  '800_to_1100': 1000,
  '1100_to_1400': 1250,
});

function resolveElo(eloBand) {
  if (typeof eloBand === 'number' && Number.isFinite(eloBand)) {
    return eloBand;
  }
  if (typeof eloBand === 'string' && Object.prototype.hasOwnProperty.call(SKILL_BAND_TO_ELO, eloBand)) {
    return SKILL_BAND_TO_ELO[eloBand];
  }
  return 800;
}

/**
 * Normalize a move specifier (`'e2e4'`, `'e7e8q'`, or `{ from, to, promotion }`) to UCI string.
 *
 * @param {string | { from: string, to: string, promotion?: string }} moveSpec
 * @returns {string | null}
 */
function normalizeMoveUci(moveSpec) {
  if (typeof moveSpec === 'string') {
    const trimmed = moveSpec.trim().toLowerCase();
    return trimmed.length === 4 || trimmed.length === 5 ? trimmed : null;
  }
  if (moveSpec && typeof moveSpec === 'object' && moveSpec.from && moveSpec.to) {
    const from = String(moveSpec.from).trim().toLowerCase();
    const to = String(moveSpec.to).trim().toLowerCase();
    const promo = moveSpec.promotion ? String(moveSpec.promotion).trim().toLowerCase() : '';
    return `${from}${to}${promo}`;
  }
  return null;
}

function moveMatchesList(move, uciList) {
  const fullUci = move.uci.toLowerCase();
  const baseUci = `${move.from}${move.to}`.toLowerCase();
  return uciList.some((entry) => {
    if (entry.length === 5) return entry === fullUci;
    return entry === baseUci;
  });
}

/**
 * Find all legal moves for the side to move that deliver check.
 *
 * @param {string} fen
 */
export function findChecks(fen) {
  const pos = parseFen(fen);
  const enemy = oppositeColor(pos.turn);
  const legalMoves = generateLegalMoves(pos);
  const checks = [];

  for (const move of legalMoves) {
    const nextPos = applyMoveToPosition(pos, move);
    if (isInCheck(nextPos, enemy)) {
      checks.push({
        from: move.from,
        to: move.to,
        uci: move.uci,
        piece: move.piece,
        promotion: move.promotion,
        isCapture: move.isCapture,
        isCheckmate: isCheckmate(nextPos),
      });
    }
  }

  return checks;
}

/**
 * Find all legal captures for the side to move (including en passant),
 * annotated with captured piece value and hanging-target flags.
 *
 * @param {string} fen
 */
export function findCaptures(fen) {
  const pos = parseFen(fen);
  const enemy = oppositeColor(pos.turn);
  const legalMoves = generateLegalMoves(pos);
  const captures = [];

  for (const move of legalMoves) {
    if (!move.isCapture || !move.captured) continue;
    const capturedValue = PIECE_VALUES[move.captured] ?? 0;
    const attackerValue = PIECE_VALUES[move.piece] ?? 0;
    const targetDefended = isSquareAttacked(pos, move.to, enemy);
    const isHangingTarget = !targetDefended || capturedValue > attackerValue;

    captures.push({
      from: move.from,
      to: move.to,
      uci: move.uci,
      piece: move.piece,
      promotion: move.promotion,
      capturedPiece: move.captured,
      capturedValue,
      attackerValue,
      isEnPassant: move.isEnPassant,
      isTargetUndefended: !targetDefended,
      isHangingTarget,
    });
  }

  captures.sort((a, b) => b.capturedValue - a.capturedValue || a.attackerValue - b.attackerValue);
  return captures;
}

/**
 * Detect immediate opponent threats against the side to move:
 * - Undefended (hanging) pieces currently attacked by the opponent
 * - Pieces attacked by a lower-value opponent piece
 * - Outnumbered pieces (more opponent attackers than friendly defenders)
 * - Immediate mate-in-1 threats if the opponent were to move next
 *
 * @param {string} fen
 */
export function findImmediateThreats(fen) {
  const pos = parseFen(fen);
  const us = pos.turn;
  const them = oppositeColor(us);
  const threats = [];

  // 1. Check immediate mate-in-1 threats if opponent had the move (skip when opponent is in check)
  if (!isInCheck(pos, them)) {
    const nullTurnPos = clonePosition(pos);
    nullTurnPos.turn = them;
    nullTurnPos.enPassant = null;

    const oppMoves = generateLegalMoves(nullTurnPos);
    const ourKingSq = findKingSquare(pos, us);
    const seenMateUcis = new Set();

    for (const oppMove of oppMoves) {
      const afterOpp = applyMoveToPosition(nullTurnPos, oppMove);
      if (isCheckmate(afterOpp) && !seenMateUcis.has(oppMove.uci)) {
        seenMateUcis.add(oppMove.uci);
        threats.push({
          kind: 'mate_threat',
          from: oppMove.from,
          to: oppMove.to,
          uci: oppMove.uci,
          targetSquare: ourKingSq,
          targetPiece: 'k',
          targetValue: 100,
          attackerSquares: [oppMove.from],
          reason: 'mate_in_1',
          isHanging: false,
        });
      }
    }
  }

  // 2. Scan our non-king pieces for hanging / unfavorable attacks
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = pos.board[row][col];
      if (!piece || piece.color !== us || piece.type === 'k') continue;

      const square = coordsToSquare(row, col);
      const attackers = getAttackersOfSquare(pos, square, them);
      if (attackers.length === 0) continue;

      const defenders = getAttackersOfSquare(pos, square, us);
      const pieceValue = PIECE_VALUES[piece.type] ?? 0;
      const minAttackerValue = Math.min(
        ...attackers.map((a) => PIECE_VALUES[a.piece.type] ?? 0)
      );

      const isHanging = defenders.length === 0;
      const attackedByLesser = minAttackerValue > 0 && pieceValue > minAttackerValue;
      const outnumbered = attackers.length > defenders.length;

      if (isHanging || attackedByLesser || outnumbered) {
        const reason = isHanging
          ? 'hanging'
          : attackedByLesser
            ? 'attacked_by_lesser'
            : 'outnumbered';

        threats.push({
          kind: 'piece_threat',
          targetSquare: square,
          targetPiece: piece.type,
          targetValue: pieceValue,
          attackerSquares: attackers.map((a) => a.square),
          defenderCount: defenders.length,
          attackerCount: attackers.length,
          reason,
          isHanging,
        });
      }
    }
  }

  threats.sort((a, b) => b.targetValue - a.targetValue);
  return threats;
}

/**
 * Perform a full C.C.T. (Checks, Captures, Threats) tactical scan of a FEN position.
 *
 * @param {string} fen
 */
export function analyzeCct(fen) {
  const checks = findChecks(fen);
  const captures = findCaptures(fen);
  const threats = findImmediateThreats(fen);

  return {
    checks,
    captures,
    threats,
    summary: {
      checkCount: checks.length,
      captureCount: captures.length,
      threatCount: threats.length,
      hasChecks: checks.length > 0,
      hasCaptures: captures.length > 0,
      hasThreats: threats.length > 0,
    },
  };
}

/**
 * Find the most illustrative opponent punishment arrow after a blunder move.
 */
function findBlunderPunishmentArrow(posAfterBlunder) {
  const oppMoves = generateLegalMoves(posAfterBlunder);
  if (oppMoves.length === 0) return null;

  // Prefer immediate checkmate punishment
  for (const m of oppMoves) {
    const after = applyMoveToPosition(posAfterBlunder, m);
    if (isCheckmate(after)) {
      return { from: m.from, to: m.to, kind: 'blunder' };
    }
  }

  // Next prefer highest-value capture
  let bestCap = null;
  let bestCapValue = -1;
  for (const m of oppMoves) {
    if (!m.isCapture || !m.captured) continue;
    const val = PIECE_VALUES[m.captured] ?? 0;
    if (val > bestCapValue) {
      bestCapValue = val;
      bestCap = m;
    }
  }
  if (bestCap) {
    return { from: bestCap.from, to: bestCap.to, kind: 'blunder' };
  }

  // Otherwise any checking reply
  const victim = oppositeColor(posAfterBlunder.turn);
  for (const m of oppMoves) {
    const after = applyMoveToPosition(posAfterBlunder, m);
    if (isInCheck(after, victim)) {
      return { from: m.from, to: m.to, kind: 'blunder' };
    }
  }

  return null;
}

/**
 * Create an interactive C.C.T. drill instance with Guided/Solo chip radar,
 * +5 Nut full-scan bonus tracking, and Blunder Radar evaluation.
 *
 * @param {object} config
 * @param {string} config.fen
 * @param {Array<string | { from: string, to: string, promotion?: string }>} [config.bestMoves=[]]
 * @param {Array<string | { from: string, to: string, promotion?: string }>} [config.safeAlts=[]]
 * @param {number | string} [config.eloBand=800]
 * @param {boolean} [config.guided] Defaults to `true` when Elo < 1000, `false` for 1000–1400.
 * @param {(mistake: object) => void} [config.onMistake]
 */
export function createCctDrill({
  fen,
  bestMoves = [],
  safeAlts = [],
  eloBand = 800,
  guided,
  onMistake = null,
} = {}) {
  const position = parseFen(fen);
  const elo = resolveElo(eloBand);
  const isGuided = typeof guided === 'boolean' ? guided : elo < 1000;
  const normalizedBest = bestMoves.map(normalizeMoveUci).filter(Boolean);
  const normalizedSafeAlts = safeAlts.map(normalizeMoveUci).filter(Boolean);
  const analysis = analyzeCct(fen);

  const scanned = {
    checks: false,
    captures: false,
    threats: false,
  };

  let attempts = 0;
  let blunderCount = 0;
  let solved = false;
  let hintUsed = false;

  function areAllScanned() {
    return scanned.checks && scanned.captures && scanned.threats;
  }

  function getSpotlightSquaresForChip(chip) {
    if (!isGuided) return [];
    if (chip === 'checks') {
      // Non-spoiler radar: spotlight pieces capable of delivering a check
      return Array.from(new Set(analysis.checks.map((c) => c.from)));
    }
    if (chip === 'captures') {
      // Non-spoiler radar: spotlight enemy pieces available to capture
      return Array.from(new Set(analysis.captures.map((c) => c.to)));
    }
    if (chip === 'threats') {
      // Spotlight friendly squares currently under immediate threat
      return Array.from(
        new Set(analysis.threats.map((t) => t.targetSquare).filter(Boolean))
      );
    }
    return [];
  }

  /**
   * Tap/toggle one of the 3 C.C.T. scan chips (`checks`, `captures`, `threats`).
   *
   * @param {'checks' | 'captures' | 'threats'} chip
   */
  function scanChip(chip) {
    if (!CCT_CHIPS.includes(chip)) {
      return {
        ok: false,
        chip,
        guided: isGuided,
        scanned: { ...scanned },
        allScanned: areAllScanned(),
        spotlightSquares: [],
        hintKey: null,
      };
    }

    scanned[chip] = true;
    return {
      ok: true,
      chip,
      guided: isGuided,
      scanned: { ...scanned },
      allScanned: areAllScanned(),
      spotlightSquares: getSpotlightSquaresForChip(chip),
      hintKey: CCT_HINT_KEYS[chip],
    };
  }

  /**
   * Request an explicit coaching hint (also unlocks spotlights in Solo mode).
   */
  function requestHint() {
    hintUsed = true;
    const primary = normalizedBest[0];
    const arrows = primary
      ? [{ from: primary.slice(0, 2), to: primary.slice(2, 4), kind: 'hint' }]
      : [];
    const spotlightSquares = primary ? [primary.slice(0, 2)] : [];
    return {
      mascotState: 'thinking',
      arrows,
      spotlightSquares,
    };
  }

  /**
   * Evaluate a player's candidate move against the drill solution.
   *
   * @param {{ from: string, to: string, promotion?: string }} moveInput
   */
  function evaluateDrillMove({ from, to, promotion } = {}) {
    const fromSq = typeof from === 'string' ? from.trim().toLowerCase() : '';
    const toSq = typeof to === 'string' ? to.trim().toLowerCase() : '';
    const promo = typeof promotion === 'string' && promotion.trim()
      ? promotion.trim().toLowerCase()
      : undefined;

    const legalCandidates = generateLegalMoves(position, { square: fromSq }).filter(
      (m) => m.to === toSq
    );

    const legalMove = legalCandidates.length
      ? legalCandidates[0].isPromotion
        ? legalCandidates.find((m) => m.promotion === (promo || 'q')) || null
        : legalCandidates[0]
      : null;

    if (!legalMove) {
      return {
        ok: false,
        solved: false,
        firstTry: false,
        classification: 'illegal',
        mascotState: 'shocked',
        allowRetry: true,
        xpEarned: 0,
        nutsEarned: 0,
        scanBonusNuts: 0,
        allScanned: areAllScanned(),
        arrows: [],
        move: null,
        loggedMistake: false,
      };
    }

    // 1. Optimal / best move
    if (moveMatchesList(legalMove, normalizedBest)) {
      attempts += 1;
      const firstTry = attempts === 1 && blunderCount === 0;
      const allScannedNow = areAllScanned();
      const scanBonusNuts = firstTry && allScannedNow ? CCT_SCAN_BONUS_NUTS : 0;
      const xpEarned = firstTry ? 15 : 10;
      const nutsEarned = (firstTry ? 10 : 5) + scanBonusNuts;
      solved = true;

      return {
        ok: true,
        solved: true,
        firstTry,
        classification: firstTry ? 'brilliant' : 'best',
        mascotState: 'happy',
        allowRetry: false,
        xpEarned,
        nutsEarned,
        scanBonusNuts,
        allScanned: allScannedNow,
        arrows: [{ from: legalMove.from, to: legalMove.to, kind: 'best' }],
        move: legalMove,
        loggedMistake: false,
      };
    }

    // 2. Safe non-blunder alternative -> free retry, no blunder penalty
    if (moveMatchesList(legalMove, normalizedSafeAlts)) {
      return {
        ok: true,
        solved: false,
        firstTry: false,
        classification: 'good_alt',
        mascotState: 'thinking',
        allowRetry: true,
        xpEarned: 0,
        nutsEarned: 0,
        scanBonusNuts: 0,
        allScanned: areAllScanned(),
        arrows: [],
        move: legalMove,
        loggedMistake: false,
      };
    }

    // 3. Blunder -> shocked mascot, danger arrow + correction arrow, instant retry, log mistake
    attempts += 1;
    blunderCount += 1;

    const afterBlunder = applyMoveToPosition(position, legalMove);
    const arrows = [];
    const punishmentArrow = findBlunderPunishmentArrow(afterBlunder);
    if (punishmentArrow) {
      arrows.push(punishmentArrow);
    } else {
      arrows.push({ from: legalMove.from, to: legalMove.to, kind: 'blunder' });
    }
    if (normalizedBest[0]) {
      arrows.push({
        from: normalizedBest[0].slice(0, 2),
        to: normalizedBest[0].slice(2, 4),
        kind: 'hint',
      });
    }

    const mistakePayload = {
      fen,
      playedMove: legalMove.uci,
      bestMoves: [...normalizedBest],
      eloBand: elo,
      blunderCount,
      timestamp: Date.now(),
    };
    if (typeof onMistake === 'function') {
      onMistake(mistakePayload);
    }

    return {
      ok: true,
      solved: false,
      firstTry: false,
      classification: 'blunder',
      mascotState: 'shocked',
      allowRetry: true,
      xpEarned: 0,
      nutsEarned: 0,
      scanBonusNuts: 0,
      allScanned: areAllScanned(),
      arrows,
      move: legalMove,
      loggedMistake: true,
      mistake: mistakePayload,
    };
  }

  function getState() {
    return Object.freeze({
      fen,
      elo,
      guided: isGuided,
      scanned: Object.freeze({ ...scanned }),
      allScanned: areAllScanned(),
      attempts,
      blunderCount,
      solved,
      hintUsed,
      analysis,
    });
  }

  return Object.freeze({
    scanChip,
    toggleScanChip: scanChip,
    requestHint,
    evaluateDrillMove,
    getState,
  });
}

export default createCctDrill;
