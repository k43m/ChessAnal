/**
 * ChessNuts Elo-Calibrated Opening Library (Spec 08 / V1.5 Two-Chapter Expansion)
 *
 * 7 practical openings (4 `under_1000`, 3 `1000_to_1400`), 2 Chapters per opening,
 * 21 full-arc multi-move lines (7 Move-1 core lines × 6 moves + 14 branch/sideline
 * lines × 5 moves = 112 interactive player steps) verified against `src/chess/boardController.js`.
 * Zero hardcoded user-facing copy — all text resolves through i18n keys.
 */

import { OPENING_TIERS } from './mvpDrills.js';

export const OPENING_SIDES = Object.freeze(['white', 'black']);

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function opponentStep(move) {
  return Object.freeze({
    actor: 'opponent',
    move,
  });
}

function playerStep(lineId, stepNum, bestMoves, safeAlts = []) {
  return Object.freeze({
    actor: 'player',
    bestMoves: Object.freeze([...bestMoves]),
    safeAlts: Object.freeze([...safeAlts]),
    promptKey: `openings.lines.${lineId}.step${stepNum}_prompt`,
    hintKey: `openings.lines.${lineId}.step${stepNum}_hint`,
    explainBestKey: `openings.lines.${lineId}.step${stepNum}_best`,
    explainBlunderKey: `openings.lines.${lineId}.step${stepNum}_blunder`,
  });
}

function createLine(lineId, startFen, steps, chapter = 1) {
  return Object.freeze({
    id: lineId,
    chapter,
    nameKey: `openings.lines.${lineId}.name`,
    startFen,
    steps: Object.freeze(steps),
  });
}

function createOpening({ id, tier, side, eloRange, eco, lines }) {
  return Object.freeze({
    id,
    tier,
    side,
    eloRange,
    eco,
    titleKey: `openings.items.${id}.title`,
    taglineKey: `openings.items.${id}.tagline`,
    lines: Object.freeze(lines),
  });
}

