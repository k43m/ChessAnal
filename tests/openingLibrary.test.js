import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  OPENING_LIBRARY,
  getOpenings,
  getOpeningById,
  getLineById,
  getOpeningCourse,
} from '../src/data/openingLibrary.js';
import {
  OPENING_PROGRESS_STORAGE_KEY,
  createOpeningLineRunner,
  createOpeningProgressStore,
} from '../src/drills/openingLineRunner.js';
import {
  parseFen,
  applyMoveToPosition,
  generateLegalMoves,
  isCheckmate,
} from '../src/chess/boardController.js';
import { resolvePath } from '../src/i18n/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadLocale(code) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', `${code}.json`), 'utf8'));
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

test('OPENING_LIBRARY exposes 7 openings, 21 lines, and 112 player steps with tier & side filters', () => {
  assert.equal(OPENING_LIBRARY.length, 7);

  const totalLines = OPENING_LIBRARY.reduce((sum, op) => sum + op.lines.length, 0);
  const totalPlayerSteps = OPENING_LIBRARY.reduce(
    (sum, op) =>
      sum +
      op.lines.reduce(
        (lSum, line) => lSum + line.steps.filter((s) => s.actor === 'player').length,
        0
      ),
    0
  );

  assert.equal(totalLines, 21);
  assert.equal(totalPlayerSteps, 112);

  assert.equal(getOpenings({ openingTier: 'under_1000' }).length, 4);
  assert.equal(getOpenings({ openingTier: '1000_to_1400' }).length, 3);
  assert.equal(getOpenings({ side: 'white' }).length, 3);
  assert.equal(getOpenings({ side: 'black' }).length, 4);
  assert.equal(getOpenings({ openingTier: 'under_1000', side: 'white' }).length, 2);
  assert.equal(getOpenings({ openingTier: 'under_1000', side: 'black' }).length, 2);
  assert.equal(getOpenings({ openingTier: '1000_to_1400', side: 'white' }).length, 1);

  const scotch = getOpeningById('scotch_game');
  assert.ok(scotch);
  assert.equal(scotch.eco, 'C45');
  assert.equal(scotch.tier, 'under_1000');
  assert.equal(scotch.side, 'white');
  assert.equal(scotch.lines.length, 3);

  const italian = getOpeningById('italian_starter');
  assert.ok(italian);
  assert.equal(italian.eco, 'C50');
  assert.equal(getOpeningById('missing'), null);

  const lineLookup = getLineById('london_system', 'london_shield_vs_qb6');
  assert.ok(lineLookup);
  assert.equal(lineLookup.opening.id, 'london_system');
  assert.equal(lineLookup.line.id, 'london_shield_vs_qb6');
  assert.equal(getLineById('london_system', 'missing_line'), null);
});

test('all 21 opening lines pass full move-by-move legality and Anti-Mate-in-1 safeAlts verification', () => {
  for (const opening of OPENING_LIBRARY) {
    for (const line of opening.lines) {
      let pos = parseFen(line.startFen);
      assert.ok(pos, `Line ${line.id} must have a valid startFen`);

      for (let i = 0; i < line.steps.length; i += 1) {
        const step = line.steps[i];
        const legalMoves = generateLegalMoves(pos);
        const legalMap = new Map(legalMoves.map((m) => [m.uci, m]));

        if (step.actor === 'opponent') {
          const oppMove = legalMap.get(step.move);
          assert.ok(
            oppMove,
            `Illegal opponent move "${step.move}" in ${line.id} at step ${i}`
          );
          pos = applyMoveToPosition(pos, oppMove);
        } else {
          assert.ok(
            Array.isArray(step.bestMoves) && step.bestMoves.length > 0,
            `Player step ${i} in ${line.id} requires bestMoves`
          );

          for (const bestUci of step.bestMoves) {
            assert.ok(
              legalMap.has(bestUci),
              `Illegal bestMove "${bestUci}" in ${line.id} at step ${i}`
            );
          }

          // Anti-Mate-in-1 Guard on every safeAlt
          for (const altUci of step.safeAlts || []) {
            const altMove = legalMap.get(altUci);
            assert.ok(altMove, `Illegal safeAlt "${altUci}" in ${line.id} at step ${i}`);
            const afterAlt = applyMoveToPosition(pos, altMove);
            const opponentReplies = generateLegalMoves(afterAlt);
            const mateInOne = opponentReplies.find((reply) =>
              isCheckmate(applyMoveToPosition(afterAlt, reply))
            );
            assert.equal(
              Boolean(mateInOne),
              false,
              `Line ${line.id} step ${i} safeAlt "${altUci}" allows mate-in-1 (${mateInOne?.uci})`
            );
          }

          // Advance canonical bestMove[0] for subsequent steps in the line
          pos = applyMoveToPosition(pos, legalMap.get(step.bestMoves[0]));
        }
      }
    }
  }
});

