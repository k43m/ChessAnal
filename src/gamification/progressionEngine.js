/**
 * ChessNuts Acorn-to-Oak Progression, Streaks, Quests, Shop & Badges (Spec 07)
 *
 * Zero-dependency reactive gamification engine with deterministic local-date
 * streak tracking, Acorn Shield auto-freeze protection, midnight-resetting
 * Daily Nut-Quests, 7-day rolling Blunder Jar, Visual Cosmetics Shop, and
 * 8 starter achievement evaluators.
 */

export const PROGRESSION_STORAGE_KEY = 'chessnuts_progression';

export const GROWTH_STAGES = Object.freeze([
  Object.freeze({
    id: 'acorn',
    order: 1,
    minXp: 0,
    nextXp: 350,
    titleKey: 'progression.stage.acorn.title',
    eloRangeKey: 'progression.stage.acorn.elo_range',
    goalKey: 'progression.stage.acorn.goal',
    asset: 'stage_1_acorn.png',
  }),
  Object.freeze({
    id: 'sprout',
    order: 2,
    minXp: 350,
    nextXp: 1000,
    titleKey: 'progression.stage.sprout.title',
    eloRangeKey: 'progression.stage.sprout.elo_range',
    goalKey: 'progression.stage.sprout.goal',
    asset: 'stage_2_sprout.png',
  }),
  Object.freeze({
    id: 'sapling',
    order: 3,
    minXp: 1000,
    nextXp: 2200,
    titleKey: 'progression.stage.sapling.title',
    eloRangeKey: 'progression.stage.sapling.elo_range',
    goalKey: 'progression.stage.sapling.goal',
    asset: 'stage_3_sapling.png',
  }),
  Object.freeze({
    id: 'mightyOak',
    order: 4,
    minXp: 2200,
    nextXp: null,
    titleKey: 'progression.stage.mightyOak.title',
    eloRangeKey: 'progression.stage.mightyOak.elo_range',
    goalKey: 'progression.stage.mightyOak.goal',
    asset: 'stage_4_oak.png',
  }),
]);

export const DAILY_QUEST_TEMPLATES = Object.freeze([
  Object.freeze({
    id: 'pins_puzzles',
    titleKey: 'quests.pins_puzzles.title',
    target: 3,
    rewardNuts: 25,
  }),
  Object.freeze({
    id: 'blunder_reflex',
    titleKey: 'quests.blunder_reflex.title',
    target: 3,
    rewardNuts: 30,
  }),
  Object.freeze({
    id: 'opening_survival',
    titleKey: 'quests.opening_survival.title',
    target: 1,
    rewardNuts: 25,
  }),
]);

export const SHOP_ITEMS = Object.freeze({
  frame_classic: Object.freeze({
    id: 'frame_classic',
    category: 'avatar_frame',
    cost: 0,
    ownedByDefault: true,
    nameKey: 'shop.items.frame_classic.name',
    descKey: 'shop.items.frame_classic.desc',
  }),
  frame_gold_glasses: Object.freeze({
    id: 'frame_gold_glasses',
    category: 'avatar_frame',
    cost: 40,
    ownedByDefault: false,
    nameKey: 'shop.items.frame_gold_glasses.name',
    descKey: 'shop.items.frame_gold_glasses.desc',
  }),
  board_oak_wood: Object.freeze({
    id: 'board_oak_wood',
    category: 'board_theme',
    boardThemeId: 'oakWood',
    cost: 75,
    ownedByDefault: false,
    nameKey: 'shop.items.board_oak_wood.name',
    descKey: 'shop.items.board_oak_wood.desc',
  }),
  board_teal_club: Object.freeze({
    id: 'board_teal_club',
    category: 'board_theme',
    boardThemeId: 'tealClub',
    cost: 110,
    ownedByDefault: false,
    nameKey: 'shop.items.board_teal_club.name',
    descKey: 'shop.items.board_teal_club.desc',
  }),
  frame_oak_crown: Object.freeze({
    id: 'frame_oak_crown',
    category: 'avatar_frame',
    cost: 140,
    ownedByDefault: false,
    nameKey: 'shop.items.frame_oak_crown.name',
    descKey: 'shop.items.frame_oak_crown.desc',
  }),
  acorn_shield: Object.freeze({
    id: 'acorn_shield',
    category: 'consumable',
    cost: 50,
    maxStack: 2,
    ownedByDefault: false,
    nameKey: 'shop.items.acorn_shield.name',
    descKey: 'shop.items.acorn_shield.desc',
  }),
});

