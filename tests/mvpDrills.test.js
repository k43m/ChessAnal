import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  MVP_DRILLS,
  OPENING_TIERS,
  getDrillsByType,
  getDrillsByTrack,
  getDrillById,
  getStarterDrillPools,
} from '../src/data/mvpDrills.js';
import {
  parseFen,
  toFen,
  applyMoveToPosition,
  generateLegalMoves,
  isCheckmate,
  createBoardController,
} from '../src/chess/boardController.js';
import { resolvePath } from '../src/i18n/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadLocale(code) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', `${code}.json`), 'utf8'));
}

test('MVP_DRILLS exposes all 28 V1.5 drills with two-tier opening filters and clean helpers', () => {
  assert.equal(MVP_DRILLS.length, 28);
  assert.deepEqual(OPENING_TIERS, ['under_1000', '1000_to_1400']);

  const expectedIds = [
    'cct_back_rank_mate',
    'cct_royal_fork',
    'cct_hanging_queen',
    'cct_pin_win_knight',
    'cct_skewer_rook',
    'cct_discovered_attack',
    'cct_cluttered_free_knight',
    'reflex_free_bishop',
    'reflex_mate_threat',
    'reflex_trapped_rook',
    'reflex_hanging_queen',
    'reflex_back_rank_drop',
    'reflex_free_knight',
    'open_u1000_stop_wayward_e5',
    'open_u1000_crush_scholars_mate',
    'open_u1000_defend_fried_liver',
    'open_u1000_punish_damiano',
    'open_u1000_crush_englund',
    'open_u1000_golden_castle',
    'open_1000_london_vs_c5',
    'open_1000_london_vs_qb6',
    'open_1000_carokann_advance_bf5',
    'open_1000_carokann_vs_hillbilly',
    'endgame_ladder_mate',
    'endgame_pawn_promote',
    'endgame_kq_mate',
    'endgame_king_escort',
    'endgame_avoid_stalemate',
  ];

  assert.deepEqual(
    MVP_DRILLS.map((d) => d.id),
    expectedIds
  );

  // V1.0 bug fixes: mate-in-1 and royal fork drills have no bogus safeAlts
  assert.deepEqual(getDrillById('cct_royal_fork').safeAlts, []);
  assert.deepEqual(getDrillById('cct_back_rank_mate').safeAlts, []);
  assert.deepEqual(getDrillById('endgame_ladder_mate').safeAlts, []);

  assert.equal(getDrillsByType('cct').length, 7);
  assert.equal(getDrillsByType('reflex').length, 6);
  assert.equal(getDrillsByType('opening').length, 10);
  assert.equal(getDrillsByType('opening', { openingTier: 'under_1000' }).length, 6);
  assert.equal(getDrillsByType('opening', { openingTier: '1000_to_1400' }).length, 4);
  assert.equal(getDrillsByType('endgame').length, 5);

  assert.equal(getDrillsByTrack('blunder_radar').length, 13);
  assert.equal(getDrillsByTrack('opening_survival').length, 10);
  assert.equal(getDrillsByTrack('opening_survival', { openingTier: 'under_1000' }).length, 6);
  assert.equal(getDrillsByTrack('opening_survival', { openingTier: '1000_to_1400' }).length, 4);
  assert.equal(getDrillsByTrack('skills_lab').length, 5);

  assert.equal(getDrillById('cct_royal_fork').id, 'cct_royal_fork');
  assert.equal(getDrillById('nonexistent'), null);

  const allPools = getStarterDrillPools();
  assert.equal(allPools.cct.length, 7);
  assert.equal(allPools.reflex.length, 6);
  assert.equal(allPools.opening.length, 10);
  assert.equal(allPools.endgame.length, 5);

  const u1000Pools = getStarterDrillPools({ openingTier: 'under_1000' });
  assert.equal(u1000Pools.opening.length, 6);
  assert.ok(u1000Pools.opening.every((d) => d.tier === 'under_1000'));

  const clubPools = getStarterDrillPools({ openingTier: '1000_to_1400' });
  assert.equal(clubPools.opening.length, 4);
  assert.ok(clubPools.opening.every((d) => d.tier === '1000_to_1400'));
});

