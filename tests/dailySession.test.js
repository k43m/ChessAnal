import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STEP_TYPE_KEYS,
  createDailySession,
  createBlunderReflexSession,
} from '../src/drills/dailySession.js';

test('generates balanced 4 (casual), 6 (regular), and 9 (serious) item playlists and includes due mistakes', () => {
  const dueMistake = { id: 'err_42', fen: '4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1', mastered: false };
  const masteredMistake = { id: 'err_old', fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', mastered: true };

  const casual = createDailySession({
    dailyGoalId: 'casual',
    mistakeQueue: [masteredMistake, dueMistake],
  });
  assert.equal(casual.getState().totalCount, 4);
  const revengeStep = casual.getState().items.find((i) => i.type === 'revenge');
  assert.ok(revengeStep, 'Expected a revenge step when due mistakes exist');
  assert.equal(revengeStep.fromMistakeQueue, true);
  assert.equal(revengeStep.id, 'err_42');
  assert.equal(revengeStep.labelKey, STEP_TYPE_KEYS.revenge);

  // When mistake queue is empty, casual still has 4 items falling back cleanly to cct
  const casualEmptyQueue = createDailySession({ dailyGoalId: 'casual', mistakeQueue: [] });
  assert.equal(casualEmptyQueue.getState().totalCount, 4);
  assert.equal(casualEmptyQueue.getState().items.some((i) => i.type === 'revenge'), false);

  const regular = createDailySession({ dailyGoalId: 'regular', mistakeQueue: [dueMistake] });
  assert.equal(regular.getState().totalCount, 6);
  assert.equal(regular.getState().items.some((i) => i.type === 'endgame'), true);

  const serious = createDailySession({ dailyGoalId: 'serious', mistakeQueue: [dueMistake] });
  assert.equal(serious.getState().totalCount, 9);
});

test('tracks combo counter, progressPercent, quit guard, and final SessionCompleteModal summary', () => {
  const session = createDailySession({ dailyGoalId: 'casual' });

  // Before any completed step, no quit confirmation needed
  assert.equal(session.getState().needsQuitConfirm, false);
  assert.equal(session.getState().progressPercent, 0);

  // Step 1: clean first-try pass
  let res = session.recordStepResult({ passed: true, firstTry: true, blunders: 0, xp: 12, nuts: 8, piecesSaved: 1 });
  assert.equal(res.state.completedCount, 1);
  assert.equal(res.state.firstTryStreak, 1);
  assert.equal(res.state.progressPercent, 25);
  assert.equal(res.state.needsQuitConfirm, true);
  assert.equal(res.summary, null);

  // Step 2: clean first-try pass -> 2x combo
  res = session.recordStepResult({ passed: true, firstTry: true, blunders: 0, xp: 15, nuts: 15 });
  assert.equal(res.state.firstTryStreak, 2);
  assert.equal(res.state.bestStreak, 2);
  assert.equal(res.state.progressPercent, 50);

  // Step 3: solved after 1 blunder -> combo resets
  res = session.recordStepResult({ passed: true, firstTry: false, blunders: 1, xp: 10, nuts: 5 });
  assert.equal(res.state.firstTryStreak, 0);
  assert.equal(res.state.bestStreak, 2);
  assert.equal(res.state.progressPercent, 75);

  // Step 4: clean finish -> session completes and emits summary
  res = session.recordStepResult({ passed: true, firstTry: true, blunders: 0, xp: 15, nuts: 10, piecesSaved: 1 });
  assert.equal(res.state.isComplete, true);
  assert.equal(res.state.progressPercent, 100);
  assert.equal(res.state.needsQuitConfirm, false);
  assert.ok(res.summary);
  assert.equal(res.summary.totalSteps, 4);
  assert.equal(res.summary.accuracy, 75);
  assert.equal(res.summary.flawless, false);
  assert.equal(res.summary.titleKey, 'victory.title_great');
  assert.equal(res.summary.xpEarned, 52);
  assert.equal(res.summary.nutsEarned, 38);
  assert.equal(res.summary.piecesSaved, 2);
});

test('5-second Blunder Reflex handles preRound -> playing -> urgent -> hit / miss / timeout', () => {
  let clock = 10000;
  const reflex = createBlunderReflexSession({
    timerMs: 5000,
    now: () => clock,
    rounds: [
      { id: 'r1', targetSquare: 'd5' },
      { id: 'r2', targetSquare: 'f7' },
      { id: 'r3', targetSquare: 'c4' },
    ],
  });

  // Round 1: preRound -> playing -> hit in 1.42s
  assert.equal(reflex.getState().status, 'preRound');
  assert.equal(reflex.getState().autoStartDelayMs, 0);

  reflex.startRound();
  assert.equal(reflex.getState().status, 'playing');

  clock += 1420;
  const hitState = reflex.submitSquare('d5');
  assert.equal(hitState.status, 'hit');
  assert.equal(hitState.reactionSeconds, 1.42);
  assert.equal(hitState.piecesSaved, 1);
  assert.equal(hitState.mascotState, 'happy');
  assert.equal(hitState.bannerKey, 'reflex.hit_banner');

  // Round 2: autoStartDelayMs = 600ms, urgent threshold (< 0.35), then miss
  reflex.nextRound();
  assert.equal(reflex.getState().status, 'preRound');
  assert.equal(reflex.getState().autoStartDelayMs, 600);

  reflex.startRound();
  clock += 3500; // 1500ms left -> ratio 0.30 < 0.35 => urgent!
  const urgentState = reflex.tick();
  assert.equal(urgentState.urgent, true);
  assert.equal(urgentState.remainingMs, 1500);

  clock += 300;
  const missState = reflex.submitSquare('a1');
  assert.equal(missState.status, 'miss');
  assert.equal(missState.piecesSaved, 1);
  assert.equal(missState.mascotState, 'shocked');
  assert.equal(missState.bannerKey, 'reflex.miss_banner');

  // Round 3: timeout at 5000ms
  reflex.nextRound();
  reflex.startRound();
  clock += 5200;
  const timeoutState = reflex.tick();
  assert.equal(timeoutState.status, 'timeout');
  assert.equal(timeoutState.remainingMs, 0);
  assert.equal(timeoutState.timeouts, 1);
  assert.equal(timeoutState.mascotState, 'shocked');
  assert.equal(timeoutState.bannerKey, 'reflex.timeout_banner');

  const done = reflex.nextRound();
  assert.equal(done.status, 'complete');
  assert.equal(done.hits, 1);
  assert.equal(done.misses, 1);
  assert.equal(done.timeouts, 1);
});
