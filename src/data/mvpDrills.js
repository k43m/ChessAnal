/**
 * ChessNuts Verified Starter Drill Pack (Spec 05 + V1.1 Two-Tier Openings + V1.5 Expansion)
 *
 * 28 legally verified, under-1400-calibrated chess drills across C.C.T. (7),
 * 5s Blunder Reflex (6), Two-Tier Opening Survival (10: 6 `under_1000` & 4 `1000_to_1400`),
 * and Essential Endgames (5).
 * Zero hardcoded user-facing copy — all text resolves through i18n keys.
 */

export const OPENING_TIERS = Object.freeze(['under_1000', '1000_to_1400']);

function drillKeys(id) {
  return {
    titleKey: `drills.${id}.title`,
    promptKey: `drills.${id}.prompt`,
    hintKey: `drills.${id}.hint`,
    explainBestKey: `drills.${id}.explain_best`,
    explainBlunderKey: `drills.${id}.explain_blunder`,
  };
}

export const MVP_DRILLS = Object.freeze([
  // ---- C.C.T. Tactical Scans (3) ----
  Object.freeze({
    id: 'cct_back_rank_mate',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 700,
    orientation: 'white',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    bestMoves: Object.freeze(['e1e8']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'e1', to: 'e8' }),
    ...drillKeys('cct_back_rank_mate'),
  }),
  Object.freeze({
    id: 'cct_royal_fork',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 900,
    orientation: 'white',
    fen: '4k3/5ppp/4q3/3N4/8/8/5PPP/6K1 w - - 0 1',
    bestMoves: Object.freeze(['d5c7']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'e6', to: 'd5' }),
    ...drillKeys('cct_royal_fork'),
  }),
  Object.freeze({
    id: 'cct_hanging_queen',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 650,
    orientation: 'white',
    fen: '4k3/5ppp/8/3q4/8/5N2/5PPP/3R2K1 w - - 0 1',
    bestMoves: Object.freeze(['d1d5']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'd5', to: 'd1' }),
    ...drillKeys('cct_hanging_queen'),
  }),
  Object.freeze({
    id: 'cct_pin_win_knight',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 800,
    orientation: 'white',
    fen: '4k3/ppp3pp/8/4n3/8/8/PPP3PP/3R2K1 w - - 0 1',
    bestMoves: Object.freeze(['d1e1']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'd1', to: 'e1' }),
    ...drillKeys('cct_pin_win_knight'),
  }),
  Object.freeze({
    id: 'cct_skewer_rook',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 850,
    orientation: 'white',
    fen: '6r1/pp5p/4k3/8/8/3B4/PP4PP/6K1 w - - 0 1',
    bestMoves: Object.freeze(['d3c4']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'd3', to: 'c4' }),
    ...drillKeys('cct_skewer_rook'),
  }),
  Object.freeze({
    id: 'cct_discovered_attack',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 950,
    orientation: 'white',
    fen: '4k3/pp3ppp/8/q1p1B3/8/8/PP3PPP/4R1K1 w - - 0 1',
    bestMoves: Object.freeze(['e5c3']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'e1', to: 'e8' }),
    ...drillKeys('cct_discovered_attack'),
  }),
  Object.freeze({
    id: 'cct_cluttered_free_knight',
    type: 'cct',
    track: 'blunder_radar',
    eloBand: 750,
    orientation: 'white',
    fen: 'r1bq1rk1/ppp2ppp/2npp3/2b5/2B1Pn2/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 8',
    bestMoves: Object.freeze(['c1f4']),
    safeAlts: Object.freeze([]),
    dangerArrow: Object.freeze({ from: 'c1', to: 'f4' }),
    ...drillKeys('cct_cluttered_free_knight'),
  }),

  // ---- 5-Second Blunder Reflex (6) ----
  Object.freeze({
    id: 'reflex_free_bishop',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 650,
    orientation: 'white',
    preFen: 'r1bqk2r/ppp2ppp/2np1n2/8/2B1P3/2N2N2/PPP2PPP/R1BQ1RK1 b kq - 0 6',
    opponentMove: Object.freeze({ from: 'c8', to: 'f5' }),
    fen: 'r2qk2r/ppp2ppp/2np1n2/5b2/2B1P3/2N2N2/PPP2PPP/R1BQ1RK1 w kq - 1 7',
    targetSquare: 'f5',
    bestMoves: Object.freeze(['e4f5']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_free_bishop'),
  }),
  Object.freeze({
    id: 'reflex_mate_threat',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 750,
    orientation: 'white',
    preFen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    opponentMove: Object.freeze({ from: 'a7', to: 'a6' }),
    fen: 'r1bqkbnr/1ppp1ppp/p1n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
    targetSquare: 'f7',
    bestMoves: Object.freeze(['h5f7']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_mate_threat'),
  }),
  Object.freeze({
    id: 'reflex_trapped_rook',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 800,
    orientation: 'white',
    preFen: 'r3r1k1/ppp2ppp/2np3n/8/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 8',
    opponentMove: Object.freeze({ from: 'e8', to: 'e4' }),
    fen: 'r5k1/ppp2ppp/2np3n/8/2B1r3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 9',
    targetSquare: 'e4',
    bestMoves: Object.freeze(['c3e4', 'd3e4']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_trapped_rook'),
  }),
  Object.freeze({
    id: 'reflex_hanging_queen',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 700,
    orientation: 'white',
    preFen: 'r1b2rk1/ppp2ppp/2np1q2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 8',
    opponentMove: Object.freeze({ from: 'f6', to: 'g5' }),
    fen: 'r1b2rk1/ppp2ppp/2np4/2b1p1q1/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 1 9',
    targetSquare: 'g5',
    bestMoves: Object.freeze(['c1g5', 'f3g5']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_hanging_queen'),
  }),
  Object.freeze({
    id: 'reflex_back_rank_drop',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 800,
    orientation: 'white',
    preFen: '3r2k1/5ppp/8/8/8/8/5PPP/4R1K1 b - - 0 1',
    opponentMove: Object.freeze({ from: 'd8', to: 'd3' }),
    fen: '6k1/5ppp/8/8/8/3r4/5PPP/4R1K1 w - - 1 2',
    targetSquare: 'e8',
    bestMoves: Object.freeze(['e1e8']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_back_rank_drop'),
  }),
  Object.freeze({
    id: 'reflex_free_knight',
    type: 'reflex',
    track: 'blunder_radar',
    eloBand: 650,
    orientation: 'white',
    preFen: 'r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N1P/PPP2PP1/R1BQ1RK1 b kq - 0 7',
    opponentMove: Object.freeze({ from: 'f6', to: 'g4' }),
    fen: 'r1bqk2r/ppp2ppp/2np4/2b1p3/2B1P1n1/2NP1N1P/PPP2PP1/R1BQ1RK1 w kq - 1 8',
    targetSquare: 'g4',
    bestMoves: Object.freeze(['h3g4']),
    safeAlts: Object.freeze([]),
    ...drillKeys('reflex_free_knight'),
  }),

  // ---- Two-Tier Opening Survival (10: 6 under_1000 + 4 1000_to_1400) ----
  // Tier 1: under_1000 — Anti-Chaos & Survival (6)
  Object.freeze({
    id: 'open_u1000_stop_wayward_e5',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 650,
    orientation: 'black',
    preFen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
    opponentMove: Object.freeze({ from: 'd1', to: 'h5' }),
    fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2',
    bestMoves: Object.freeze(['b8c6']),
    safeAlts: Object.freeze(['d7d6', 'd8e7']),
    ...drillKeys('open_u1000_stop_wayward_e5'),
  }),
  Object.freeze({
    id: 'open_u1000_crush_scholars_mate',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 750,
    orientation: 'black',
    preFen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3',
    opponentMove: Object.freeze({ from: 'f1', to: 'c4' }),
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    bestMoves: Object.freeze(['g7g6']),
    safeAlts: Object.freeze(['d8e7', 'd8f6']),
    ...drillKeys('open_u1000_crush_scholars_mate'),
  }),
  Object.freeze({
    id: 'open_u1000_defend_fried_liver',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 850,
    orientation: 'black',
    preFen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    opponentMove: Object.freeze({ from: 'f3', to: 'g5' }),
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
    bestMoves: Object.freeze(['d7d5']),
    safeAlts: Object.freeze([]),
    ...drillKeys('open_u1000_defend_fried_liver'),
  }),
  Object.freeze({
    id: 'open_u1000_punish_damiano',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 750,
    orientation: 'white',
    preFen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    opponentMove: Object.freeze({ from: 'f7', to: 'f6' }),
    fen: 'rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3',
    bestMoves: Object.freeze(['f3e5']),
    safeAlts: Object.freeze(['f1c4', 'd2d4']),
    ...drillKeys('open_u1000_punish_damiano'),
  }),
  Object.freeze({
    id: 'open_u1000_crush_englund',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 850,
    orientation: 'white',
    preFen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1',
    opponentMove: Object.freeze({ from: 'e7', to: 'e5' }),
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq e6 0 2',
    bestMoves: Object.freeze(['d4e5']),
    safeAlts: Object.freeze(['e2e3']),
    ...drillKeys('open_u1000_crush_englund'),
  }),
  Object.freeze({
    id: 'open_u1000_golden_castle',
    type: 'opening',
    track: 'opening_survival',
    tier: 'under_1000',
    eloBand: 700,
    orientation: 'white',
    preFen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    opponentMove: Object.freeze({ from: 'f8', to: 'c5' }),
    fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    bestMoves: Object.freeze(['e1g1']),
    safeAlts: Object.freeze(['c2c3', 'd2d3', 'b1c3']),
    ...drillKeys('open_u1000_golden_castle'),
  }),

  // Tier 2: 1000_to_1400 — Club Repertoire Builder (4)
  Object.freeze({
    id: 'open_1000_london_vs_c5',
    type: 'opening',
    track: 'opening_survival',
    tier: '1000_to_1400',
    eloBand: 1100,
    orientation: 'white',
    preFen: 'rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR b KQkq - 0 3',
    opponentMove: Object.freeze({ from: 'c7', to: 'c5' }),
    fen: 'rnbqkb1r/pp2pppp/5n2/2pp4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq c6 0 4',
    bestMoves: Object.freeze(['c2c3']),
    safeAlts: Object.freeze(['g1f3', 'b1d2']),
    ...drillKeys('open_1000_london_vs_c5'),
  }),
  Object.freeze({
    id: 'open_1000_london_vs_qb6',
    type: 'opening',
    track: 'opening_survival',
    tier: '1000_to_1400',
    eloBand: 1200,
    orientation: 'white',
    preFen: 'r1bqkbnr/pp2pppp/2n5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR b KQkq - 0 4',
    opponentMove: Object.freeze({ from: 'd8', to: 'b6' }),
    fen: 'r1b1kbnr/pp2pppp/1qn5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5',
    bestMoves: Object.freeze(['d1b3']),
    safeAlts: Object.freeze(['d1c2', 'd1c1']),
    ...drillKeys('open_1000_london_vs_qb6'),
  }),
  Object.freeze({
    id: 'open_1000_carokann_advance_bf5',
    type: 'opening',
    track: 'opening_survival',
    tier: '1000_to_1400',
    eloBand: 1050,
    orientation: 'black',
    preFen: 'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3',
    opponentMove: Object.freeze({ from: 'e4', to: 'e5' }),
    fen: 'rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3',
    bestMoves: Object.freeze(['c8f5']),
    safeAlts: Object.freeze(['c6c5']),
    ...drillKeys('open_1000_carokann_advance_bf5'),
  }),
  Object.freeze({
    id: 'open_1000_carokann_vs_hillbilly',
    type: 'opening',
    track: 'opening_survival',
    tier: '1000_to_1400',
    eloBand: 1100,
    orientation: 'black',
    preFen: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    opponentMove: Object.freeze({ from: 'f1', to: 'c4' }),
    fen: 'rnbqkbnr/pp1ppppp/2p5/8/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2',
    bestMoves: Object.freeze(['d7d5']),
    safeAlts: Object.freeze([]),
    ...drillKeys('open_1000_carokann_vs_hillbilly'),
  }),

  // ---- Essential Endgames (5) ----
  Object.freeze({
    id: 'endgame_ladder_mate',
    type: 'endgame',
    track: 'skills_lab',
    eloBand: 750,
    orientation: 'white',
    fen: '3k4/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    bestMoves: Object.freeze(['b1b8']),
    safeAlts: Object.freeze([]),
    ...drillKeys('endgame_ladder_mate'),
  }),
  Object.freeze({
    id: 'endgame_pawn_promote',
    type: 'endgame',
    track: 'skills_lab',
    eloBand: 700,
    orientation: 'white',
    fen: 'k7/4P3/3K4/8/8/8/8/8 w - - 0 1',
    bestMoves: Object.freeze(['e7e8q']),
    safeAlts: Object.freeze(['e7e8r']),
    ...drillKeys('endgame_pawn_promote'),
  }),
  Object.freeze({
    id: 'endgame_kq_mate',
    type: 'endgame',
    track: 'skills_lab',
    eloBand: 650,
    orientation: 'white',
    fen: '4k3/8/4K3/8/8/8/Q7/8 w - - 0 1',
    bestMoves: Object.freeze(['a2a8']),
    safeAlts: Object.freeze([]),
    ...drillKeys('endgame_kq_mate'),
  }),
  Object.freeze({
    id: 'endgame_king_escort',
    type: 'endgame',
    track: 'skills_lab',
    eloBand: 850,
    orientation: 'white',
    fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
    bestMoves: Object.freeze(['e5f6', 'e5d6']),
    safeAlts: Object.freeze([]),
    ...drillKeys('endgame_king_escort'),
  }),
  Object.freeze({
    id: 'endgame_avoid_stalemate',
    type: 'endgame',
    track: 'skills_lab',
    eloBand: 800,
    orientation: 'white',
    fen: '7k/8/5K2/8/6Q1/8/8/8 w - - 0 1',
    bestMoves: Object.freeze(['g4g7']),
    safeAlts: Object.freeze([]),
    ...drillKeys('endgame_avoid_stalemate'),
  }),
]);

export const TRACK_TYPE_MAP = Object.freeze({
  blunder_radar: Object.freeze(['cct', 'reflex']),
  opening_survival: Object.freeze(['opening']),
  skills_lab: Object.freeze(['endgame']),
});

function resolveOpeningTierFilter(openingTier) {
  return typeof openingTier === 'string' && OPENING_TIERS.includes(openingTier) ? openingTier : null;
}

/**
 * Return all starter drills matching a step type (`'cct' | 'reflex' | 'opening' | 'endgame'`).
 * When `openingTier` is provided, `opening` drills filter cleanly to that tier.
 *
 * @param {'cct' | 'reflex' | 'opening' | 'endgame'} type
 * @param {{ openingTier?: 'under_1000' | '1000_to_1400' | null }} [options]
 */
export function getDrillsByType(type, { openingTier } = {}) {
  const tierFilter = resolveOpeningTierFilter(openingTier);
  return MVP_DRILLS.filter((drill) => {
    if (drill.type !== type) return false;
    if (type === 'opening' && tierFilter) {
      return drill.tier === tierFilter;
    }
    return true;
  });
}

/**
 * Return all starter drills belonging to a Train Hub track
 * (`'blunder_radar' | 'opening_survival' | 'skills_lab'`).
 * When `openingTier` is provided, `opening` drills filter cleanly to that tier.
 *
 * @param {'blunder_radar' | 'opening_survival' | 'skills_lab'} trackId
 * @param {{ openingTier?: 'under_1000' | '1000_to_1400' | null }} [options]
 */
export function getDrillsByTrack(trackId, { openingTier } = {}) {
  const allowedTypes = TRACK_TYPE_MAP[trackId];
  if (!allowedTypes) return [];
  const tierFilter = resolveOpeningTierFilter(openingTier);
  return MVP_DRILLS.filter((drill) => {
    if (!allowedTypes.includes(drill.type)) return false;
    if (drill.type === 'opening' && tierFilter) {
      return drill.tier === tierFilter;
    }
    return true;
  });
}

/**
 * Look up a single starter drill by ID.
 *
 * @param {string} id
 */
export function getDrillById(id) {
  return MVP_DRILLS.find((drill) => drill.id === id) || null;
}

/**
 * Return starter drill pools grouped by step type, ready for `createDailySession()`.
 * When `openingTier` is provided, the `opening` pool filters cleanly to that tier.
 *
 * @param {{ openingTier?: 'under_1000' | '1000_to_1400' | null }} [options]
 */
export function getStarterDrillPools({ openingTier } = {}) {
  return {
    cct: getDrillsByType('cct'),
    reflex: getDrillsByType('reflex'),
    opening: getDrillsByType('opening', { openingTier }),
    endgame: getDrillsByType('endgame'),
  };
}

export default MVP_DRILLS;