test('all 28 drills have valid FENs, legal bestMoves, legal safeAlts, and exact preFen -> fen transitions for reflex & opening drills', () => {
  for (const drill of MVP_DRILLS) {
    // 1. Valid FEN parseable & round-trippable
    const parsed = parseFen(drill.fen);
    assert.ok(parsed, `Drill ${drill.id} must have a valid FEN`);

    const legalUcis = new Set(generateLegalMoves(parsed).map((m) => m.uci));
    assert.ok(legalUcis.size > 0, `Drill ${drill.id} must have at least 1 legal move`);

    // 2. Every bestMove must be strictly legal
    assert.ok(Array.isArray(drill.bestMoves) && drill.bestMoves.length > 0, `Drill ${drill.id} requires bestMoves`);
    for (const bestUci of drill.bestMoves) {
      assert.equal(
        legalUcis.has(bestUci),
        true,
        `Best move "${bestUci}" is illegal in drill ${drill.id} (FEN: ${drill.fen})`
      );
    }

    // 3. Every safeAlt must be strictly legal
    for (const altUci of drill.safeAlts || []) {
      assert.equal(
        legalUcis.has(altUci),
        true,
        `Safe alt "${altUci}" is illegal in drill ${drill.id} (FEN: ${drill.fen})`
      );
    }

    // 4. Reflex & Opening drills must have legal opponentMove transitioning preFen -> exact fen
    if (drill.type === 'reflex' || drill.type === 'opening') {
      assert.ok(drill.preFen, `${drill.type} drill ${drill.id} requires preFen`);
      assert.ok(drill.opponentMove, `${drill.type} drill ${drill.id} requires opponentMove`);
      if (drill.type === 'reflex') {
        assert.ok(drill.targetSquare, `Reflex drill ${drill.id} requires targetSquare`);
      }
      if (drill.type === 'opening') {
        assert.equal(
          OPENING_TIERS.includes(drill.tier),
          true,
          `Opening drill ${drill.id} requires valid tier`
        );
      }

      const prePos = parseFen(drill.preFen);
      const preMoves = generateLegalMoves(prePos, { square: drill.opponentMove.from });
      const matched = preMoves.find((m) => m.to === drill.opponentMove.to);
      assert.ok(
        matched,
        `${drill.type} drill ${drill.id} opponentMove ${drill.opponentMove.from}->${drill.opponentMove.to} is illegal in preFen`
      );
      const computedPostFen = toFen(applyMoveToPosition(prePos, matched));
      assert.equal(
        drill.fen,
        computedPostFen,
        `${drill.type} drill ${drill.id} fen must match post-move FEN exactly`
      );
    }
  }

  // Spot-check key tactical outcomes: checkmate drills actually deliver checkmate!
  for (const mateId of [
    'cct_back_rank_mate',
    'endgame_ladder_mate',
    'endgame_kq_mate',
    'endgame_avoid_stalemate',
    'reflex_mate_threat',
    'reflex_back_rank_drop',
  ]) {
    const drill = getDrillById(mateId);
    const board = createBoardController({ fen: drill.fen });
    const res = board.makeMove(drill.bestMoves[0]);
    assert.equal(res.ok, true, `${mateId} winning move must succeed`);
    assert.equal(res.isCheckmate, true, `${mateId} winning move must deliver checkmate`);
  }

  // Spot-check promotion drill promotes cleanly to Queen
  const promoDrill = getDrillById('endgame_pawn_promote');
  const promoBoard = createBoardController({ fen: promoDrill.fen });
  assert.equal(promoBoard.isPromotionMove('e7', 'e8'), true);
  const promoRes = promoBoard.makeMove(promoDrill.bestMoves[0]);
  assert.equal(promoRes.ok, true);
  assert.equal(promoRes.isPromotion, true);
});

test('Anti-Mate-in-1 Guard: no drill safeAlt allows an opponent checkmate-in-1 reply', () => {
  for (const drill of MVP_DRILLS) {
    const pos = parseFen(drill.fen);
    const legalMoves = generateLegalMoves(pos);
    for (const altUci of drill.safeAlts || []) {
      const move = legalMoves.find((m) => m.uci === altUci);
      assert.ok(move, `Safe alt "${altUci}" must be legal in ${drill.id}`);
      const afterAlt = applyMoveToPosition(pos, move);
      const opponentLegalMoves = generateLegalMoves(afterAlt);
      const mateInOne = opponentLegalMoves.find((oppMove) =>
        isCheckmate(applyMoveToPosition(afterAlt, oppMove))
      );
      assert.equal(
        Boolean(mateInOne),
        false,
        `Drill ${drill.id} safeAlt "${altUci}" walks into checkmate-in-1 (${mateInOne?.uci})!`
      );
    }
  }
});

test('all 28 drill i18n keys exist in both locales/en.json and locales/fr.json', () => {
  const en = loadLocale('en');
  const fr = loadLocale('fr');

  const keyFields = ['titleKey', 'promptKey', 'hintKey', 'explainBestKey', 'explainBlunderKey'];

  for (const drill of MVP_DRILLS) {
    for (const field of keyFields) {
      const i18nKey = drill[field];
      assert.equal(typeof i18nKey, 'string', `${drill.id}.${field} must be a string`);

      const enVal = resolvePath(en, i18nKey);
      const frVal = resolvePath(fr, i18nKey);
      assert.equal(
        typeof enVal === 'string' && enVal.trim().length > 0,
        true,
        `Missing EN locale key "${i18nKey}" for drill ${drill.id}`
      );
      assert.equal(
        typeof frVal === 'string' && frVal.trim().length > 0,
        true,
        `Missing FR locale key "${i18nKey}" for drill ${drill.id}`
      );
    }
  }
});