test('createOpeningLineRunner handles opponent auto-play, good_alt, blunder, and multi-move completion', () => {
  const { opening, line } = getLineById('anti_scholars_defense', 'scholars_three_move_shutdown');
  const runner = createOpeningLineRunner({ opening, line });

  // Leading opponent move (1. e4) auto-played on init from INITIAL_FEN
  const initState = runner.getState();
  assert.equal(initState.orientation, 'black');
  assert.deepEqual(initState.lastMove, { from: 'e2', to: 'e4' });
  assert.equal(initState.currentPlayerStepIndex, 0);
  assert.equal(initState.totalPlayerSteps, 6);
  assert.equal(initState.completed, false);
  assert.equal(initState.hadBlunder, false);

  // 1. Play 1...e5 -> auto-plays 2. Qh5
  const step1Res = runner.submitPlayerMove({ from: 'e7', to: 'e5' });
  assert.equal(step1Res.outcome, 'best');
  assert.deepEqual(step1Res.lastMove, { from: 'd1', to: 'h5' });
  assert.equal(runner.getState().currentPlayerStepIndex, 1);

  // 2. safeAlt (2...d6) -> good_alt free retry, board stays on step 1
  const altRes = runner.submitPlayerMove({ from: 'd7', to: 'd6' });
  assert.equal(altRes.ok, true);
  assert.equal(altRes.outcome, 'good_alt');
  assert.equal(altRes.mascotState, 'thinking');
  assert.equal(runner.getState().currentPlayerStepIndex, 1);
  assert.equal(runner.getState().hadBlunder, false);

  // 3. blunder (2...g6?? hangs e5+h8) -> shocked + hint arrow to b8->c6
  const blunderRes = runner.submitPlayerMove({ from: 'g7', to: 'g6' });
  assert.equal(blunderRes.ok, true);
  assert.equal(blunderRes.outcome, 'blunder');
  assert.equal(blunderRes.mascotState, 'shocked');
  assert.deepEqual(blunderRes.hintArrow, { from: 'b8', to: 'c6' });
  assert.equal(blunderRes.explainKey, 'openings.lines.scholars_three_move_shutdown.step2_blunder');
  assert.equal(runner.getState().hadBlunder, true);
  assert.equal(runner.getState().currentPlayerStepIndex, 1);

  // 4. Play canonical 2...Nc6 -> auto-plays 3. Bc4
  const step2Res = runner.submitPlayerMove({ from: 'b8', to: 'c6' });
  assert.equal(step2Res.outcome, 'best');
  assert.equal(step2Res.mascotState, 'happy');
  assert.equal(step2Res.completed, false);
  assert.deepEqual(step2Res.lastMove, { from: 'f1', to: 'c4' });
  assert.equal(runner.getState().currentPlayerStepIndex, 2);

  // 5. Play canonical 3...g6 -> auto-plays 4. Qf3
  const step3Res = runner.submitPlayerMove({ from: 'g7', to: 'g6' });
  assert.equal(step3Res.outcome, 'best');
  assert.equal(step3Res.completed, false);
  assert.deepEqual(step3Res.lastMove, { from: 'h5', to: 'f3' });
  assert.equal(runner.getState().currentPlayerStepIndex, 3);

  // 6. Play canonical 4...Nf6 -> auto-plays 5. Ne2
  const step4Res = runner.submitPlayerMove({ from: 'g8', to: 'f6' });
  assert.equal(step4Res.outcome, 'best');
  assert.equal(step4Res.completed, false);
  assert.deepEqual(step4Res.lastMove, { from: 'g1', to: 'e2' });
  assert.equal(runner.getState().currentPlayerStepIndex, 4);

  // 7. Play canonical 5...Bg7 -> auto-plays 6. O-O
  const step5Res = runner.submitPlayerMove({ from: 'f8', to: 'g7' });
  assert.equal(step5Res.outcome, 'best');
  assert.equal(step5Res.completed, false);
  assert.deepEqual(step5Res.lastMove, { from: 'e1', to: 'g1' });
  assert.equal(runner.getState().currentPlayerStepIndex, 5);

  // 8. Play canonical 6...O-O -> line completes!
  const step6Res = runner.submitPlayerMove({ from: 'e8', to: 'g8' });
  assert.equal(step6Res.outcome, 'best');
  assert.equal(step6Res.mascotState, 'happy');
  assert.equal(step6Res.completed, true);
  assert.equal(step6Res.nextStep, null);
  assert.equal(runner.getState().completed, true);
  assert.equal(runner.getState().currentPlayerStepIndex, 6);
});