export const OPENING_LIBRARY = Object.freeze([
  // ---- Tier 1: under_1000 — Anti-Chaos & Golden Principles ----
  createOpening({
    id: 'italian_starter',
    tier: 'under_1000',
    side: 'white',
    eloRange: '600–1000',
    eco: 'C50',
    lines: [
      createLine('italian_castle_safe', INITIAL_FEN, [
        playerStep('italian_castle_safe', 1, ['e2e4'], []),
        opponentStep('e7e5'),
        playerStep('italian_castle_safe', 2, ['g1f3'], ['f1c4', 'b1c3']),
        opponentStep('b8c6'),
        playerStep('italian_castle_safe', 3, ['f1c4'], ['f1b5', 'b1c3']),
        opponentStep('f8c5'),
        playerStep('italian_castle_safe', 4, ['e1g1'], ['c2c3', 'd2d3']),
        opponentStep('g8f6'),
        playerStep('italian_castle_safe', 5, ['d2d3'], ['b1c3', 'f1e1']),
        opponentStep('e8g8'),
        playerStep('italian_castle_safe', 6, ['c2c3'], ['b1c3', 'c1g5']),
      ]),
      createLine(
        'italian_punish_damiano',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
        [
          opponentStep('f7f6'),
          playerStep('italian_punish_damiano', 1, ['f3e5'], ['f1c4', 'd2d4']),
          opponentStep('f6e5'),
          playerStep('italian_punish_damiano', 2, ['d1h5'], []),
          opponentStep('g7g6'),
          playerStep('italian_punish_damiano', 3, ['h5e5'], []),
          opponentStep('d8e7'),
          playerStep('italian_punish_damiano', 4, ['e5h8'], []),
          opponentStep('e7e4'),
          playerStep('italian_punish_damiano', 5, ['f1e2'], ['e1d1']),
        ]
      ),
      createLine(
        'italian_vs_early_qh4',
        'rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2',
        [
          opponentStep('d8h4'),
          playerStep('italian_vs_early_qh4', 1, ['d2d3'], ['b1c3', 'd1e2']),
          opponentStep('f8c5'),
          playerStep('italian_vs_early_qh4', 2, ['g2g3'], ['d1e2', 'd1f3']),
          opponentStep('h4f6'),
          playerStep('italian_vs_early_qh4', 3, ['g1f3'], ['d1f3']),
          opponentStep('d7d6'),
          playerStep('italian_vs_early_qh4', 4, ['b1c3'], ['e1g1', 'c1g5']),
          opponentStep('g8e7'),
          playerStep('italian_vs_early_qh4', 5, ['e1g1'], ['c1g5', 'c3d5']),
        ],
        2
      ),
    ],
  }),

  createOpening({
    id: 'scotch_game',
    tier: 'under_1000',
    side: 'white',
    eloRange: '600–1000',
    eco: 'C45',
    lines: [
      createLine('scotch_open_center', INITIAL_FEN, [
        playerStep('scotch_open_center', 1, ['e2e4'], []),
        opponentStep('e7e5'),
        playerStep('scotch_open_center', 2, ['g1f3'], []),
        opponentStep('b8c6'),
        playerStep('scotch_open_center', 3, ['d2d4'], ['f1c4', 'b1c3']),
        opponentStep('e5d4'),
        playerStep('scotch_open_center', 4, ['f3d4'], ['f1c4']),
        opponentStep('f8c5'),
        playerStep('scotch_open_center', 5, ['c1e3'], ['d4c6', 'd4b3']),
        opponentStep('d8f6'),
        playerStep('scotch_open_center', 6, ['c2c3'], []),
      ]),
      createLine(
        'scotch_kick_with_e5',
        'r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4',
        [
          opponentStep('g8f6'),
          playerStep('scotch_kick_with_e5', 1, ['d4c6'], ['b1c3']),
          opponentStep('b7c6'),
          playerStep('scotch_kick_with_e5', 2, ['e4e5'], ['f1d3', 'b1c3']),
          opponentStep('d8e7'),
          playerStep('scotch_kick_with_e5', 3, ['d1e2'], []),
          opponentStep('f6d5'),
          playerStep('scotch_kick_with_e5', 4, ['c2c4'], ['b1c3', 'g2g3']),
          opponentStep('d5b6'),
          playerStep('scotch_kick_with_e5', 5, ['b1c3'], ['b2b3', 'g2g3']),
        ]
      ),
      createLine(
        'scotch_vs_passive_d6',
        'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq d3 0 3',
        [
          opponentStep('d7d6'),
          playerStep('scotch_vs_passive_d6', 1, ['d4e5'], ['f1b5', 'b1c3']),
          opponentStep('d6e5'),
          playerStep('scotch_vs_passive_d6', 2, ['d1d8'], []),
          opponentStep('c6d8'),
          playerStep('scotch_vs_passive_d6', 3, ['f3e5'], []),
          opponentStep('f8d6'),
          playerStep('scotch_vs_passive_d6', 4, ['e5c4'], ['e5f3']),
          opponentStep('g8f6'),
          playerStep('scotch_vs_passive_d6', 5, ['b1c3'], ['c4d6', 'f1d3']),
        ],
        2
      ),
    ],
  }),

  createOpening({
    id: 'anti_scholars_defense',
    tier: 'under_1000',
    side: 'black',
    eloRange: '600–1000',
    eco: 'C20',
    lines: [
      createLine('scholars_three_move_shutdown', INITIAL_FEN, [
        opponentStep('e2e4'),
        playerStep('scholars_three_move_shutdown', 1, ['e7e5'], []),
        opponentStep('d1h5'),
        playerStep('scholars_three_move_shutdown', 2, ['b8c6'], ['d7d6', 'd8e7']),
        opponentStep('f1c4'),
        playerStep('scholars_three_move_shutdown', 3, ['g7g6'], ['d8e7', 'd8f6']),
        opponentStep('h5f3'),
        playerStep('scholars_three_move_shutdown', 4, ['g8f6'], ['d8f6', 'd8e7']),
        opponentStep('g1e2'),
        playerStep('scholars_three_move_shutdown', 5, ['f8g7'], ['d7d6', 'f8c5']),
        opponentStep('e1g1'),
        playerStep('scholars_three_move_shutdown', 6, ['e8g8'], ['d7d6']),
      ]),
      createLine(
        'scholars_kick_and_develop',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
        [
          opponentStep('f1c4'),
          playerStep('scholars_kick_and_develop', 1, ['g8f6'], ['f8c5', 'b8c6']),
          opponentStep('d1f3'),
          playerStep('scholars_kick_and_develop', 2, ['b8c6'], ['f8c5', 'd7d6']),
          opponentStep('d2d3'),
          playerStep('scholars_kick_and_develop', 3, ['c6d4'], ['f8c5', 'f8e7']),
          opponentStep('f3d1'),
          playerStep('scholars_kick_and_develop', 4, ['d7d5'], ['f8c5', 'c7c6']),
          opponentStep('e4d5'),
          playerStep('scholars_kick_and_develop', 5, ['f6d5'], []),
        ]
      ),
      createLine(
        'scholars_vs_bc4_qf3',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
        [
          opponentStep('d1f3'),
          playerStep('scholars_vs_bc4_qf3', 1, ['g8f6'], ['b8c6']),
          opponentStep('f1c4'),
          playerStep('scholars_vs_bc4_qf3', 2, ['b8c6'], ['f8c5']),
          opponentStep('c2c3'),
          playerStep('scholars_vs_bc4_qf3', 3, ['f8c5'], ['f8e7', 'd7d6']),
          opponentStep('d2d3'),
          playerStep('scholars_vs_bc4_qf3', 4, ['d7d6'], ['e8g8']),
          opponentStep('g1e2'),
          playerStep('scholars_vs_bc4_qf3', 5, ['e8g8'], ['c8g4', 'c8e6']),
        ],
        2
      ),
    ],
  }),

  createOpening({
    id: 'fried_liver_shield',
    tier: 'under_1000',
    side: 'black',
    eloRange: '700–1000',
    eco: 'C57',
    lines: [
      createLine(
        'fried_liver_na5_counter',
        'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        [
          opponentStep('f3g5'),
          playerStep('fried_liver_na5_counter', 1, ['d7d5'], []),
          opponentStep('e4d5'),
          playerStep('fried_liver_na5_counter', 2, ['c6a5'], ['b7b5']),
          opponentStep('c4b5'),
          playerStep('fried_liver_na5_counter', 3, ['c7c6'], ['c8d7']),
          opponentStep('d5c6'),
          playerStep('fried_liver_na5_counter', 4, ['b7c6'], []),
          opponentStep('b5e2'),
          playerStep('fried_liver_na5_counter', 5, ['h7h6'], ['f8c5']),
        ]
      ),
      createLine('fried_liver_italian_solid', INITIAL_FEN, [
        opponentStep('e2e4'),
        playerStep('fried_liver_italian_solid', 1, ['e7e5'], []),
        opponentStep('g1f3'),
        playerStep('fried_liver_italian_solid', 2, ['b8c6'], ['g8f6']),
        opponentStep('f1c4'),
        playerStep('fried_liver_italian_solid', 3, ['f8c5'], ['g8f6']),
        opponentStep('d2d3'),
        playerStep('fried_liver_italian_solid', 4, ['g8f6'], ['d7d6']),
        opponentStep('b1c3'),
        playerStep('fried_liver_italian_solid', 5, ['e8g8'], ['d7d6', 'a7a6']),
        opponentStep('e1g1'),
        playerStep('fried_liver_italian_solid', 6, ['d7d6'], ['a7a6', 'h7h6']),
      ]),
      createLine(
        'fried_liver_vs_quiet_d3',
        'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        [
          opponentStep('d2d3'),
          playerStep('fried_liver_vs_quiet_d3', 1, ['f8c5'], ['f8e7']),
          opponentStep('e1g1'),
          playerStep('fried_liver_vs_quiet_d3', 2, ['e8g8'], ['d7d6']),
          opponentStep('b1c3'),
          playerStep('fried_liver_vs_quiet_d3', 3, ['d7d6'], ['h7h6', 'a7a6']),
          opponentStep('c1g5'),
          playerStep('fried_liver_vs_quiet_d3', 4, ['h7h6'], ['c8e6']),
          opponentStep('g5h4'),
          playerStep('fried_liver_vs_quiet_d3', 5, ['c8e6'], ['g7g5']),
        ],
        2
      ),
    ],
  }),

  // ---- Tier 2: 1000_to_1400 — Club Repertoire Builder ----
  createOpening({
    id: 'london_system',
    tier: '1000_to_1400',
    side: 'white',
    eloRange: '1000–1400',
    eco: 'D02',
    lines: [
      createLine('london_pyramid_vs_c5', INITIAL_FEN, [
        playerStep('london_pyramid_vs_c5', 1, ['d2d4'], []),
        opponentStep('d7d5'),
        playerStep('london_pyramid_vs_c5', 2, ['c1f4'], ['g1f3']),
        opponentStep('g8f6'),
        playerStep('london_pyramid_vs_c5', 3, ['e2e3'], ['g1f3']),
        opponentStep('c7c5'),
        playerStep('london_pyramid_vs_c5', 4, ['c2c3'], ['g1f3', 'b1d2']),
        opponentStep('b8c6'),
        playerStep('london_pyramid_vs_c5', 5, ['b1d2'], ['g1f3', 'f1d3']),
        opponentStep('e7e6'),
        playerStep('london_pyramid_vs_c5', 6, ['g1f3'], ['f1d3']),
      ]),
      createLine(
        'london_shield_vs_qb6',
        'r1bqkbnr/pp2pppp/2n5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR b KQkq - 0 4',
        [
          opponentStep('d8b6'),
          playerStep('london_shield_vs_qb6', 1, ['d1b3'], ['d1c2', 'd1c1']),
          opponentStep('b6b3'),
          playerStep('london_shield_vs_qb6', 2, ['a2b3'], []),
          opponentStep('c5d4'),
          playerStep('london_shield_vs_qb6', 3, ['e3d4'], ['c3d4']),
          opponentStep('g8f6'),
          playerStep('london_shield_vs_qb6', 4, ['b1d2'], ['g1f3', 'b1a3']),
          opponentStep('e7e6'),
          playerStep('london_shield_vs_qb6', 5, ['g1f3'], ['f1d3']),
        ]
      ),
      createLine(
        'london_vs_noob_nc6',
        'rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2',
        [
          opponentStep('b8c6'),
          playerStep('london_vs_noob_nc6', 1, ['e2e3'], ['g1f3', 'b1c3']),
          opponentStep('g8f6'),
          playerStep('london_vs_noob_nc6', 2, ['g1f3'], ['b1c3', 'c2c4']),
          opponentStep('c8f5'),
          playerStep('london_vs_noob_nc6', 3, ['c2c4'], ['f1b5', 'f1d3']),
          opponentStep('e7e6'),
          playerStep('london_vs_noob_nc6', 4, ['b1c3'], ['d1b3', 'a2a3']),
          opponentStep('f8b4'),
          playerStep('london_vs_noob_nc6', 5, ['d1b3'], ['a2a3', 'f1e2']),
        ],
        2
      ),
    ],
  }),

  createOpening({
    id: 'caro_kann',
    tier: '1000_to_1400',
    side: 'black',
    eloRange: '1000–1400',
    eco: 'B12',
    lines: [
      createLine('caro_kann_advance_setup', INITIAL_FEN, [
        opponentStep('e2e4'),
        playerStep('caro_kann_advance_setup', 1, ['c7c6'], []),
        opponentStep('d2d4'),
        playerStep('caro_kann_advance_setup', 2, ['d7d5'], []),
        opponentStep('e4e5'),
        playerStep('caro_kann_advance_setup', 3, ['c8f5'], ['c6c5']),
        opponentStep('g1f3'),
        playerStep('caro_kann_advance_setup', 4, ['e7e6'], ['c6c5']),
        opponentStep('f1e2'),
        playerStep('caro_kann_advance_setup', 5, ['c6c5'], ['b8d7', 'g8e7']),
        opponentStep('e1g1'),
        playerStep('caro_kann_advance_setup', 6, ['b8c6'], ['c5d4', 'g8e7']),
      ]),
      createLine(
        'caro_kann_smash_hillbilly',
        'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        [
          opponentStep('f1c4'),
          playerStep('caro_kann_smash_hillbilly', 1, ['d7d5'], []),
          opponentStep('e4d5'),
          playerStep('caro_kann_smash_hillbilly', 2, ['c6d5'], []),
          opponentStep('c4b3'),
          playerStep('caro_kann_smash_hillbilly', 3, ['b8c6'], ['g8f6']),
          opponentStep('g1f3'),
          playerStep('caro_kann_smash_hillbilly', 4, ['g8f6'], ['c8g4', 'e7e5']),
          opponentStep('e1g1'),
          playerStep('caro_kann_smash_hillbilly', 5, ['c8g4'], ['e7e6', 'c8f5']),
        ]
      ),
      createLine(
        'caro_kann_exchange_plan',
        'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3',
        [
          opponentStep('e4d5'),
          playerStep('caro_kann_exchange_plan', 1, ['c6d5'], []),
          opponentStep('f1d3'),
          playerStep('caro_kann_exchange_plan', 2, ['b8c6'], ['g8f6']),
          opponentStep('c2c3'),
          playerStep('caro_kann_exchange_plan', 3, ['g8f6'], ['d8c7', 'g7g6']),
          opponentStep('c1f4'),
          playerStep('caro_kann_exchange_plan', 4, ['c8g4'], ['g7g6']),
          opponentStep('d1b3'),
          playerStep('caro_kann_exchange_plan', 5, ['d8d7'], ['d8c8']),
        ],
        2
      ),
    ],
  }),

  createOpening({
    id: 'queens_gambit_slav',
    tier: '1000_to_1400',
    side: 'black',
    eloRange: '1000–1400',
    eco: 'D10',
    lines: [
      createLine('slav_solid_triangle', INITIAL_FEN, [
        opponentStep('d2d4'),
        playerStep('slav_solid_triangle', 1, ['d7d5'], []),
        opponentStep('c2c4'),
        playerStep('slav_solid_triangle', 2, ['c7c6'], ['e7e6']),
        opponentStep('b1c3'),
        playerStep('slav_solid_triangle', 3, ['g8f6'], ['e7e6']),
        opponentStep('g1f3'),
        playerStep('slav_solid_triangle', 4, ['e7e6'], ['d5c4']),
        opponentStep('e2e3'),
        playerStep('slav_solid_triangle', 5, ['b8d7'], ['f8e7', 'f8d6']),
        opponentStep('f1d3'),
        playerStep('slav_solid_triangle', 6, ['f8d6'], ['f8e7', 'd5c4']),
      ]),
      createLine(
        'slav_exchange_bishop_free',
        'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        [
          opponentStep('c4d5'),
          playerStep('slav_exchange_bishop_free', 1, ['c6d5'], []),
          opponentStep('b1c3'),
          playerStep('slav_exchange_bishop_free', 2, ['g8f6'], ['b8c6']),
          opponentStep('g1f3'),
          playerStep('slav_exchange_bishop_free', 3, ['b8c6'], ['c8f5']),
          opponentStep('c1f4'),
          playerStep('slav_exchange_bishop_free', 4, ['c8f5'], ['e7e6']),
          opponentStep('e2e3'),
          playerStep('slav_exchange_bishop_free', 5, ['e7e6'], ['a7a6']),
        ]
      ),
      createLine(
        'slav_vs_quiet_e3',
        'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        [
          opponentStep('e2e3'),
          playerStep('slav_vs_quiet_e3', 1, ['g8f6'], ['c8f5']),
          opponentStep('b1c3'),
          playerStep('slav_vs_quiet_e3', 2, ['c8f5'], ['e7e6']),
          opponentStep('g1f3'),
          playerStep('slav_vs_quiet_e3', 3, ['e7e6'], []),
          opponentStep('f1d3'),
          playerStep('slav_vs_quiet_e3', 4, ['f5d3'], ['f5g6']),
          opponentStep('d1d3'),
          playerStep('slav_vs_quiet_e3', 5, ['b8d7'], ['f8d6', 'f8e7']),
        ],
        2
      ),
    ],
  }),
]);