export const ACHIEVEMENT_IDS = Object.freeze([
  'first_crack',
  'no_hang_streak',
  'cct_scout',
  'reflex_ninja',
  'opening_survivor',
  'mistake_crusher',
  'acorn_collector',
  'mighty_oak',
]);

const ACHIEVEMENT_PREDICATES = Object.freeze({
  first_crack: (s) => s.stats.drillsCompleted >= 1,
  no_hang_streak: (s) => s.stats.flawlessSessions >= 1,
  cct_scout: (s) => s.stats.cctFullScans >= 10,
  reflex_ninja: (s) => s.stats.fastestReflexMs !== null && s.stats.fastestReflexMs < 2000,
  opening_survivor: (s) => s.stats.openingChaptersCompleted >= 1,
  mistake_crusher: (s) => s.stats.mistakesMastered >= 5,
  acorn_collector: (s) => s.lifetimeNutsEarned >= 250,
  mighty_oak: (s) => s.xp >= 2200,
});

function getGlobalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return null;
}

/**
 * Convert a Date or epoch timestamp to a local calendar ISO key (`YYYY-MM-DD`).
 *
 * @param {Date | number | string} dateInput
 * @returns {string}
 */
export function toLocalDateKey(dateInput) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Compute exact integer calendar day difference (`isoB - isoA`) immune to DST shifts.
 *
 * @param {string} isoA
 * @param {string} isoB
 * @returns {number}
 */
export function diffCalendarDays(isoA, isoB) {
  const [yA, mA, dA] = isoA.split('-').map(Number);
  const [yB, mB, dB] = isoB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcB - utcA) / 86400000);
}

/**
 * Shift a `YYYY-MM-DD` calendar key by `deltaDays`.
 *
 * @param {string} isoDate
 * @param {number} deltaDays
 * @returns {string}
 */
export function addCalendarDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Resolve the Acorn-to-Oak growth stage and progress metrics for a given XP total.
 *
 * @param {number} xp
 */
export function getStageForXp(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let activeStage = GROWTH_STAGES[0];
  for (const stage of GROWTH_STAGES) {
    if (safeXp >= stage.minXp) {
      activeStage = stage;
    }
  }

  const xpIntoStage = safeXp - activeStage.minXp;
  const xpToNextStage =
    activeStage.nextXp === null ? 0 : Math.max(0, activeStage.nextXp - safeXp);
  const span = activeStage.nextXp === null ? 1 : activeStage.nextXp - activeStage.minXp;
  const progressPercent =
    activeStage.nextXp === null
      ? 100
      : Math.min(100, Math.round((xpIntoStage / span) * 100));

  return Object.freeze({
    ...activeStage,
    xp: safeXp,
    xpIntoStage,
    xpToNextStage,
    progressPercent,
  });
}

function createFreshQuests() {
  return DAILY_QUEST_TEMPLATES.map((tpl) => ({
    id: tpl.id,
    titleKey: tpl.titleKey,
    target: tpl.target,
    rewardNuts: tpl.rewardNuts,
    progress: 0,
    claimed: false,
  }));
}

