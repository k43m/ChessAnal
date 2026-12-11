import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SHOP_ITEMS,
  getStageForXp,
  createProgressionEngine,
} from '../src/gamification/progressionEngine.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

function makeDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

test('resolves exact Acorn-to-Oak growth stage thresholds (0 / 350 / 1000 / 2200 XP) and detects stage-up', () => {
  assert.equal(getStageForXp(0).id, 'acorn');
  assert.equal(getStageForXp(349).id, 'acorn');
  assert.equal(getStageForXp(350).id, 'sprout');
  assert.equal(getStageForXp(999).id, 'sprout');
  assert.equal(getStageForXp(1000).id, 'sapling');
  assert.equal(getStageForXp(2199).id, 'sapling');
  assert.equal(getStageForXp(2200).id, 'mightyOak');
  assert.equal(getStageForXp(2200).xpToNextStage, 0);

  const storage = createMemoryStorage();
  const engine = createProgressionEngine({ storage, now: () => makeDate('2026-12-01') });

  // Bring player to 340 XP (still Acorn)
  engine.recordSessionComplete({ bonusXp: 290 });
  assert.equal(engine.getState().xp, 340);
  assert.equal(engine.getState().stage.id, 'acorn');

  // Next drill (+15 XP -> 355 XP) crosses 350 XP threshold into Sprout!
  const levelUpResult = engine.recordDrillReward({ firstTry: true, allCctScanned: true });
  assert.equal(levelUpResult.stageBefore.id, 'acorn');
  assert.equal(levelUpResult.stageAfter.id, 'sprout');
  assert.equal(levelUpResult.leveledUp, true);
  assert.equal(levelUpResult.xpAfter, 355);
  assert.equal(levelUpResult.nutsDelta, 15);
});

test('tracks Daily Nut-Quests, 1-tap claiming, and resets cleanly at local midnight', () => {
  let today = makeDate('2026-12-01');
  const storage = createMemoryStorage();
  const engine = createProgressionEngine({ storage, now: () => today });

  // Complete 3 C.C.T. drills -> pins_puzzles quest becomes claimable
  engine.recordDrillReward({ mode: 'cct' });
  engine.recordDrillReward({ mode: 'cct' });
  assert.equal(engine.claimQuest('pins_puzzles').ok, false);

  engine.recordDrillReward({ mode: 'cct' });
  const pinsQuest = engine.getState().quests.find((q) => q.id === 'pins_puzzles');
  assert.equal(pinsQuest.progress, 3);
  assert.equal(pinsQuest.claimable, true);

  const balanceBefore = engine.getState().nutsBalance;
  const claimRes = engine.claimQuest('pins_puzzles');
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.rewardNuts, 25);
  assert.equal(engine.getState().nutsBalance, balanceBefore + 25);

  // Double-claim prevented
  assert.equal(engine.claimQuest('pins_puzzles').ok, false);

  // Cross local midnight -> quests reset cleanly
  today = makeDate('2026-12-02');
  const nextDayState = engine.getState();
  assert.equal(nextDayState.questsDate, '2026-12-02');
  assert.equal(nextDayState.quests.every((q) => q.progress === 0 && q.claimed === false), true);
});

test('auto-consumes Acorn Shield across a 1-day gap and resets streak on a 2+ day gap', () => {
  let today = makeDate('2026-12-01');
  const storage = createMemoryStorage();
  const engine = createProgressionEngine({ storage, now: () => today });

  // Day 1 & Day 2 activity builds a 2-day streak and earns enough Nuts to buy an Acorn Shield (50)
  engine.recordSessionComplete({ flawless: true }); // +50 Nuts on Dec 1
  assert.equal(engine.getState().streakCurrent, 1);

  today = makeDate('2026-12-02');
  engine.recordSessionComplete(); // +30 Nuts on Dec 2
  assert.equal(engine.getState().streakCurrent, 2);

  // Buy 1 Acorn Shield
  const shieldBuy = engine.buyItem('acorn_shield');
  assert.equal(shieldBuy.ok, true);
  assert.equal(engine.getState().streakFreezeCount, 1);

  // Miss 1 full day (Dec 3), launch on Dec 4 -> shield auto-consumes and preserves 2-day streak!
  today = makeDate('2026-12-04');
  const savedState = engine.getState();
  assert.equal(savedState.streakCurrent, 2);
  assert.equal(savedState.streakFreezeCount, 0);
  assert.ok(savedState.shieldSavedBanner);
  assert.equal(savedState.shieldSavedBanner.streakCount, 2);
  assert.equal(savedState.shieldSavedBanner.messageKey, 'progression.streak.shield_saved_banner');

  // Playing on Dec 4 increments preserved streak to 3!
  engine.recordDrillReward();
  assert.equal(engine.getState().streakCurrent, 3);

  // Dismiss banner
  engine.dismissShieldBanner();
  assert.equal(engine.getState().shieldSavedBanner, null);

  // Buy another shield, then miss 2 full days (Dec 5 & Dec 6), return Dec 7 -> 2+ day gap resets streak cleanly
  engine.recordSessionComplete({ bonusNuts: 50 });
  assert.equal(engine.buyItem('acorn_shield').ok, true);

  today = makeDate('2026-12-07');
  const resetState = engine.getState();
  assert.equal(resetState.streakCurrent, 0);
  assert.equal(resetState.streakFreezeCount, 1);
});