test('createOpeningLineRunner exposes accurate intermediate FENs for leadingOpponentSteps, playerMove, and opponentReplies', () => {
  const { opening, line } = getLineById('scotch_game', 'scotch_kick_with_e5');
  const runner = createOpeningLineRunner({ opening, line });

  const init = runner.getState();
  // Leading opponent move: 4...Nf6
  assert.equal(init.initialPreFen, line.startFen);
  assert.equal(init.leadingOpponentSteps.length, 1);
  assert.deepEqual(init.leadingOpponentSteps[0], {
    move: 'g8f6',
    from: 'g8',
    to: 'f6',
    fenAfter: init.fen,
    isCapture: false,
  });
  assert.notEqual(init.initialPreFen, init.fen);

  // Player captures 5. Nxc6 -> Black recaptures 5...bxc6
  const step1 = runner.submitPlayerMove({ from: 'd4', to: 'c6' });
  assert.equal(step1.outcome, 'best');
  assert.equal(step1.completed, false);
  assert.equal(step1.playerMove.from, 'd4');
  assert.equal(step1.playerMove.to, 'c6');
  assert.equal(step1.playerMove.isCapture, true);
  assert.ok(step1.playerMove.fenAfter);
  // Intermediate playerMove FEN must differ from both pre-move FEN and post-reply FEN
  assert.notEqual(step1.playerMove.fenAfter, init.fen);
  assert.notEqual(step1.playerMove.fenAfter, step1.state.fen);

  assert.equal(step1.opponentReplies.length, 1);
  assert.equal(step1.opponentReplies[0].move, 'b7c6');
  assert.equal(step1.opponentReplies[0].from, 'b7');
  assert.equal(step1.opponentReplies[0].to, 'c6');
  assert.equal(step1.opponentReplies[0].isCapture, true);
  assert.equal(step1.opponentReplies[0].fenAfter, step1.state.fen);

  // Remaining moves: 6. e5 Qe7 7. Qe2 Nd5 8. c4 Nb6 9. Nc3
  const step2 = runner.submitPlayerMove({ from: 'e4', to: 'e5' });
  assert.equal(step2.outcome, 'best');
  assert.equal(step2.completed, false);
  assert.equal(step2.opponentReplies.length, 1);
  assert.equal(step2.opponentReplies[0].move, 'd8e7');

  runner.submitPlayerMove({ from: 'd1', to: 'e2' });
  runner.submitPlayerMove({ from: 'c2', to: 'c4' });

  // Final player move: 9. Nc3 (no opponent reply)
  const step5 = runner.submitPlayerMove({ from: 'b1', to: 'c3' });
  assert.equal(step5.outcome, 'best');
  assert.equal(step5.completed, true);
  assert.equal(step5.opponentReplies.length, 0);
  assert.equal(step5.playerMove.fenAfter, step5.state.fen);
  assert.equal(step5.playerMove.isCapture, false);
});