function createDefaultProgressionState(todayKey) {
  return {
    xp: 0,
    nutsBalance: 0,
    lifetimeNutsEarned: 0,
    streakCurrent: 0,
    streakBest: 0,
    lastActiveDate: null,
    streakFreezeCount: 0,
    shieldSavedBanner: null,
    questsDate: todayKey,
    quests: createFreshQuests(),
    blunderJarLog: [],
    ownedItems: ['frame_classic'],
    equippedFrame: 'frame_classic',
    equippedBoardTheme: 'woodland',
    unlockedAchievements: [],
    stats: {
      drillsCompleted: 0,
      sessionsCompleted: 0,
      flawlessSessions: 0,
      cctFullScans: 0,
      reflexHits: 0,
      fastestReflexMs: null,
      openingChaptersCompleted: 0,
      mistakesMastered: 0,
    },
  };
}

function hydrateState(storage, todayKey) {
  const base = createDefaultProgressionState(todayKey);
  if (!storage || typeof storage.getItem !== 'function') {
    return base;
  }

  try {
    const raw = storage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;

    if (typeof parsed.xp === 'number' && parsed.xp >= 0) base.xp = parsed.xp;
    if (typeof parsed.nutsBalance === 'number' && parsed.nutsBalance >= 0) {
      base.nutsBalance = parsed.nutsBalance;
    }
    if (typeof parsed.lifetimeNutsEarned === 'number' && parsed.lifetimeNutsEarned >= 0) {
      base.lifetimeNutsEarned = parsed.lifetimeNutsEarned;
    }
    if (typeof parsed.streakCurrent === 'number' && parsed.streakCurrent >= 0) {
      base.streakCurrent = parsed.streakCurrent;
    }
    if (typeof parsed.streakBest === 'number' && parsed.streakBest >= 0) {
      base.streakBest = parsed.streakBest;
    }
    if (typeof parsed.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastActiveDate)) {
      base.lastActiveDate = parsed.lastActiveDate;
    }
    if (typeof parsed.streakFreezeCount === 'number' && parsed.streakFreezeCount >= 0) {
      base.streakFreezeCount = Math.min(SHOP_ITEMS.acorn_shield.maxStack, parsed.streakFreezeCount);
    }
    if (parsed.shieldSavedBanner && typeof parsed.shieldSavedBanner === 'object') {
      base.shieldSavedBanner = { ...parsed.shieldSavedBanner };
    }
    if (typeof parsed.questsDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.questsDate)) {
      base.questsDate = parsed.questsDate;
    }
    if (Array.isArray(parsed.quests) && parsed.quests.length === DAILY_QUEST_TEMPLATES.length) {
      base.quests = DAILY_QUEST_TEMPLATES.map((tpl) => {
        const saved = parsed.quests.find((q) => q && q.id === tpl.id);
        return {
          id: tpl.id,
          titleKey: tpl.titleKey,
          target: tpl.target,
          rewardNuts: tpl.rewardNuts,
          progress: saved && typeof saved.progress === 'number' ? Math.max(0, saved.progress) : 0,
          claimed: Boolean(saved && saved.claimed),
        };
      });
    }
    if (Array.isArray(parsed.blunderJarLog)) {
      base.blunderJarLog = parsed.blunderJarLog
        .filter((e) => e && typeof e.date === 'string' && typeof e.count === 'number' && e.count > 0)
        .map((e) => ({ date: e.date, count: e.count }));
    }
    if (Array.isArray(parsed.ownedItems)) {
      const validOwned = parsed.ownedItems.filter(
        (id) =>
          Object.prototype.hasOwnProperty.call(SHOP_ITEMS, id) &&
          SHOP_ITEMS[id].category !== 'consumable'
      );
      base.ownedItems = Array.from(new Set(['frame_classic', ...validOwned]));
    }
    if (
      typeof parsed.equippedFrame === 'string' &&
      base.ownedItems.includes(parsed.equippedFrame) &&
      SHOP_ITEMS[parsed.equippedFrame]?.category === 'avatar_frame'
    ) {
      base.equippedFrame = parsed.equippedFrame;
    }
    if (
      parsed.equippedBoardTheme === 'woodland' ||
      parsed.equippedBoardTheme === 'oakWood' ||
      parsed.equippedBoardTheme === 'tealClub'
    ) {
      base.equippedBoardTheme = parsed.equippedBoardTheme;
    }
    if (Array.isArray(parsed.unlockedAchievements)) {
      base.unlockedAchievements = Array.from(
        new Set(parsed.unlockedAchievements.filter((id) => ACHIEVEMENT_IDS.includes(id)))
      );
    }
    if (parsed.stats && typeof parsed.stats === 'object') {
      base.stats = {
        ...base.stats,
        ...parsed.stats,
      };
    }
  } catch {
    // Fall back cleanly to defaults if storage contains invalid JSON.
  }

  return base;
}