/**
 * Filter openings by optional `openingTier` (`'under_1000' | '1000_to_1400'`)
 * and/or `side` (`'white' | 'black' | 'all'`).
 *
 * @param {{ openingTier?: string | null, side?: string | null }} [options]
 */
export function getOpenings({ openingTier = null, side = null } = {}) {
  const tierFilter =
    typeof openingTier === 'string' && OPENING_TIERS.includes(openingTier) ? openingTier : null;
  const sideFilter =
    typeof side === 'string' && OPENING_SIDES.includes(side) ? side : null;

  return OPENING_LIBRARY.filter((opening) => {
    if (tierFilter && opening.tier !== tierFilter) return false;
    if (sideFilter && opening.side !== sideFilter) return false;
    return true;
  });
}

/**
 * Look up an opening by ID.
 *
 * @param {string} id
 */
export function getOpeningById(id) {
  return OPENING_LIBRARY.find((opening) => opening.id === id) || null;
}

/**
 * Look up a specific line inside an opening by IDs.
 *
 * @param {string} openingId
 * @param {string} lineId
 */
export function getLineById(openingId, lineId) {
  const opening = getOpeningById(openingId);
  if (!opening) return null;
  const line = opening.lines.find((item) => item.id === lineId) || null;
  return line ? { opening, line } : null;
}