test('createOpeningProgressStore tracks mastery, notifies subscribers, and persists under chessnuts_opening_progress', () => {
  const storage = createMemoryStorage();
  const store = createOpeningProgressStore({ storage });
  const italian = getOpeningById('italian_starter');

  let notifyCount = 0;
  const unsub = store.subscribe(() => {
    notifyCount += 1;
  });

  assert.equal(store.isLineMastered('italian_starter', 'italian_castle_safe'), false);
  assert.deepEqual(store.getOpeningMastery(italian), {
    masteredCount: 0,
    totalCount: 3,
    percent: 0,
    masteredLineIds: [],
  });

  assert.equal(store.markLineMastered('italian_starter', 'italian_castle_safe'), true);
  assert.equal(store.markLineMastered('italian_starter', 'italian_castle_safe'), false); // duplicate no-op
  assert.equal(notifyCount, 1);
  assert.equal(store.isLineMastered('italian_starter', 'italian_castle_safe'), true);
  assert.deepEqual(store.getOpeningMastery(italian), {
    masteredCount: 1,
    totalCount: 3,
    percent: 33,
    masteredLineIds: ['italian_castle_safe'],
  });

  assert.ok(storage.getItem(OPENING_PROGRESS_STORAGE_KEY));

  // Rehydrate from storage
  const reloaded = createOpeningProgressStore({ storage });
  assert.equal(reloaded.isLineMastered('italian_starter', 'italian_castle_safe'), true);
  const masteryMap = reloaded.getMasteryMap(OPENING_LIBRARY);
  assert.equal(masteryMap.italian_starter.percent, 33);
  assert.equal(masteryMap.caro_kann.percent, 0);

  unsub();
});

test('getOpeningCourse builds 2 Chessly-Lite chapters, studies, and Learn/Drill/Quiz nodes for every opening', () => {
  for (const opening of OPENING_LIBRARY) {
    const course = getOpeningCourse(opening.id);
    assert.ok(course);
    assert.equal(course.chapters.length, 2, `${opening.id} must have 2 chapters`);
    assert.equal(course.chapters[0].titleKey, 'openings.course.chapter_core');
    assert.equal(course.chapters[0].studies.length, 2);
    assert.equal(course.chapters[1].titleKey, 'openings.course.chapter_traps');
    assert.equal(course.chapters[1].studies.length, 1);
  }

  const courseById = getOpeningCourse('scotch_game');
  assert.equal(courseById.openingId, 'scotch_game');

  const ch1 = courseById.chapters[0];
  assert.equal(ch1.id, 'scotch_game:ch1');
  assert.equal(ch1.number, 1);
  assert.equal(ch1.studies.length, 2);

  const study1 = ch1.studies[0];
  assert.equal(study1.id, 'scotch_game:scotch_open_center');
  assert.equal(study1.number, 1);
  assert.equal(study1.lineId, 'scotch_open_center');
  assert.equal(study1.nodes.length, 3);
  assert.deepEqual(
    study1.nodes.map((n) => ({ id: n.id, type: n.type, hasChest: n.hasChest })),
    [
      { id: 'scotch_game:scotch_open_center:learn', type: 'learn', hasChest: false },
      { id: 'scotch_game:scotch_open_center:drill', type: 'drill', hasChest: false },
      { id: 'scotch_game:scotch_open_center:quiz', type: 'quiz', hasChest: true },
    ]
  );

  const ch2 = courseById.chapters[1];
  assert.equal(ch2.id, 'scotch_game:ch2');
  assert.equal(ch2.number, 2);
  assert.equal(ch2.studies[0].lineId, 'scotch_vs_passive_d6');
  assert.equal(ch2.studies[0].nodes[2].hasChest, true);

  // Also accepts an opening object directly and returns null for unknown IDs
  const openingObj = getOpeningById('caro_kann');
  assert.equal(getOpeningCourse(openingObj).openingId, 'caro_kann');
  assert.equal(getOpeningCourse('nonexistent'), null);
});