/**
 * Create the ChessNuts Progression & Gamification Engine.
 *
 * @param {object} [options]
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [options.storage]
 * @param {() => Date | number} [options.now] Injectable clock for deterministic date testing.
 */
export function createProgressionEngine({
  storage = undefined,
  now = () => Date.now(),
} = {}) {
  const resolvedStorage = storage === undefined ? getGlobalStorage() : storage;
  const getTodayKey = () => toLocalDateKey(now());

  let state = hydrateState(resolvedStorage, getTodayKey());

  /** @type {Set<(snapshot: ReturnType<typeof buildSnapshot>) => void>} */
  const listeners = new Set();

  function persist() {
    if (!resolvedStorage || typeof resolvedStorage.setItem !== 'function') return;
    try {
      resolvedStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write quota errors.
    }
  }

  function pruneBlunderJar(todayKey) {
    state.blunderJarLog = state.blunderJarLog.filter((entry) => {
      const age = diffCalendarDays(entry.date, todayKey);
      return age >= 0 && age < 7;
    });
  }

  function getPiecesSavedThisWeek(todayKey) {
    let total = 0;
    for (const entry of state.blunderJarLog) {
      const age = diffCalendarDays(entry.date, todayKey);
      if (age >= 0 && age < 7) {
        total += entry.count;
      }
    }
    return total;
  }

  function addBlunderJarPieces(count, todayKey) {
    const safeCount = Math.max(0, Number(count) || 0);
    if (safeCount === 0) return;
    const existing = state.blunderJarLog.find((entry) => entry.date === todayKey);
    if (existing) {
      existing.count += safeCount;
    } else {
      state.blunderJarLog.push({ date: todayKey, count: safeCount });
    }
    pruneBlunderJar(todayKey);
  }

  /**
   * Synchronize midnight quest resets, rolling 7-day Blunder Jar window,
   * and daily streak / Acorn Shield auto-freeze evaluation.
   */
  function syncCalendarState() {
    const todayKey = getTodayKey();
    let mutated = false;

    // 1. Reset Daily Nut-Quests at local midnight
    if (state.questsDate !== todayKey) {
      state.questsDate = todayKey;
      state.quests = createFreshQuests();
      mutated = true;
    }

    // 2. Prune Blunder Jar entries outside rolling 7-day window
    const beforeLen = state.blunderJarLog.length;
    pruneBlunderJar(todayKey);
    if (state.blunderJarLog.length !== beforeLen) {
      mutated = true;
    }

    // 3. Evaluate streak gap & Acorn Shield auto-consumption
    if (state.lastActiveDate && state.streakCurrent > 0) {
      const gap = diffCalendarDays(state.lastActiveDate, todayKey);
      if (gap === 2) {
        // Missed exactly 1 full calendar day
        if (state.streakFreezeCount > 0) {
          state.streakFreezeCount -= 1;
          state.lastActiveDate = addCalendarDays(todayKey, -1);
          state.shieldSavedBanner = {
            streakCount: state.streakCurrent,
            messageKey: 'progression.streak.shield_saved_banner',
            date: todayKey,
          };
          mutated = true;
        } else {
          state.streakCurrent = 0;
          mutated = true;
        }
      } else if (gap >= 3) {
        // Missed 2 or more calendar days -> clean streak reset
        state.streakCurrent = 0;
        mutated = true;
      }
    }

    if (mutated) {
      persist();
    }
    return todayKey;
  }

  function markActivityToday(todayKey) {
    if (state.lastActiveDate === todayKey) {
      return;
    }
    if (state.lastActiveDate && diffCalendarDays(state.lastActiveDate, todayKey) === 1) {
      state.streakCurrent += 1;
    } else {
      state.streakCurrent = 1;
    }
    if (state.streakCurrent > state.streakBest) {
      state.streakBest = state.streakCurrent;
    }
    state.lastActiveDate = todayKey;
  }

  function incrementQuest(questId, amount = 1) {
    const quest = state.quests.find((q) => q.id === questId);
    if (!quest || quest.claimed) return;
    quest.progress = Math.min(quest.target, quest.progress + amount);
  }

  function evaluateAchievements() {
    const newlyUnlocked = [];
    for (const id of ACHIEVEMENT_IDS) {
      if (state.unlockedAchievements.includes(id)) continue;
      const predicate = ACHIEVEMENT_PREDICATES[id];
      if (predicate && predicate(state)) {
        state.unlockedAchievements.push(id);
        newlyUnlocked.push(id);
      }
    }
    return newlyUnlocked;
  }

  function buildSnapshot() {
    const todayKey = getTodayKey();
    const stage = getStageForXp(state.xp);
    const quests = state.quests.map((q) =>
      Object.freeze({
        ...q,
        completed: q.progress >= q.target,
        claimable: q.progress >= q.target && !q.claimed,
      })
    );
    const achievements = ACHIEVEMENT_IDS.map((id) =>
      Object.freeze({
        id,
        nameKey: `achievements.items.${id}.name`,
        descKey: `achievements.items.${id}.desc`,
        unlocked: state.unlockedAchievements.includes(id),
      })
    );

    return Object.freeze({
      xp: state.xp,
      stage,
      nutsBalance: state.nutsBalance,
      lifetimeNutsEarned: state.lifetimeNutsEarned,
      streakCurrent: state.streakCurrent,
      streakBest: state.streakBest,
      lastActiveDate: state.lastActiveDate,
      streakFreezeCount: state.streakFreezeCount,
      shieldSavedBanner: state.shieldSavedBanner
        ? Object.freeze({ ...state.shieldSavedBanner })
        : null,
      piecesSavedThisWeek: getPiecesSavedThisWeek(todayKey),
      questsDate: state.questsDate,
      quests: Object.freeze(quests),
      ownedItems: Object.freeze([...state.ownedItems]),
      equippedFrame: state.equippedFrame,
      equippedBoardTheme: state.equippedBoardTheme,
      unlockedAchievements: Object.freeze([...state.unlockedAchievements]),
      achievements: Object.freeze(achievements),
      stats: Object.freeze({ ...state.stats }),
    });
  }

  function notify() {
    const snapshot = buildSnapshot();
    for (const listener of Array.from(listeners)) {
      listener(snapshot);
    }
    return snapshot;
  }

  function applyReward({ xpDelta = 0, nutsDelta = 0, piecesSaved = 0, mutateStats }) {
    const todayKey = syncCalendarState();
    const xpBefore = state.xp;
    const stageBefore = getStageForXp(xpBefore);

    if (typeof mutateStats === 'function') {
      mutateStats(todayKey);
    }

    const safeXp = Math.max(0, Number(xpDelta) || 0);
    const safeNuts = Math.max(0, Number(nutsDelta) || 0);

    state.xp += safeXp;
    state.nutsBalance += safeNuts;
    state.lifetimeNutsEarned += safeNuts;

    if (piecesSaved > 0) {
      addBlunderJarPieces(piecesSaved, todayKey);
    }

    markActivityToday(todayKey);
    const newlyUnlockedAchievements = evaluateAchievements();

    const xpAfter = state.xp;
    const stageAfter = getStageForXp(xpAfter);
    const leveledUp = stageAfter.order > stageBefore.order;

    persist();
    const snapshot = notify();

    return {
      xpBefore,
      xpAfter,
      xpDelta: safeXp,
      nutsDelta: safeNuts,
      stageBefore,
      stageAfter,
      leveledUp,
      newlyUnlockedAchievements,
      state: snapshot,
    };
  }

  // Run rollover check on engine initialization (triggers Acorn Shield on launch if needed)
  syncCalendarState();

  function getState() {
    syncCalendarState();
    return buildSnapshot();
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /**
   * Credit a completed C.C.T. / puzzle / opening drill per Spec 07 earn rules.
   */
  function recordDrillReward({
    firstTry = true,
    allCctScanned = false,
    mode = 'cct',
    flawless = false,
    piecesSaved = 0,
  } = {}) {
    const xpDelta = firstTry ? 15 : 10;
    const scanBonus = firstTry && allCctScanned ? 5 : 0;
    const flawlessBonus = flawless ? 20 : 0;
    const nutsDelta = (firstTry ? 10 : 5) + scanBonus + flawlessBonus;

    return applyReward({
      xpDelta,
      nutsDelta,
      piecesSaved,
      mutateStats() {
        state.stats.drillsCompleted += 1;
        if (allCctScanned) {
          state.stats.cctFullScans += 1;
        }
        if (mode === 'cct') {
          incrementQuest('pins_puzzles', 1);
        } else if (mode === 'opening') {
          state.stats.openingChaptersCompleted += 1;
          incrementQuest('opening_survival', 1);
        }
      },
    });
  }

  /**
   * Credit a 5-Second Blunder Reflex hit (`+12 XP`, `+8 Nuts`, `+1 Blunder Jar`).
   */
  function recordReflexHit({ reactionMs = 2500 } = {}) {
    return applyReward({
      xpDelta: 12,
      nutsDelta: 8,
      piecesSaved: 1,
      mutateStats() {
        state.stats.drillsCompleted += 1;
        state.stats.reflexHits += 1;
        if (typeof reactionMs === 'number' && Number.isFinite(reactionMs) && reactionMs >= 0) {
          if (state.stats.fastestReflexMs === null || reactionMs < state.stats.fastestReflexMs) {
            state.stats.fastestReflexMs = reactionMs;
          }
        }
        incrementQuest('blunder_reflex', 1);
      },
    });
  }

  /**
   * Credit mastering a past mistake from the Review Queue (`+20 XP`, `+15 Nuts`).
   */
  function recordMistakeMastered({ piecesSaved = 1 } = {}) {
    return applyReward({
      xpDelta: 20,
      nutsDelta: 15,
      piecesSaved,
      mutateStats() {
        state.stats.drillsCompleted += 1;
        state.stats.mistakesMastered += 1;
      },
    });
  }

  /**
   * Credit completing a Daily Workout session (`+50 XP`, `+30 Nuts`, `+20 Nuts` if flawless).
   */
  function recordSessionComplete({
    flawless = false,
    openingChapterCompleted = false,
    piecesSaved = 0,
    bonusXp = 0,
    bonusNuts = 0,
  } = {}) {
    const xpDelta = 50 + Math.max(0, Number(bonusXp) || 0);
    const nutsDelta = 30 + (flawless ? 20 : 0) + Math.max(0, Number(bonusNuts) || 0);

    return applyReward({
      xpDelta,
      nutsDelta,
      piecesSaved,
      mutateStats() {
        state.stats.sessionsCompleted += 1;
        if (flawless) {
          state.stats.flawlessSessions += 1;
        }
        if (openingChapterCompleted) {
          state.stats.openingChaptersCompleted += 1;
          incrementQuest('opening_survival', 1);
        }
      },
    });
  }

  /**
   * Claim a completed Daily Nut-Quest reward (`+25`–`+30` Nuts).
   *
   * @param {'pins_puzzles' | 'blunder_reflex' | 'opening_survival'} questId
   */
  function claimQuest(questId) {
    syncCalendarState();
    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) {
      return { ok: false, reason: 'unknown_quest' };
    }
    if (quest.claimed) {
      return { ok: false, reason: 'already_claimed' };
    }
    if (quest.progress < quest.target) {
      return { ok: false, reason: 'not_completed' };
    }

    quest.claimed = true;
    state.nutsBalance += quest.rewardNuts;
    state.lifetimeNutsEarned += quest.rewardNuts;
    const newlyUnlockedAchievements = evaluateAchievements();

    persist();
    const snapshot = notify();

    return {
      ok: true,
      questId,
      rewardNuts: quest.rewardNuts,
      nutsBalance: state.nutsBalance,
      newlyUnlockedAchievements,
      state: snapshot,
    };
  }

  /**
   * Purchase an item from the Visual Cosmetics & Consumables Shop (`SHOP_ITEMS`).
   *
   * @param {keyof typeof SHOP_ITEMS} itemId
   */
  function buyItem(itemId) {
    syncCalendarState();
    const item = SHOP_ITEMS[itemId];
    if (!item) {
      return { ok: false, reason: 'unknown_item' };
    }

    if (item.category === 'consumable') {
      if (state.streakFreezeCount >= item.maxStack) {
        return { ok: false, reason: 'max_stack_reached', maxStack: item.maxStack };
      }
      if (state.nutsBalance < item.cost) {
        return {
          ok: false,
          reason: 'insufficient_nuts',
          messageKey: 'shop.insufficient_nuts',
        };
      }
      state.nutsBalance -= item.cost;
      state.streakFreezeCount += 1;
      persist();
      const snapshot = notify();
      return {
        ok: true,
        item,
        nutsBalance: state.nutsBalance,
        streakFreezeCount: state.streakFreezeCount,
        state: snapshot,
      };
    }

    if (state.ownedItems.includes(itemId)) {
      return { ok: false, reason: 'already_owned' };
    }
    if (state.nutsBalance < item.cost) {
      return {
        ok: false,
        reason: 'insufficient_nuts',
        messageKey: 'shop.insufficient_nuts',
      };
    }

    state.nutsBalance -= item.cost;
    state.ownedItems.push(itemId);
    persist();
    const snapshot = notify();

    return {
      ok: true,
      item,
      nutsBalance: state.nutsBalance,
      ownedItems: snapshot.ownedItems,
      state: snapshot,
    };
  }

  /**
   * Equip an owned cosmetic item (updates active avatar frame or unlocked board theme).
   *
   * @param {keyof typeof SHOP_ITEMS} itemId
   */
  function equipItem(itemId) {
    syncCalendarState();
    const item = SHOP_ITEMS[itemId];
    if (!item) {
      return { ok: false, reason: 'unknown_item' };
    }
    if (item.category === 'consumable') {
      return { ok: false, reason: 'not_equippable' };
    }
    if (!state.ownedItems.includes(itemId)) {
      return { ok: false, reason: 'not_owned' };
    }

    if (item.category === 'avatar_frame') {
      state.equippedFrame = itemId;
    } else if (item.category === 'board_theme' && item.boardThemeId) {
      state.equippedBoardTheme = item.boardThemeId;
    }

    persist();
    const snapshot = notify();

    return {
      ok: true,
      item,
      equippedFrame: state.equippedFrame,
      equippedBoardTheme: state.equippedBoardTheme,
      state: snapshot,
    };
  }

  function dismissShieldBanner() {
    if (!state.shieldSavedBanner) return getState();
    state.shieldSavedBanner = null;
    persist();
    return notify();
  }

  function checkDailyRollover() {
    syncCalendarState();
    return buildSnapshot();
  }

  return Object.freeze({
    getState,
    subscribe,
    checkDailyRollover,
    recordDrillReward,
    recordReflexHit,
    recordMistakeMastered,
    recordSessionComplete,
    claimQuest,
    buyItem,
    equipItem,
    dismissShieldBanner,
  });
}

export const progressionEngine = createProgressionEngine();

export default progressionEngine;