/**
 * Build a Chessly-Lite structured course object (2 Chapters -> Studies -> Learn/Drill/Quiz nodes)
 * for any opening in `OPENING_LIBRARY`.
 *
 * @param {string | (typeof OPENING_LIBRARY)[number]} openingOrId
 */
export function getOpeningCourse(openingOrId) {
  const opening =
    typeof openingOrId === 'string'
      ? getOpeningById(openingOrId)
      : openingOrId && typeof openingOrId === 'object' && Array.isArray(openingOrId.lines)
        ? openingOrId
        : null;
  if (!opening) return null;

  const buildStudies = (lines) =>
    Object.freeze(
      lines.map((line, idx) =>
        Object.freeze({
          id: `${opening.id}:${line.id}`,
          number: idx + 1,
          lineId: line.id,
          nameKey: line.nameKey,
          nodes: Object.freeze([
            Object.freeze({
              id: `${opening.id}:${line.id}:learn`,
              type: 'learn',
              lineId: line.id,
              hasChest: false,
            }),
            Object.freeze({
              id: `${opening.id}:${line.id}:drill`,
              type: 'drill',
              lineId: line.id,
              hasChest: false,
            }),
            Object.freeze({
              id: `${opening.id}:${line.id}:quiz`,
              type: 'quiz',
              lineId: line.id,
              hasChest: true,
            }),
          ]),
        })
      )
    );

  const chapter1Lines = opening.lines.filter((line) => (line.chapter || 1) === 1);
  const chapter2Lines = opening.lines.filter((line) => line.chapter === 2);

  const chapters = [
    Object.freeze({
      id: `${opening.id}:ch1`,
      number: 1,
      titleKey: 'openings.course.chapter_core',
      studies: buildStudies(chapter1Lines),
    }),
  ];

  if (chapter2Lines.length > 0) {
    chapters.push(
      Object.freeze({
        id: `${opening.id}:ch2`,
        number: 2,
        titleKey: 'openings.course.chapter_traps',
        studies: buildStudies(chapter2Lines),
      })
    );
  }

  return Object.freeze({
    openingId: opening.id,
    chapters: Object.freeze(chapters),
  });
}

export default OPENING_LIBRARY;