test('enforces Visual Cosmetics Shop purchases, insufficient funds, duplicate guards, equip, and max stack 2', () => {
  const storage = createMemoryStorage();
  const engine = createProgressionEngine({ storage, now: () => makeDate('2026-12-01') });

  assert.equal(Object.keys(SHOP_ITEMS).length, 6);

  // Cannot buy without Nuts
  const brokeRes = engine.buyItem('frame_gold_glasses');
  assert.equal(brokeRes.ok, false);
  assert.equal(brokeRes.reason, 'insufficient_nuts');
  assert.equal(brokeRes.messageKey, 'shop.insufficient_nuts');

  // Cannot equip unowned item
  assert.equal(engine.equipItem('board_oak_wood').ok, false);

  // Credit 300 Nuts via sessions
  engine.recordSessionComplete({ bonusNuts: 270 });
  assert.equal(engine.getState().nutsBalance, 300);

  // Buy & equip Oak Wood Board (75)
  const buyBoard = engine.buyItem('board_oak_wood');
  assert.equal(buyBoard.ok, true);
  assert.equal(engine.getState().nutsBalance, 225);

  // Duplicate cosmetic purchase blocked
  assert.equal(engine.buyItem('board_oak_wood').reason, 'already_owned');

  const equipBoard = engine.equipItem('board_oak_wood');
  assert.equal(equipBoard.ok, true);
  assert.equal(engine.getState().equippedBoardTheme, 'oakWood');

  // Buy & equip Gold Glasses frame (40)
  assert.equal(engine.buyItem('frame_gold_glasses').ok, true);
  assert.equal(engine.equipItem('frame_gold_glasses').ok, true);
  assert.equal(engine.getState().equippedFrame, 'frame_gold_glasses');

  // Acorn Shield enforces max stack of 2
  assert.equal(engine.buyItem('acorn_shield').ok, true);
  assert.equal(engine.buyItem('acorn_shield').ok, true);
  assert.equal(engine.getState().streakFreezeCount, 2);
  const thirdShield = engine.buyItem('acorn_shield');
  assert.equal(thirdShield.ok, false);
  assert.equal(thirdShield.reason, 'max_stack_reached');
});

test('tracks rolling 7-day Blunder Jar window and unlocks all 8 starter achievements', () => {
  let today = makeDate('2026-12-01');
  const storage = createMemoryStorage();
  const engine = createProgressionEngine({ storage, now: () => today });

  // Dec 1: save 2 pieces in Reflex (one under 2000ms -> reflex_ninja + first_crack)
  engine.recordReflexHit({ reactionMs: 1450 });
  engine.recordReflexHit({ reactionMs: 2800 });
  assert.equal(engine.getState().piecesSavedThisWeek, 2);
  assert.equal(engine.getState().unlockedAchievements.includes('first_crack'), true);
  assert.equal(engine.getState().unlockedAchievements.includes('reflex_ninja'), true);

  // Dec 6 (within 7 days): save 1 more piece -> total 3
  today = makeDate('2026-12-06');
  engine.recordReflexHit({ reactionMs: 2100 });
  assert.equal(engine.getState().piecesSavedThisWeek, 3);

  // Dec 8 (7 days after Dec 1): Dec 1 entries expire out of rolling 7-day window, Dec 6 entry stays!
  today = makeDate('2026-12-08');
  assert.equal(engine.getState().piecesSavedThisWeek, 1);

  // Trigger remaining achievements: cct_scout (10 scans), opening_survivor, mistake_crusher (5), no_hang_streak, acorn_collector (250 nuts), mighty_oak (2200 XP)
  for (let i = 0; i < 10; i += 1) {
    engine.recordDrillReward({ firstTry: true, allCctScanned: true, mode: 'cct' });
  }
  engine.recordDrillReward({ mode: 'opening' });
  for (let i = 0; i < 5; i += 1) {
    engine.recordMistakeMastered();
  }
  engine.recordSessionComplete({ flawless: true, bonusXp: 2000, bonusNuts: 100 });

  const unlocked = engine.getState().unlockedAchievements;
  for (const badgeId of [
    'first_crack',
    'no_hang_streak',
    'cct_scout',
    'reflex_ninja',
    'opening_survivor',
    'mistake_crusher',
    'acorn_collector',
    'mighty_oak',
  ]) {
    assert.equal(unlocked.includes(badgeId), true, `Expected achievement "${badgeId}" to be unlocked`);
  }
});