test('createOpeningLineRunner exposes guidedArrow in learn mode and null in drill/quiz modes', () => {
  const { opening, line } = getLineById('scotch_game', 'scotch_kick_with_e5');

  const learnRunner = createOpeningLineRunner({ opening, line, mode: 'learn' });
  assert.equal(learnRunner.getState().mode, 'learn');
  assert.deepEqual(learnRunner.getState().guidedArrow, { from: 'd4', to: 'c6', color: 'hint' });

  // Advance step 1 -> guidedArrow updates to step 2 (e4 -> e5)
  learnRunner.submitPlayerMove({ from: 'd4', to: 'c6' });
  assert.deepEqual(learnRunner.getState().guidedArrow, { from: 'e4', to: 'e5', color: 'hint' });

  // Complete remaining steps -> guidedArrow becomes null
  learnRunner.submitPlayerMove({ from: 'e4', to: 'e5' });
  assert.deepEqual(learnRunner.getState().guidedArrow, { from: 'd1', to: 'e2', color: 'hint' });
  learnRunner.submitPlayerMove({ from: 'd1', to: 'e2' });
  learnRunner.submitPlayerMove({ from: 'c2', to: 'c4' });
  learnRunner.submitPlayerMove({ from: 'b1', to: 'c3' });
  assert.equal(learnRunner.getState().completed, true);
  assert.equal(learnRunner.getState().guidedArrow, null);

  const drillRunner = createOpeningLineRunner({ opening, line, mode: 'drill' });
  assert.equal(drillRunner.getState().mode, 'drill');
  assert.equal(drillRunner.getState().guidedArrow, null);

  const quizRunner = createOpeningLineRunner({ opening, line, mode: 'quiz' });
  assert.equal(quizRunner.getState().mode, 'quiz');
  assert.equal(quizRunner.getState().guidedArrow, null);
});

test('createOpeningProgressStore persists node completions and auto-masters lines on drill/quiz', () => {
  const storage = createMemoryStorage();
  const store = createOpeningProgressStore({ storage });

  const learnNodeId = 'scotch_game:scotch_open_center:learn';
  const drillNodeId = 'scotch_game:scotch_open_center:drill';
  const quizNodeId = 'scotch_game:scotch_open_center:quiz';

  // Completing Learn marks node completed without mastering the line yet
  assert.equal(
    store.markNodeCompleted('scotch_game', learnNodeId, {
      lineId: 'scotch_open_center',
      nodeType: 'learn',
    }),
    true
  );
  assert.equal(store.isNodeCompleted('scotch_game', learnNodeId), true);
  assert.deepEqual(store.getCompletedNodes('scotch_game'), [learnNodeId]);
  assert.equal(store.isLineMastered('scotch_game', 'scotch_open_center'), false);

  // Completing Drill marks node completed AND masters the line
  assert.equal(
    store.markNodeCompleted('scotch_game', drillNodeId, {
      lineId: 'scotch_open_center',
      nodeType: 'drill',
    }),
    true
  );
  assert.equal(store.isNodeCompleted('scotch_game', drillNodeId), true);
  assert.equal(store.isLineMastered('scotch_game', 'scotch_open_center'), true);

  // Completing Quiz marks node completed
  assert.equal(
    store.markNodeCompleted('scotch_game', quizNodeId, {
      lineId: 'scotch_open_center',
      nodeType: 'quiz',
    }),
    true
  );
  // Duplicate call is a no-op
  assert.equal(
    store.markNodeCompleted('scotch_game', quizNodeId, {
      lineId: 'scotch_open_center',
      nodeType: 'quiz',
    }),
    false
  );

  // Rehydrate from chessnuts_opening_progress
  const reloaded = createOpeningProgressStore({ storage });
  assert.deepEqual(reloaded.getCompletedNodes('scotch_game'), [
    learnNodeId,
    drillNodeId,
    quizNodeId,
  ]);
  assert.equal(reloaded.isLineMastered('scotch_game', 'scotch_open_center'), true);
});

test('all OPENING_LIBRARY i18n keys exist in both locales/en.json and locales/fr.json', () => {
  const en = loadLocale('en');
  const fr = loadLocale('fr');

  const keysToCheck = [];
  for (const opening of OPENING_LIBRARY) {
    keysToCheck.push(opening.titleKey, opening.taglineKey);
    for (const line of opening.lines) {
      keysToCheck.push(line.nameKey);
      for (const step of line.steps) {
        if (step.actor === 'player') {
          keysToCheck.push(
            step.promptKey,
            step.hintKey,
            step.explainBestKey,
            step.explainBlunderKey
          );
        }
      }
    }
  }

  for (const key of keysToCheck) {
    const enVal = resolvePath(en, key);
    const frVal = resolvePath(fr, key);
    assert.equal(
      typeof enVal === 'string' && enVal.trim().length > 0,
      true,
      `Missing EN locale key "${key}"`
    );
    assert.equal(
      typeof frVal === 'string' && frVal.trim().length > 0,
      true,
      `Missing FR locale key "${key}"`
    );
  }
});
