/**
 * ChessNuts Unified App Shell Controller (Spec 05)
 *
 * Zero-dependency vanilla ESM controller wiring i18n, profileStore, sfxEngine,
 * progressionEngine, mistakeQueue, boardController, cctEngine, dailySession,
 * starter drills, and all UI components into a complete playable bilingual app.
 */

import { createI18n } from './i18n/index.js';
import { createProfileStore } from './state/profileStore.js';
import { createSfxEngine } from './audio/sfxEngine.js';
import {
  createBoardController,
  generateLegalMoves,
  parseFen,
  applyMoveToPosition,
  toFen,
} from './chess/boardController.js';
import { createCctDrill } from './drills/cctEngine.js';
import {
  createDailySession,
  createBlunderReflexSession,
} from './drills/dailySession.js';
import { createMistakeQueue } from './drills/mistakeQueue.js';
import {
  SHOP_ITEMS,
  createProgressionEngine,
  getStageForXp,
  toLocalDateKey,
} from './gamification/progressionEngine.js';
import {
  MVP_DRILLS,
  getDrillsByTrack,
  getDrillsByType,
  getDrillById,
  getStarterDrillPools,
} from './data/mvpDrills.js';
import {
  OPENING_LIBRARY,
  getOpenings,
  getOpeningById,
  getLineById,
  getOpeningCourse,
} from './data/openingLibrary.js';
import {
  createOpeningLineRunner,
  createOpeningProgressStore,
} from './drills/openingLineRunner.js';
import { applyThemeToDocument } from './theme/theme.js';
import * as Components from './components/index.js';

const QUEST_ICONS = Object.freeze({
  pins_puzzles: '🎯',
  blunder_reflex: '⚡',
  opening_survival: '📖',
});

const BOARD_THEME_SHOP_MAP = Object.freeze({
  board_oak_wood: 'oakWood',
  board_teal_club: 'tealClub',
});

function mapArrowsForBoard(arrows = []) {
  return arrows.map((arrow) => ({
    from: arrow.from,
    to: arrow.to,
    type: arrow.type || arrow.kind || arrow.color || 'hint',
  }));
}

function mapQuestsForHome(quests = []) {
  return quests.map((q) => ({
    id: q.id,
    icon: QUEST_ICONS[q.id] || '🌰',
    titleKey: q.titleKey,
    current: q.progress,
    target: q.target,
    reward: q.rewardNuts,
    claimed: Boolean(q.claimed),
  }));
}

function getUnlockedBoardThemes(ownedItems = [], unlockAll = false) {
  if (unlockAll) return ['woodland', 'oakWood', 'tealClub'];
  const unlocked = ['woodland'];
  for (const [shopId, themeId] of Object.entries(BOARD_THEME_SHOP_MAP)) {
    if (ownedItems.includes(shopId)) {
      unlocked.push(themeId);
    }
  }
  return unlocked;
}

function normalizeUrlBase(base) {
  if (typeof base !== 'string' || !base) return './';
  return base.endsWith('/') ? base : `${base}/`;
}

/**
 * Create a ChessNuts application controller instance.
 *
 * @param {object} [options]
 * @param {Document | null} [options.document]
 * @param {Window | null} [options.window]
 * @param {{ language?: string, languages?: readonly string[] } | null} [options.navigator]
 * @param {Storage | null} [options.storage]
 * @param {Record<string, Record<string, unknown>>} [options.dictionaries]
 * @param {typeof fetch} [options.fetchFn]
 * @param {() => Date | number} [options.now]
 * @param {string} [options.assetBasePath='../mobile/']
 * @param {string} [options.localeBasePath='../locales/']
 */
export function createChessNutsApp({
  document: docOption = undefined,
  window: winOption = undefined,
  navigator: navOption = undefined,
  storage = undefined,
  dictionaries = null,
  fetchFn = undefined,
  now = () => Date.now(),
  assetBasePath = '../mobile/',
  localeBasePath = '../locales/',
} = {}) {
  const doc = docOption === undefined && typeof document !== 'undefined' ? document : docOption;
  const win = winOption === undefined && typeof window !== 'undefined' ? window : winOption;
  const nav =
    navOption !== undefined
      ? navOption
      : win && win.navigator
        ? win.navigator
        : typeof navigator !== 'undefined'
          ? navigator
          : null;
  const resolvedFetch =
    typeof fetchFn === 'function'
      ? fetchFn
      : typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function'
        ? globalThis.fetch.bind(globalThis)
        : null;

  const i18n = createI18n({
    dictionaries: dictionaries || {},
    storage,
    document: doc,
    navigator: nav,
  });
  const profileStore = createProfileStore({ storage });
  const sfxEngine = createSfxEngine({
    enabled: profileStore.getState().settings.sfxEnabled,
  });
  const progressionEngine = createProgressionEngine({ storage, now });
  const mistakeQueue = createMistakeQueue({ storage, now });
  const openingProgressStore = createOpeningProgressStore({ storage });

  const resolvedAssetBase = normalizeUrlBase(assetBasePath);
  const resolvedLocaleBase = normalizeUrlBase(localeBasePath);

  // Runtime UI state
  let mounted = false;
  let unlockAll = false;
  let settingsOpen = false;
  let dailyCompletedToday = false;
  let openingSideFilter = 'all';
  let activeCourseOpeningId = null;
  let recentDrillIds = [];
  let lastReactionIndex = { blunder: -1, brilliant: -1, thinking: -1 };
  let activeSession = null;
  let activeOpeningSession = null;
  let activeVictoryModal = null;
  let activeReflexInterval = null;
  let activeReflexAutoTimer = null;
  const pendingAnimTimers = new Set();

  // Mounted DOM layer references
  let rootEl = null;
  let mainViewEl = null;
  let bottomNavEl = null;
  let modalLayerEl = null;
  let drawerLayerEl = null;

  // Mounted component instances for clean teardown
  let currentMainComponents = [];
  let activeBoardComponent = null;
  let bottomTabComponent = null;
  let settingsDrawerComponent = null;
  let victoryModalComponent = null;
  const unsubscribers = [];

  function clearPendingAnimations() {
    const clearFn =
      win && typeof win.clearTimeout === 'function' ? win.clearTimeout.bind(win) : clearTimeout;
    for (const id of pendingAnimTimers) {
      clearFn(id);
    }
    pendingAnimTimers.clear();
  }

  function scheduleAnim(fn, ms) {
    if (!win || typeof win.setTimeout !== 'function') {
      return null;
    }
    const id = win.setTimeout(() => {
      pendingAnimTimers.delete(id);
      fn();
    }, ms);
    pendingAnimTimers.add(id);
    return id;
  }

  function clearTimers() {
    clearPendingAnimations();
    if (activeReflexInterval !== null) {
      clearInterval(activeReflexInterval);
      activeReflexInterval = null;
    }
    if (activeReflexAutoTimer !== null) {
      clearTimeout(activeReflexAutoTimer);
      activeReflexAutoTimer = null;
    }
  }

  function destroyMainComponents() {
    for (const comp of currentMainComponents) {
      if (comp && typeof comp.destroy === 'function') {
        comp.destroy();
      }
    }
    currentMainComponents = [];
    activeBoardComponent = null;
    if (mainViewEl) {
      mainViewEl.replaceChildren();
    }
  }

  function syncTheme() {
    const { settings } = profileStore.getState();
    applyThemeToDocument({
      mode: settings.themeMode,
      board: settings.boardTheme,
      target: doc && doc.documentElement ? doc.documentElement : null,
    });
  }

  function ensureShellLayers() {
    if (!doc) return false;
    rootEl = doc.getElementById('cn-app-root');
    if (!rootEl) return false;

    const getOrCreateLayer = (id, className) => {
      let el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('div');
        el.id = id;
        el.className = className;
        rootEl.appendChild(el);
      }
      return el;
    };

    mainViewEl = getOrCreateLayer('cn-main-view', 'cn-app-main');
    bottomNavEl = getOrCreateLayer('cn-bottom-nav', 'cn-app-nav');
    modalLayerEl = getOrCreateLayer('cn-modal-layer', 'cn-app-modals');
    drawerLayerEl = getOrCreateLayer('cn-drawer-layer', 'cn-app-drawers');
    return true;
  }

  async function loadDictionariesIfNeeded() {
    if (dictionaries && Object.keys(dictionaries).length > 0) {
      return;
    }
    if (!resolvedFetch) return;

    const loaded = {};
    for (const code of ['en', 'fr']) {
      try {
        const res = await resolvedFetch(`${resolvedLocaleBase}${code}.json`);
        if (res && res.ok) {
          loaded[code] = await res.json();
        }
      } catch {
        // Ignore offline/fetch failure; fallback keys remain safe.
      }
    }
    if (Object.keys(loaded).length > 0) {
      i18n.registerDictionaries(loaded);
      i18n.setLocale(i18n.getLocale(), { persist: false });
    }
  }

  function pickCoachLine(poolKey, categoryKey) {
    const pick = i18n.pickReaction(poolKey, lastReactionIndex[categoryKey] ?? -1);
    lastReactionIndex[categoryKey] = pick.index;
    return pick.text;
  }

  /**
   * Build a custom session wrapper around a curated list of drills
   * (used for First Guided Drill, Train Hub tracks, and Revenge sessions).
   */
  function createCustomDrillSession(drillList, { isRevenge = false, isFirstGuided = false, dailyGoalId = 'casual' } = {}) {
    const items = drillList.map((drill, idx) => ({
      id: drill.id,
      stepIndex: idx,
      type: isRevenge ? 'revenge' : drill.type,
      drillType: drill.type,
      labelKey: isRevenge ? 'session.step_types.revenge' : `session.step_types.${drill.type}`,
      eloBand: drill.eloBand || profileStore.getState().eloEstimate,
      fromMistakeQueue: isRevenge,
      payload: { ...drill },
    }));

    let currentIndex = 0;
    let completedCount = 0;
    let passedCount = 0;
    let cleanCount = 0;
    let firstTryStreak = 0;
    let bestStreak = 0;
    let totalBlunders = 0;
    let totalXp = 0;
    let totalNuts = 0;
    let piecesSaved = 0;

    return {
      isRevenge,
      isFirstGuided,
      isDailyWorkout: false,
      getState() {
        const totalCount = items.length;
        const isComplete = completedCount >= totalCount;
        return {
          dailyGoalId,
          items,
          totalCount,
          currentIndex,
          currentStep: isComplete ? null : items[currentIndex],
          completedCount,
          passedCount,
          accuracy: completedCount === 0 ? 100 : Math.round((cleanCount / completedCount) * 100),
          firstTryStreak,
          bestStreak,
          totalBlunders,
          totalXp,
          totalNuts,
          piecesSaved,
          progressPercent: totalCount === 0 ? 100 : Math.round((completedCount / totalCount) * 100),
          needsQuitConfirm: completedCount > 0 && !isComplete,
          isComplete,
        };
      },
      recordStepResult({ passed = true, firstTry = true, blunders = 0, xp = 0, nuts = 0, piecesSaved: saved = 0 } = {}) {
        if (completedCount >= items.length) {
          return { state: this.getState(), summary: this.getSummary() };
        }
        completedCount += 1;
        if (passed) passedCount += 1;
        if (passed && firstTry && blunders === 0) cleanCount += 1;
        if (passed && firstTry) {
          firstTryStreak += 1;
          if (firstTryStreak > bestStreak) bestStreak = firstTryStreak;
        } else {
          firstTryStreak = 0;
        }
        totalBlunders += blunders;
        totalXp += xp;
        totalNuts += nuts;
        piecesSaved += saved;
        currentIndex += 1;
        const state = this.getState();
        return { state, summary: state.isComplete ? this.getSummary() : null };
      },
      getSummary() {
        const totalSteps = items.length;
        const flawless = completedCount >= totalSteps && totalBlunders === 0 && passedCount === totalSteps;
        return {
          dailyGoalId,
          totalSteps,
          completedCount,
          passedCount,
          accuracy: completedCount === 0 ? 100 : Math.round((cleanCount / completedCount) * 100),
          flawless,
          titleKey: flawless ? 'victory.title_flawless' : 'victory.title_great',
          firstTryStreak,
          bestStreak,
          totalBlunders,
          xpEarned: totalXp,
          nutsEarned: totalNuts,
          piecesSaved,
          isComplete: completedCount >= totalSteps,
        };
      },
    };
  }

  /**
   * Prepare active runtime context for the current step of `activeSession`.
   */
  function initStepRuntime() {
    clearTimers();
    if (!activeSession) return;
    const sessionState = activeSession.runner.getState();
    const step = sessionState.currentStep;
    if (!step) return;

    const rawDrill = step.payload || getDrillsByType(step.type === 'revenge' ? 'cct' : step.type)[0] || MVP_DRILLS[0];
    const drillType = rawDrill.type || (step.type === 'reflex' ? 'reflex' : 'cct');
    const isReflex = drillType === 'reflex' && Boolean(rawDrill.preFen && rawDrill.opponentMove);

    if (isReflex) {
      const reflexSession = createBlunderReflexSession({
        rounds: [
          {
            id: rawDrill.id,
            fenBefore: rawDrill.preFen,
            fenAfter: rawDrill.fen,
            opponentMove: rawDrill.opponentMove,
            targetSquare: rawDrill.targetSquare,
          },
        ],
        timerMs: 5000,
        now,
      });

      activeSession.stepRuntime = {
        mode: 'reflex',
        drill: rawDrill,
        step,
        reflexSession,
        fen: rawDrill.preFen,
        lastMove: null,
        selectedSquare: null,
        arrows: [],
        highlights: [],
        cctBadges: [],
        coachState: 'idle',
        coachMessage: i18n.t(rawDrill.promptKey || 'reflex.ready_prompt'),
        stepDone: false,
        stepResult: null,
      };
      return;
    }

    const boardController = createBoardController({ fen: rawDrill.fen });
    const cctDrill = createCctDrill({
      fen: rawDrill.fen,
      bestMoves: rawDrill.bestMoves || [],
      safeAlts: rawDrill.safeAlts || [],
      eloBand: profileStore.getState().eloEstimate,
      onMistake: (mistake) => {
        mistakeQueue.recordMistake({
          id: rawDrill.id,
          drillId: rawDrill.id,
          type: drillType,
          tier: rawDrill.tier || null,
          fen: rawDrill.fen,
          preFen: rawDrill.preFen || null,
          opponentMove: rawDrill.opponentMove || null,
          orientation: rawDrill.orientation || 'white',
          bestMoves: rawDrill.bestMoves || [],
          safeAlts: rawDrill.safeAlts || [],
          titleKey: rawDrill.titleKey || '',
          promptKey: rawDrill.promptKey || '',
          hintKey: rawDrill.hintKey || '',
          explainBestKey: rawDrill.explainBestKey || '',
          explainBlunderKey: rawDrill.explainBlunderKey || '',
          wrongMove: mistake.playedMove,
        });
      },
    });

    const initialCoachMessage = activeSession.runner.isFirstGuided
      ? i18n.t('onboarding.first_move_tip.coach_prompt')
      : i18n.t(rawDrill.promptKey || 'cct.prompt');

    const hasOpeningPreAnim =
      drillType === 'opening' &&
      Boolean(rawDrill.preFen && rawDrill.opponentMove) &&
      Boolean(win && typeof win.setTimeout === 'function');

    const stepRt = {
      mode: 'move',
      drill: rawDrill,
      drillType,
      step,
      boardController,
      cctDrill,
      selectedSquare: null,
      legalTargets: [],
      arrows: [],
      highlights: [],
      cctBadges: [],
      activeCctCategory: null,
      coachState: 'idle',
      coachMessage: initialCoachMessage,
      stepDone: false,
      stepResult: null,
      openingPlayed: drillType === 'opening',
      openingPreAnimating: hasOpeningPreAnim,
      animateLastMove: false,
    };
    activeSession.stepRuntime = stepRt;

    if (hasOpeningPreAnim) {
      scheduleAnim(() => {
        if (!activeSession || activeSession.stepRuntime !== stepRt) return;
        stepRt.openingPreAnimating = false;
        stepRt.animateLastMove = true;
        sfxEngine.playMove();
        render();
        stepRt.animateLastMove = false;
      }, 260);
    }
  }

  function startSessionWithRunner(runner, { isDailyWorkout = false } = {}) {
    clearTimers();
    const progBefore = progressionEngine.getState();
    activeSession = {
      runner,
      isDailyWorkout,
      xpBefore: progBefore.xp,
      stageBefore: progBefore.stage.id,
      sessionNutsEarned: 0,
      openingCompletedInSession: false,
      stepRuntime: null,
    };
    initStepRuntime();
    render();
  }

  function startDailyWorkout() {
    const profile = profileStore.getState();
    const dueMistakes = mistakeQueue.getDueItems();
    const pools = getStarterDrillPools({ openingTier: profile.openingTier });
    const runner = createDailySession({
      dailyGoalId: profile.dailyGoalId,
      eloBand: profile.eloEstimate,
      mistakeQueue: dueMistakes,
      openingPool: pools.opening,
      drillPools: pools,
      now,
      random: Math.random,
      recentDrillIds,
    });
    const pickedIds = runner
      .getState()
      .items.filter((item) => !item.fromMistakeQueue && item.id)
      .map((item) => item.id);
    if (pickedIds.length > 0) {
      recentDrillIds = [...recentDrillIds, ...pickedIds].slice(-18);
    }
    startSessionWithRunner(runner, { isDailyWorkout: true });
  }

  function startTrackSession(trackId) {
    const profile = profileStore.getState();
    const drills = getDrillsByTrack(trackId, { openingTier: profile.openingTier });
    const list = drills.length > 0 ? drills : [MVP_DRILLS[0]];
    const runner = createCustomDrillSession(list, {
      dailyGoalId: profile.dailyGoalId,
    });
    startSessionWithRunner(runner, { isDailyWorkout: false });
  }

  function startRevengeSession(singleItemOrId = null) {
    const singleItemId =
      typeof singleItemOrId === 'string'
        ? singleItemOrId
        : singleItemOrId && typeof singleItemOrId === 'object'
          ? singleItemOrId.id
          : null;
    const items = mistakeQueue.getUnmasteredItems();
    const selected = singleItemId
      ? items.filter((item) => item.id === singleItemId)
      : items.slice(0, 5);
    if (selected.length === 0) {
      profileStore.setActiveTab('train');
      render();
      return;
    }
    const hydratedDrills = selected.map((entry) => {
      const starter = getDrillById(entry.drillId);
      return starter ? { ...starter, ...entry } : entry;
    });
    const runner = createCustomDrillSession(hydratedDrills, { isRevenge: true });
    startSessionWithRunner(runner, { isDailyWorkout: false });
  }

  function startFirstGuidedDrill() {
    const firstDrill = getDrillById('cct_back_rank_mate') || MVP_DRILLS[0];
    const runner = createCustomDrillSession([firstDrill], { isFirstGuided: true });
    startSessionWithRunner(runner, { isFirstGuided: true, isDailyWorkout: false });
  }

  function formatOpeningPrompt(mode, promptKey) {
    const prompt = promptKey ? i18n.t(promptKey) : '';
    if (mode === 'learn') {
      const banner = i18n.t('openings.course.mode_learn_banner');
      return banner && prompt ? `${banner} ${prompt}` : banner || prompt;
    }
    return prompt;
  }

  function startOpeningLine(
    openingId,
    lineId = null,
    { mode = 'drill', nodeId = null, hasChest = false } = {}
  ) {
    const opening = getOpeningById(openingId);
    if (!opening || !Array.isArray(opening.lines) || opening.lines.length === 0) {
      return null;
    }
    let line = null;
    if (lineId) {
      line = getLineById(openingId, lineId)?.line || null;
    }
    if (!line) {
      line =
        opening.lines.find((item) => !openingProgressStore.isLineMastered(opening.id, item.id)) ||
        opening.lines[0];
    }

    clearTimers();
    activeSession = null;
    const runner = createOpeningLineRunner({ opening, line, mode });
    const progBefore = progressionEngine.getState();
    const initialState = runner.getState();
    const resolvedMode = initialState.mode;
    const leadingSteps = initialState.leadingOpponentSteps || [];
    const shouldAnimateLeading =
      leadingSteps.length > 0 && Boolean(win && typeof win.setTimeout === 'function');

    const session = {
      opening,
      line,
      mode: resolvedMode,
      nodeId,
      hasChest: Boolean(hasChest),
      runner,
      xpBefore: progBefore.xp,
      stageBefore: progBefore.stage.id,
      sessionNutsEarned: 0,
      selectedSquare: null,
      legalTargets: [],
      arrows: [],
      highlights: [],
      coachState: 'idle',
      coachMessage: initialState.currentStep
        ? formatOpeningPrompt(resolvedMode, initialState.currentStep.promptKey)
        : '',
      stepHadBlunder: false,
      blunderCount: 0,
      lineDone: initialState.completed,
      animating: shouldAnimateLeading,
      displayFen: shouldAnimateLeading ? initialState.initialPreFen : initialState.fen,
      displayLastMove: shouldAnimateLeading ? null : initialState.lastMove,
      animateLastMove: false,
      boardComponent: null,
    };
    activeOpeningSession = session;

    render();

    if (shouldAnimateLeading) {
      leadingSteps.forEach((step, idx) => {
        const delay = 260 + idx * 360;
        const isLast = idx === leadingSteps.length - 1;
        scheduleAnim(() => {
          if (activeOpeningSession !== session) return;
          session.displayFen = step.fenAfter;
          session.displayLastMove = { from: step.from, to: step.to };
          session.animateLastMove = true;
          if (isLast) {
            session.animating = false;
          }
          if (step.isCapture) {
            sfxEngine.playCapture();
          } else {
            sfxEngine.playMove();
          }
          render();
          session.animateLastMove = false;
        }, delay);
      });
    }

    return activeOpeningSession;
  }

  function finishOpeningLineSession() {
    if (!activeOpeningSession) return;
    clearPendingAnimations();
    const completed = activeOpeningSession;
    activeOpeningSession = null;

    if (completed.nodeId) {
      openingProgressStore.markNodeCompleted(completed.opening.id, completed.nodeId, {
        lineId: completed.line.id,
        nodeType: completed.mode,
      });
    }
    if (completed.mode !== 'learn') {
      openingProgressStore.markLineMastered(completed.opening.id, completed.line.id);
    }

    const flawless = completed.blunderCount === 0;
    const totalSteps = Math.max(1, completed.runner.getState().totalPlayerSteps);
    const accuracyPct = Math.max(
      0,
      Math.round(((totalSteps - Math.min(totalSteps, completed.blunderCount)) / totalSteps) * 100)
    );

    const chestBonusNuts = completed.hasChest ? 40 : 0;
    const sessionReward = progressionEngine.recordSessionComplete({
      flawless,
      openingChapterCompleted: true,
      piecesSaved: 0,
      bonusNuts: chestBonusNuts,
    });

    const totalNutsShown = completed.sessionNutsEarned + sessionReward.nutsDelta;
    const progAfter = sessionReward.state;
    const stageBeforeObj = getStageForXp(completed.xpBefore);
    const stageAfterObj = progAfter.stage;
    const leveledUp = stageAfterObj.order > stageBeforeObj.order;

    if (leveledUp) {
      sfxEngine.playLevelUp();
    } else {
      sfxEngine.playSessionComplete();
    }

    const firstClaimable = progAfter.quests.find((q) => q.claimable) || null;
    const openingIdForBonus = completed.opening.id;

    // Resolve the immediate next course node (learn -> drill -> quiz -> next study)
    const course = getOpeningCourse(completed.opening);
    const completedNodesSet = new Set(openingProgressStore.getCompletedNodes(completed.opening.id));
    const orderedNodes = [];
    for (const ch of course?.chapters || []) {
      for (const st of ch?.studies || []) {
        for (const n of st?.nodes || []) {
          if (n && n.id) orderedNodes.push(n);
        }
      }
    }
    let nextCourseNode = null;
    if (completed.nodeId) {
      const idx = orderedNodes.findIndex((n) => n.id === completed.nodeId);
      if (idx >= 0 && idx + 1 < orderedNodes.length) {
        nextCourseNode = orderedNodes[idx + 1];
      }
    }
    if (!nextCourseNode) {
      nextCourseNode = orderedNodes.find((n) => !completedNodesSet.has(n.id)) || null;
    }

    activeVictoryModal = {
      open: true,
      isFlawless: flawless,
      accuracyPct,
      nutsEarned: totalNutsShown,
      streak: progAfter.streakCurrent,
      xpBefore: completed.xpBefore,
      xpAfter: progAfter.xp,
      xpStageMin: stageAfterObj.minXp,
      xpNextStage: stageAfterObj.nextXp || Math.max(stageAfterObj.minXp + 1, progAfter.xp),
      stageBefore: completed.stageBefore,
      stageAfter: stageAfterObj.id,
      openingIdForBonus,
      nextCourseNode,
      returnToOpeningCourseId: completed.opening.id,
      claimableQuest: firstClaimable
        ? {
            id: firstClaimable.id,
            titleKey: firstClaimable.titleKey,
            reward: firstClaimable.rewardNuts,
            claimed: firstClaimable.claimed,
          }
        : null,
    };

    render();
  }

  function finishActiveSession(summary) {
    clearTimers();
    const completedSession = activeSession;
    activeSession = null;

    if (completedSession && completedSession.isDailyWorkout) {
      dailyCompletedToday = true;
    }

    const sessionReward = progressionEngine.recordSessionComplete({
      flawless: Boolean(summary && summary.flawless),
      openingChapterCompleted: Boolean(completedSession && completedSession.openingCompletedInSession),
      piecesSaved: 0, // Individual steps already credited piecesSaved into Blunder Jar
    });

    const totalNutsShown = (completedSession ? completedSession.sessionNutsEarned : 0) + sessionReward.nutsDelta;
    const progAfter = sessionReward.state;
    const xpBefore = completedSession ? completedSession.xpBefore : sessionReward.xpBefore;
    const stageBeforeId = completedSession ? completedSession.stageBefore : sessionReward.stageBefore.id;
    const stageBeforeObj = getStageForXp(xpBefore);
    const stageAfterObj = progAfter.stage;
    const leveledUp = stageAfterObj.order > stageBeforeObj.order;

    if (leveledUp) {
      sfxEngine.playLevelUp();
    } else {
      sfxEngine.playSessionComplete();
    }

    const firstClaimable = progAfter.quests.find((q) => q.claimable) || null;

    activeVictoryModal = {
      open: true,
      isFlawless: Boolean(summary && summary.flawless),
      accuracyPct: summary ? summary.accuracy : 100,
      nutsEarned: totalNutsShown,
      streak: progAfter.streakCurrent,
      xpBefore,
      xpAfter: progAfter.xp,
      xpStageMin: stageAfterObj.minXp,
      xpNextStage: stageAfterObj.nextXp || Math.max(stageAfterObj.minXp + 1, progAfter.xp),
      stageBefore: stageBeforeId,
      stageAfter: stageAfterObj.id,
      claimableQuest: firstClaimable
        ? {
            id: firstClaimable.id,
            titleKey: firstClaimable.titleKey,
            reward: firstClaimable.rewardNuts,
            claimed: firstClaimable.claimed,
          }
        : null,
    };

    render();
  }

  function advanceActiveStep() {
    if (!activeSession || !activeSession.stepRuntime || !activeSession.stepRuntime.stepResult) {
      return;
    }
    const { summary } = activeSession.runner.recordStepResult(activeSession.stepRuntime.stepResult);
    if (summary) {
      finishActiveSession(summary);
      return;
    }
    initStepRuntime();
    render();
  }

  function renderSettingsDrawer() {
    if (!drawerLayerEl || !Components.createSettingsDrawer) return;
    const profile = profileStore.getState();
    const prog = progressionEngine.getState();
    const unlockedBoards = getUnlockedBoardThemes(prog.ownedItems, unlockAll);

    const drawerProps = {
      t: i18n.t,
      open: settingsOpen,
      locale: i18n.getLocale(),
      colorMode: profile.settings.themeMode,
      boardTheme: profile.settings.boardTheme,
      unlockedBoards,
      openingTier: profile.openingTier,
      sfxEnabled: profile.settings.sfxEnabled,
      voiceEnabled: profile.settings.voiceEnabled,
      unlockAll,
      onClose: () => {
        settingsOpen = false;
        renderSettingsDrawer();
      },
      onLocaleChange: (nextLocale) => {
        i18n.setLocale(nextLocale);
      },
      onOpeningTierChange: (tier) => {
        profileStore.setOpeningTier(tier);
        render();
      },
      onColorModeChange: (mode) => {
        profileStore.setThemeMode(mode);
        syncTheme();
        render();
      },
      onBoardThemeChange: (boardTheme) => {
        profileStore.setBoardTheme(boardTheme);
        syncTheme();
        render();
      },
      onSfxToggle: (enabled) => {
        profileStore.setSfxEnabled(enabled);
        sfxEngine.setEnabled(enabled);
        if (enabled) sfxEngine.playMove();
        renderSettingsDrawer();
      },
      onVoiceToggle: (enabled) => {
        profileStore.setVoiceEnabled(enabled);
        renderSettingsDrawer();
      },
      onUnlockAllToggle: (enabled) => {
        unlockAll = Boolean(enabled);
        renderSettingsDrawer();
      },
    };

    if (!settingsDrawerComponent) {
      settingsDrawerComponent = Components.createSettingsDrawer({
        container: drawerLayerEl,
        ...drawerProps,
      });
    } else {
      settingsDrawerComponent.update(drawerProps);
    }
  }

  function renderVictoryModal() {
    if (!modalLayerEl || !Components.createSessionCompleteModal) return;

    if (!activeVictoryModal || !activeVictoryModal.open) {
      if (victoryModalComponent) {
        victoryModalComponent.destroy();
        victoryModalComponent = null;
      }
      modalLayerEl.replaceChildren();
      return;
    }

    const modalProps = {
      t: i18n.t,
      ...activeVictoryModal,
      assetBasePath: resolvedAssetBase,
      onClaimQuest: (questId) => {
        const res = progressionEngine.claimQuest(questId);
        if (res.ok) {
          sfxEngine.playBrilliant();
          if (activeVictoryModal && activeVictoryModal.claimableQuest?.id === questId) {
            activeVictoryModal.claimableQuest.claimed = true;
            activeVictoryModal.nutsEarned += res.rewardNuts;
          }
          render();
        }
      },
      onHome: () => {
        const courseId = activeVictoryModal && activeVictoryModal.returnToOpeningCourseId;
        activeVictoryModal = null;
        if (courseId) {
          activeCourseOpeningId = courseId;
          profileStore.setActiveTab('openings');
        } else {
          profileStore.setActiveTab('today');
        }
        render();
      },
      onBonus: () => {
        const openingIdForBonus = activeVictoryModal && activeVictoryModal.openingIdForBonus;
        const nextNode = activeVictoryModal && activeVictoryModal.nextCourseNode;
        activeVictoryModal = null;
        if (openingIdForBonus && nextNode) {
          activeCourseOpeningId = openingIdForBonus;
          startOpeningLine(openingIdForBonus, nextNode.lineId, {
            mode: nextNode.type,
            nodeId: nextNode.id,
            hasChest: Boolean(nextNode.hasChest),
          });
        } else if (openingIdForBonus) {
          activeCourseOpeningId = openingIdForBonus;
          startOpeningLine(openingIdForBonus);
        } else {
          startDailyWorkout();
        }
      },
      onClose: () => {
        const courseId = activeVictoryModal && activeVictoryModal.returnToOpeningCourseId;
        activeVictoryModal = null;
        if (courseId) {
          activeCourseOpeningId = courseId;
          profileStore.setActiveTab('openings');
        }
        render();
      },
    };

    if (!victoryModalComponent) {
      victoryModalComponent = Components.createSessionCompleteModal({
        container: modalLayerEl,
        ...modalProps,
      });
    } else {
      victoryModalComponent.update(modalProps);
    }
  }

  function renderBottomNav(visible) {
    if (!bottomNavEl || !Components.createBottomTabBar) return;
    bottomNavEl.hidden = !visible;
    if (!visible) return;

    const props = {
      t: i18n.t,
      activeTab: profileStore.getState().activeTab,
      reviewCount: mistakeQueue.getUnmasteredCount(),
      onTabChange: (tabId) => {
        clearPendingAnimations();
        if (tabId !== 'openings') {
          activeCourseOpeningId = null;
        }
        profileStore.setActiveTab(tabId);
        render();
      },
    };

    if (!bottomTabComponent) {
      bottomTabComponent = Components.createBottomTabBar({
        container: bottomNavEl,
        ...props,
      });
    } else {
      bottomTabComponent.update(props);
    }
  }

  function renderOnboardingView() {
    renderBottomNav(false);
    const profile = profileStore.getState();
    const onboarding = Components.createOnboardingFlow({
      container: mainViewEl,
      t: i18n.t,
      locale: i18n.getLocale(),
      initialDailyGoalId: profile.dailyGoalId,
      assetBasePath: resolvedAssetBase,
      onLocaleChange: (nextLocale) => {
        i18n.setLocale(nextLocale);
      },
      onSkip: () => {
        profileStore.skipOnboarding();
        profileStore.setActiveTab('today');
        render();
      },
      onComplete: ({ skillBand, dailyGoalId }) => {
        profileStore.completeOnboarding({ skillBand, dailyGoalId });
        startFirstGuidedDrill();
      },
    });
    currentMainComponents.push(onboarding);
  }

  function renderTodayView() {
    renderBottomNav(true);
    const profile = profileStore.getState();
    const prog = progressionEngine.getState();

    // Acorn Shield Streak Saved Banner
    if (prog.shieldSavedBanner && doc) {
      const banner = doc.createElement('div');
      banner.className = 'cn-shield-banner';
      banner.setAttribute('role', 'status');

      const text = doc.createElement('span');
      text.className = 'cn-shield-banner__text';
      text.textContent = i18n.t(prog.shieldSavedBanner.messageKey, {
        count: prog.shieldSavedBanner.streakCount,
      });

      const dismissBtn = doc.createElement('button');
      dismissBtn.type = 'button';
      dismissBtn.className = 'cn-shield-banner__dismiss';
      dismissBtn.textContent = '×';
      dismissBtn.setAttribute('aria-label', i18n.t('board.continue'));
      dismissBtn.addEventListener('click', () => {
        progressionEngine.dismissShieldBanner();
        render();
      });

      banner.appendChild(text);
      banner.appendChild(dismissBtn);
      mainViewEl.appendChild(banner);
    }

    const hero = Components.createHomeHeroCard({
      container: mainViewEl,
      t: i18n.t,
      tArray: i18n.tArray,
      stageId: prog.stage.id,
      eloRange: i18n.t(prog.stage.eloRangeKey),
      xp: prog.xp,
      xpStageMin: prog.stage.minXp,
      xpNextStage: prog.stage.nextXp || Math.max(prog.stage.minXp + 1, prog.xp),
      streak: prog.streakCurrent,
      nutsBalance: prog.nutsBalance,
      equippedFrame: prog.equippedFrame,
      dailyTargetMinutes: profile.dailyTargetMinutes,
      dailyCompleted: dailyCompletedToday,
      quests: mapQuestsForHome(prog.quests),
      assetBasePath: resolvedAssetBase,
      onOpenSettings: () => {
        settingsOpen = true;
        renderSettingsDrawer();
      },
      onStartSession: () => {
        sfxEngine.unlock();
        startDailyWorkout();
      },
      onClaimQuest: (questId) => {
        const res = progressionEngine.claimQuest(questId);
        if (res.ok) {
          sfxEngine.playBrilliant();
          render();
        }
      },
      onQuickLaunch: (modeId) => {
        sfxEngine.unlock();
        if (modeId === 'opening') {
          startTrackSession('opening_survival');
        } else {
          startTrackSession('blunder_radar');
        }
      },
    });
    currentMainComponents.push(hero);
  }

  function renderTrainView() {
    renderBottomNav(true);
    if (typeof Components.createTrainHub === 'function') {
      const profile = profileStore.getState();
      const hub = Components.createTrainHub({
        container: mainViewEl,
        t: i18n.t,
        openingTier: profile.openingTier,
        counts: {
          blunder_radar: getDrillsByTrack('blunder_radar').length,
          opening_survival: getDrillsByTrack('opening_survival', {
            openingTier: profile.openingTier,
          }).length,
          skills_lab: getDrillsByTrack('skills_lab').length,
        },
        onOpeningTierChange: (tier) => {
          profileStore.setOpeningTier(tier);
          render();
        },
        onSelectTrack: (trackId) => {
          sfxEngine.unlock();
          startTrackSession(trackId);
        },
      });
      currentMainComponents.push(hub);
    }
  }

  function renderOpeningsView() {
    renderBottomNav(true);
    const profile = profileStore.getState();

    if (activeCourseOpeningId && typeof Components.createOpeningCourseView === 'function') {
      const opening = getOpeningById(activeCourseOpeningId);
      if (opening) {
        const course = getOpeningCourse(opening);
        const completedNodeIds = openingProgressStore.getCompletedNodes(opening.id);
        const courseView = Components.createOpeningCourseView({
          container: mainViewEl,
          t: i18n.t,
          opening,
          course,
          completedNodeIds,
          unlockAll: Boolean(unlockAll || profile.settings.unlockAll),
          onBack: () => {
            activeCourseOpeningId = null;
            render();
          },
          onSelectNode: ({ openingId, lineId, mode, nodeId, hasChest }) => {
            sfxEngine.unlock();
            startOpeningLine(openingId || opening.id, lineId, { mode, nodeId, hasChest });
          },
        });
        currentMainComponents.push(courseView);
        return;
      }
      activeCourseOpeningId = null;
    }

    if (typeof Components.createOpeningsLibraryView === 'function') {
      const openings = getOpenings({
        openingTier: profile.openingTier,
        side: openingSideFilter,
      });
      const masteryMap = openingProgressStore.getMasteryMap(OPENING_LIBRARY);
      const view = Components.createOpeningsLibraryView({
        container: mainViewEl,
        t: i18n.t,
        openingTier: profile.openingTier,
        sideFilter: openingSideFilter,
        openings,
        masteryMap,
        onTierChange: (tier) => {
          profileStore.setOpeningTier(tier);
          render();
        },
        onSideFilterChange: (side) => {
          openingSideFilter = side || 'all';
          render();
        },
        onPracticeOpening: (openingId) => {
          sfxEngine.unlock();
          activeCourseOpeningId = openingId;
          render();
        },
        onPracticeLine: (openingId, lineId) => {
          sfxEngine.unlock();
          activeCourseOpeningId = openingId;
          startOpeningLine(openingId, lineId, { mode: 'drill' });
        },
      });
      currentMainComponents.push(view);
    }
  }

  function handleOpeningMoveAttempt({ from, to, promotion }, boardComponent) {
    if (!activeOpeningSession || activeOpeningSession.lineDone || activeOpeningSession.animating) {
      return;
    }
    const session = activeOpeningSession;
    const stateBefore = session.runner.getState();
    const stepBefore = stateBefore.currentStep;
    const res = session.runner.submitPlayerMove({ from, to, promotion });

    if (!res.ok) {
      session.selectedSquare = null;
      session.legalTargets = [];
      render();
      return;
    }

    if (res.outcome === 'best') {
      if (res.playerMove && res.playerMove.isCapture) {
        sfxEngine.playCapture();
      } else if (res.isCheck) {
        sfxEngine.playCheck();
      } else {
        sfxEngine.playMove();
      }
      sfxEngine.playBrilliant();

      const firstTry = !session.stepHadBlunder;
      const drillReward = progressionEngine.recordDrillReward({
        firstTry,
        mode: 'opening',
        piecesSaved: firstTry ? 1 : 0,
      });
      session.sessionNutsEarned += drillReward.nutsDelta;
      session.stepHadBlunder = false;
      session.selectedSquare = null;
      session.legalTargets = [];
      session.arrows = [];
      session.highlights = [{ square: to, type: 'brilliant' }];
      session.coachState = 'happy';
      session.coachMessage = res.explainKey ? i18n.t(res.explainKey) : '';

      const replies = Array.isArray(res.opponentReplies) ? res.opponentReplies : [];
      const canAnimate = Boolean(win && typeof win.setTimeout === 'function');

      if (!canAnimate) {
        session.displayFen = res.state.fen;
        session.displayLastMove = res.state.lastMove;
        session.animating = false;
        if (res.completed) {
          session.lineDone = true;
          finishOpeningLineSession();
          return;
        }
        const bestText = res.explainKey ? i18n.t(res.explainKey) : '';
        const nextPrompt =
          res.nextStep && res.nextStep.promptKey ? i18n.t(res.nextStep.promptKey) : '';
        session.coachMessage =
          bestText && nextPrompt ? `${bestText} ${nextPrompt}` : bestText || nextPrompt;
        render();
        return;
      }

      // Immediately render player's move and temporarily lock input during reply/completion beat
      session.displayFen = res.playerMove ? res.playerMove.fenAfter : res.state.fen;
      session.displayLastMove = res.playerMove
        ? { from: res.playerMove.from, to: res.playerMove.to }
        : { from, to };
      session.animateLastMove = true;
      session.animating = replies.length > 0 || res.completed;
      if (res.completed) {
        session.lineDone = true;
      }

      render();
      session.animateLastMove = false;
      if (session.boardComponent) {
        session.boardComponent.triggerBrilliantFeedback(to, drillReward.nutsDelta);
      } else if (boardComponent) {
        boardComponent.triggerBrilliantFeedback(to, drillReward.nutsDelta);
      }

      if (replies.length > 0) {
        replies.forEach((reply, idx) => {
          const delay = 420 + idx * 380;
          const isLastReply = idx === replies.length - 1;
          scheduleAnim(() => {
            if (activeOpeningSession !== session) return;
            session.displayFen = reply.fenAfter;
            session.displayLastMove = { from: reply.from, to: reply.to };
            session.animateLastMove = true;
            session.highlights = [];
            if (reply.isCapture) {
              sfxEngine.playCapture();
            } else {
              sfxEngine.playMove();
            }
            if (isLastReply && !res.completed) {
              session.animating = false;
              session.coachState = 'idle';
              if (res.nextStep && res.nextStep.promptKey) {
                session.coachMessage = formatOpeningPrompt(session.mode, res.nextStep.promptKey);
              }
            }
            render();
            session.animateLastMove = false;
          }, delay);
        });

        if (res.completed) {
          const finishDelay = 420 + (replies.length - 1) * 380 + 450;
          scheduleAnim(() => {
            if (activeOpeningSession !== session) return;
            finishOpeningLineSession();
          }, finishDelay);
        }
        return;
      }

      if (res.completed) {
        scheduleAnim(() => {
          if (activeOpeningSession !== session) return;
          finishOpeningLineSession();
        }, 450);
      }
      return;
    }

    if (res.outcome === 'good_alt') {
      sfxEngine.playMove();
      session.coachState = 'thinking';
      session.coachMessage = res.explainKey
        ? i18n.t(res.explainKey)
        : pickCoachLine('mascot.reactions.thinking', 'thinking');
      session.selectedSquare = null;
      session.legalTargets = [];
      render();
      return;
    }

    // Blunder -> instant retry + green hint arrow + log to mistakeQueue
    sfxEngine.playBlunder();
    session.blunderCount += 1;
    session.stepHadBlunder = true;

    if (stepBefore) {
      mistakeQueue.recordMistake({
        id: `${session.line.id}_step_${stateBefore.currentPlayerStepIndex + 1}`,
        drillId: `${session.line.id}_step_${stateBefore.currentPlayerStepIndex + 1}`,
        type: 'opening',
        tier: session.opening.tier,
        fen: stateBefore.fen,
        orientation: stateBefore.orientation,
        bestMoves: stepBefore.bestMoves || [],
        safeAlts: stepBefore.safeAlts || [],
        titleKey: session.line.nameKey,
        promptKey: stepBefore.promptKey || '',
        hintKey: stepBefore.hintKey || '',
        explainBestKey: stepBefore.explainBestKey || '',
        explainBlunderKey: stepBefore.explainBlunderKey || '',
        wrongMove: res.playedMove || `${from}${to}`,
      });
    }

    const roast = pickCoachLine('mascot.reactions.blunder', 'blunder');
    const explain = res.explainKey ? i18n.t(res.explainKey) : '';
    session.coachState = 'shocked';
    session.coachMessage = explain ? `${roast} ${explain}` : roast;
    session.arrows = res.hintArrow ? [{ ...res.hintArrow, type: 'best' }] : [];
    session.highlights = [{ square: to, type: 'blunder' }];
    session.selectedSquare = null;
    session.legalTargets = [];
    render();
    const targetBoard = session.boardComponent || boardComponent;
    if (targetBoard) {
      if (typeof targetBoard.animateBlunderMove === 'function') {
        targetBoard.animateBlunderMove(from, to, { holdMs: 650 });
      } else if (typeof targetBoard.triggerBlunderFeedback === 'function') {
        targetBoard.triggerBlunderFeedback(to);
      }
    }
  }

  function renderActiveOpeningLineView() {
    renderBottomNav(false);
    if (!activeOpeningSession || !doc) return;

    const session = activeOpeningSession;
    const state = session.runner.getState();
    const profile = profileStore.getState();

    const shell = doc.createElement('section');
    shell.className = 'cn-drill-view cn-opening-line-view';
    mainViewEl.appendChild(shell);

    const hudSlot = doc.createElement('div');
    const metaSlot = doc.createElement('div');
    metaSlot.className = 'cn-opening-line-meta';
    const coachSlot = doc.createElement('div');
    const boardSlot = doc.createElement('div');
    const controlsSlot = doc.createElement('div');
    controlsSlot.className = 'cn-drill-controls';

    shell.appendChild(hudSlot);
    shell.appendChild(metaSlot);
    shell.appendChild(coachSlot);
    shell.appendChild(boardSlot);
    shell.appendChild(controlsSlot);

    const progressPct =
      state.totalPlayerSteps === 0
        ? 100
        : Math.round((state.currentPlayerStepIndex / state.totalPlayerSteps) * 100);
    const displayMoveNum = Math.min(state.currentPlayerStepIndex + 1, state.totalPlayerSteps);

    const hud = Components.createSessionProgressBar({
      container: hudSlot,
      t: i18n.t,
      currentStep: state.currentPlayerStepIndex,
      totalSteps: state.totalPlayerSteps,
      progressPct,
      stepType: 'opening',
      combo: session.blunderCount === 0 ? state.currentPlayerStepIndex : 0,
      needsQuitConfirm: state.currentPlayerStepIndex > 0 && !state.completed,
      onQuit: () => {
        clearPendingAnimations();
        activeOpeningSession = null;
        render();
      },
    });
    currentMainComponents.push(hud);

    const lineTitle = doc.createElement('span');
    lineTitle.className = 'cn-opening-line-meta__title';
    lineTitle.textContent = i18n.t(session.line.nameKey);
    const stepBadge = doc.createElement('span');
    stepBadge.className = 'cn-opening-line-meta__step';
    stepBadge.textContent = i18n.t('openings.step_counter', {
      current: displayMoveNum,
      total: state.totalPlayerSteps,
    });
    metaSlot.appendChild(lineTitle);
    metaSlot.appendChild(stepBadge);

    const coachBar = Components.createMascotCoachBar({
      container: coachSlot,
      t: i18n.t,
      state: session.coachState,
      message: session.coachMessage,
      ttsEnabled: profile.settings.voiceEnabled,
      assetBasePath: resolvedAssetBase,
    });
    currentMainComponents.push(coachBar);

    const boardArrows =
      session.arrows.length > 0
        ? session.arrows
        : session.mode === 'learn' && state.guidedArrow && !session.animating && !session.lineDone
          ? [state.guidedArrow]
          : [];

    const board = Components.createChessBoard({
      container: boardSlot,
      t: i18n.t,
      fen: session.displayFen || state.fen,
      orientation: state.orientation,
      boardTheme: profile.settings.boardTheme,
      selectedSquare: session.selectedSquare,
      lastMove: session.displayLastMove !== undefined ? session.displayLastMove : state.lastMove,
      animateLastMove: Boolean(session.animateLastMove),
      legalTargets: session.legalTargets,
      arrows: mapArrowsForBoard(boardArrows),
      cctBadges: [],
      highlights: session.highlights,
      disabled: session.lineDone || session.animating,
      allowFreeMove: false,
      assetBasePath: resolvedAssetBase,
      onSquareSelect: (square) => {
        if (session.lineDone || session.animating) return;
        session.selectedSquare = square;
        if (square) {
          const moves = session.runner.getLegalMoves(square);
          session.legalTargets = moves.map((m) => ({
            square: m.to,
            isCapture: m.isCapture,
            isPromotion: m.isPromotion,
          }));
        } else {
          session.legalTargets = [];
        }
        board.update({
          selectedSquare: session.selectedSquare,
          legalTargets: session.legalTargets,
        });
      },
      onMove: ({ from, to, promotion }) => {
        if (session.lineDone || session.animating) return;
        handleOpeningMoveAttempt({ from, to, promotion }, board);
      },
    });
    session.boardComponent = board;
    currentMainComponents.push(board);

    if (!session.lineDone && session.mode !== 'quiz') {
      const hintBtn = doc.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'cn-btn cn-btn--secondary cn-drill-btn';
      hintBtn.textContent = i18n.t('board.hint');
      hintBtn.addEventListener('click', () => {
        const hintArrow = session.runner.getHintArrow();
        session.arrows = hintArrow ? [{ ...hintArrow, type: 'best' }] : [];
        session.coachState = 'thinking';
        session.coachMessage = state.currentStep?.hintKey
          ? i18n.t(state.currentStep.hintKey)
          : pickCoachLine('mascot.reactions.thinking', 'thinking');
        render();
      });
      controlsSlot.appendChild(hintBtn);
    }
  }

  function renderOakView() {
    renderBottomNav(true);
    if (typeof Components.createOakProfileView === 'function') {
      const prog = progressionEngine.getState();
      const oakView = Components.createOakProfileView({
        container: mainViewEl,
        t: i18n.t,
        state: prog,
        shopItems: SHOP_ITEMS,
        achievements: prog.achievements,
        assetBasePath: resolvedAssetBase,
        onBuyItem: (itemId) => {
          const res = progressionEngine.buyItem(itemId);
          if (res.ok) {
            sfxEngine.playBrilliant();
          } else {
            sfxEngine.playBlunder();
          }
          render();
        },
        onEquipItem: (itemId) => {
          const res = progressionEngine.equipItem(itemId);
          if (res.ok) {
            if (res.item && res.item.category === 'board_theme' && res.equippedBoardTheme) {
              profileStore.setBoardTheme(res.equippedBoardTheme);
              syncTheme();
            }
            sfxEngine.playMove();
            render();
          }
        },
      });
      currentMainComponents.push(oakView);
    }
  }

  function renderReviewView() {
    renderBottomNav(true);
    if (typeof Components.createReviewQueueView === 'function') {
      const todayKey = toLocalDateKey(now());
      const items = mistakeQueue.getUnmasteredItems().map((item) => ({
        ...item,
        isDue: !item.dueDate || item.dueDate <= todayKey,
      }));
      const reviewView = Components.createReviewQueueView({
        container: mainViewEl,
        t: i18n.t,
        items,
        assetBasePath: resolvedAssetBase,
        onStartRevenge: () => {
          sfxEngine.unlock();
          startRevengeSession();
        },
        onRetryItem: (itemOrId) => {
          sfxEngine.unlock();
          startRevengeSession(itemOrId);
        },
        onGoTrain: () => {
          profileStore.setActiveTab('train');
          render();
        },
      });
      currentMainComponents.push(reviewView);
    }
  }

  function renderActiveDrillView() {
    renderBottomNav(false);
    if (!activeSession || !activeSession.stepRuntime || !doc) return;

    const sessionState = activeSession.runner.getState();
    const rt = activeSession.stepRuntime;
    const profile = profileStore.getState();

    const shell = doc.createElement('section');
    shell.className = 'cn-drill-screen cn-drill-view';
    mainViewEl.appendChild(shell);

    const stack = doc.createElement('div');
    stack.className = 'cn-drill-screen__stack';
    shell.appendChild(stack);

    const hudSlot = doc.createElement('div');
    const coachSlot = doc.createElement('div');
    const cctSlot = doc.createElement('div');
    const boardSlot = doc.createElement('div');
    boardSlot.className = 'cn-drill-board-wrap';
    const controlsSlot = doc.createElement('div');
    controlsSlot.className = 'cn-drill-actions cn-drill-controls';

    stack.appendChild(hudSlot);
    stack.appendChild(coachSlot);
    if (rt.mode === 'move') {
      stack.appendChild(cctSlot);
    }
    stack.appendChild(boardSlot);
    stack.appendChild(controlsSlot);

    // 1. Session Progress Bar (with live 5s reflex timer if active)
    const reflexStateNow = rt.mode === 'reflex' ? rt.reflexSession.getState() : null;
    const hud = Components.createSessionProgressBar({
      container: hudSlot,
      t: i18n.t,
      currentStep: sessionState.completedCount,
      totalSteps: sessionState.totalCount,
      progressPct: sessionState.progressPercent,
      stepType: rt.step.type,
      combo: sessionState.firstTryStreak,
      needsQuitConfirm: sessionState.needsQuitConfirm,
      reflexTimer:
        reflexStateNow && reflexStateNow.status === 'playing'
          ? {
              active: true,
              remainingMs: reflexStateNow.remainingMs,
              totalMs: reflexStateNow.timerMs,
            }
          : null,
      onQuit: () => {
        clearTimers();
        activeSession = null;
        render();
      },
    });
    currentMainComponents.push(hud);

    // 2. Live Coach Squirrel Dialogue Bar
    const coachBar = Components.createMascotCoachBar({
      container: coachSlot,
      t: i18n.t,
      state: rt.coachState,
      message: rt.coachMessage,
      ttsEnabled: profile.settings.voiceEnabled,
      assetBasePath: resolvedAssetBase,
    });
    currentMainComponents.push(coachBar);

    // 3. C.C.T. Radar Bar (for move drills)
    let cctBar = null;
    if (rt.mode === 'move') {
      const drillState = rt.cctDrill.getState();
      cctBar = Components.createCctRadarBar({
        container: cctSlot,
        t: i18n.t,
        scanned: drillState.scanned,
        counts: {
          checks: drillState.analysis.summary.checkCount,
          captures: drillState.analysis.summary.captureCount,
          threats: drillState.analysis.summary.threatCount,
        },
        activeCategory: rt.activeCctCategory,
        showGuidedHint: drillState.guided,
        disabled: rt.stepDone,
        onToggleChip: (category) => {
          sfxEngine.playMove();
          const scan = rt.cctDrill.scanChip(category);
          rt.activeCctCategory = category;
          const badgeCat =
            category === 'checks' ? 'check' : category === 'captures' ? 'capture' : 'threat';
          rt.cctBadges = scan.spotlightSquares.map((sq) => ({ square: sq, category: badgeCat }));
          rt.coachState = 'thinking';
          rt.coachMessage = i18n.t(scan.hintKey);
          render();
        },
      });
      currentMainComponents.push(cctBar);
    }

    // 4. Unified ChessBoard
    const currentFen =
      rt.mode === 'reflex'
        ? rt.fen
        : rt.openingPreAnimating && rt.drill.preFen
          ? rt.drill.preFen
          : rt.boardController.getFen();
    const boardLastMove =
      rt.mode === 'reflex'
        ? rt.lastMove
        : rt.openingPreAnimating
          ? null
          : rt.boardController.getState().lastMove ||
            (rt.drillType === 'opening' && rt.drill.preFen && rt.drill.opponentMove
              ? rt.drill.opponentMove
              : null);
    const board = Components.createChessBoard({
      container: boardSlot,
      t: i18n.t,
      fen: currentFen,
      orientation: rt.drill.orientation || 'white',
      boardTheme: profile.settings.boardTheme,
      selectedSquare: rt.selectedSquare,
      lastMove: boardLastMove,
      animateLastMove: Boolean(rt.animateLastMove),
      legalTargets: rt.mode === 'move' ? rt.legalTargets : [],
      arrows: mapArrowsForBoard(rt.arrows),
      cctBadges: rt.cctBadges,
      highlights: rt.highlights,
      disabled:
        rt.stepDone ||
        Boolean(rt.openingPreAnimating) ||
        (rt.mode === 'reflex' && reflexStateNow.status !== 'playing'),
      allowFreeMove: false,
      assetBasePath: resolvedAssetBase,
      onSquareSelect: (square) => {
        if (rt.stepDone) return;
        if (rt.mode === 'reflex') {
          if (!square || rt.reflexSession.getState().status !== 'playing') return;
          clearTimers();
          const outcome = rt.reflexSession.submitSquare(square);
          handleReflexOutcome(outcome, board);
          return;
        }

        // Move drill square selection -> compute legal targets
        rt.selectedSquare = square;
        if (square) {
          const moves = rt.boardController.getLegalMoves(square);
          rt.legalTargets = moves.map((m) => ({
            square: m.to,
            isCapture: m.isCapture,
            isPromotion: m.isPromotion,
          }));
        } else {
          rt.legalTargets = [];
        }
        board.update({
          selectedSquare: rt.selectedSquare,
          legalTargets: rt.legalTargets,
        });
      },
      onMove: ({ from, to, promotion }) => {
        if (rt.stepDone || rt.mode !== 'move') return;
        handleMoveAttempt({ from, to, promotion }, board);
      },
    });
    currentMainComponents.push(board);
    activeBoardComponent = board;

    // 5. Controls Bar (Start 5s Timer / Hint / Next)
    if (rt.mode === 'reflex' && reflexStateNow.status === 'preRound') {
      const startBtn = doc.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'cn-reflex-start-btn cn-btn cn-btn--primary cn-drill-btn cn-drill-btn--primary';
      startBtn.textContent = i18n.t('reflex.cta_start');
      startBtn.addEventListener('click', () => {
        sfxEngine.unlock();
        launchReflexRound(hud, board);
      });
      controlsSlot.appendChild(startBtn);
    } else if (rt.mode === 'move' && !rt.stepDone) {
      const hintBtn = doc.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'cn-btn cn-btn--secondary cn-drill-btn cn-drill-btn--hint';
      hintBtn.textContent = i18n.t('board.hint');
      hintBtn.addEventListener('click', () => {
        const hint = rt.cctDrill.requestHint();
        rt.arrows = hint.arrows;
        rt.coachState = 'thinking';
        rt.coachMessage = rt.drill.hintKey
          ? i18n.t(rt.drill.hintKey)
          : pickCoachLine('mascot.reactions.thinking', 'thinking');
        render();
      });
      controlsSlot.appendChild(hintBtn);
    }

    if (rt.stepDone) {
      const nextBtn = doc.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'cn-btn cn-btn--primary cn-drill-btn cn-drill-btn--next';
      nextBtn.textContent = i18n.t('board.next');
      nextBtn.addEventListener('click', () => {
        advanceActiveStep();
      });
      controlsSlot.appendChild(nextBtn);
    }
  }

  function launchReflexRound(hud, board) {
    if (!activeSession || !activeSession.stepRuntime) return;
    const rt = activeSession.stepRuntime;
    if (rt.mode !== 'reflex') return;

    // Apply opponent blunder move to reveal post-move position
    const prePos = parseFen(rt.drill.preFen);
    const legal = generateLegalMoves(prePos, { square: rt.drill.opponentMove.from });
    const oppMove = legal.find((m) => m.to === rt.drill.opponentMove.to);
    if (oppMove) {
      rt.fen = toFen(applyMoveToPosition(prePos, oppMove));
      rt.lastMove = { from: oppMove.from, to: oppMove.to };
    } else {
      rt.fen = rt.drill.fen;
      rt.lastMove = rt.drill.opponentMove;
    }

    sfxEngine.playMove();
    rt.reflexSession.startRound();
    rt.coachState = 'thinking';
    rt.coachMessage = i18n.t(rt.drill.promptKey || 'reflex.ready_prompt');

    render();

    // 50ms countdown ticker
    activeReflexInterval = setInterval(() => {
      if (!activeSession || !activeSession.stepRuntime || activeSession.stepRuntime !== rt) {
        clearTimers();
        return;
      }
      const nextState = rt.reflexSession.tick();
      if (nextState.status === 'timeout') {
        clearTimers();
        handleReflexOutcome(nextState, null);
      } else {
        // Lightweight HUD timer bar update
        const hudEl = currentMainComponents[0];
        if (hudEl && typeof hudEl.update === 'function') {
          hudEl.update({
            reflexTimer: {
              active: true,
              remainingMs: nextState.remainingMs,
              totalMs: nextState.timerMs,
            },
          });
        }
      }
    }, 50);
  }

  function handleReflexOutcome(outcome, boardComponent) {
    if (!activeSession || !activeSession.stepRuntime) return;
    const rt = activeSession.stepRuntime;
    const targetSq = rt.drill.targetSquare;

    if (outcome.status === 'hit') {
      sfxEngine.playBrilliant();
      const reward = progressionEngine.recordReflexHit({ reactionMs: outcome.reactionMs });
      activeSession.sessionNutsEarned += reward.nutsDelta;

      if (rt.step.fromMistakeQueue) {
        const rev = mistakeQueue.recordReviewOutcome(rt.drill.id, { cleanFirstTry: true });
        if (rev.mastered) {
          const masteryReward = progressionEngine.recordMistakeMastered({ piecesSaved: 0 });
          activeSession.sessionNutsEarned += masteryReward.nutsDelta;
        }
      }

      rt.coachState = 'happy';
      rt.coachMessage = i18n.t('reflex.hit_banner', { seconds: outcome.reactionSeconds });
      rt.highlights = targetSq ? [{ square: targetSq, type: 'brilliant' }] : [];
      rt.stepDone = true;
      rt.stepResult = {
        passed: true,
        firstTry: true,
        blunders: 0,
        xp: reward.xpDelta,
        nuts: reward.nutsDelta,
        piecesSaved: 1,
      };
      render();
      if (activeBoardComponent && targetSq) {
        activeBoardComponent.triggerBrilliantFeedback(targetSq, reward.nutsDelta);
      }
      return;
    } else {
      sfxEngine.playBlunder();
      mistakeQueue.recordMistake({
        id: rt.drill.id,
        drillId: rt.drill.id,
        type: 'reflex',
        fen: rt.drill.fen,
        preFen: rt.drill.preFen,
        opponentMove: rt.drill.opponentMove,
        orientation: rt.drill.orientation || 'white',
        bestMoves: rt.drill.bestMoves || [],
        targetSquare: targetSq,
        titleKey: rt.drill.titleKey || '',
        promptKey: rt.drill.promptKey || '',
        hintKey: rt.drill.hintKey || '',
        explainBestKey: rt.drill.explainBestKey || '',
        explainBlunderKey: rt.drill.explainBlunderKey || '',
        wrongMove: outcome.status === 'timeout' ? 'timeout' : 'miss',
      });
      if (rt.step.fromMistakeQueue) {
        mistakeQueue.recordReviewOutcome(rt.drill.id, { cleanFirstTry: false });
      }

      rt.coachState = 'shocked';
      const bannerText = i18n.t(
        outcome.status === 'timeout' ? 'reflex.timeout_banner' : 'reflex.miss_banner'
      );
      const explain = rt.drill.explainBlunderKey ? i18n.t(rt.drill.explainBlunderKey) : '';
      rt.coachMessage = explain || bannerText;
      rt.highlights = targetSq ? [{ square: targetSq, type: 'best' }] : [];
      rt.stepDone = true;
      rt.stepResult = {
        passed: false,
        firstTry: false,
        blunders: 1,
        xp: 0,
        nuts: 0,
        piecesSaved: 0,
      };
      render();
      if (activeBoardComponent && targetSq) {
        activeBoardComponent.triggerBlunderFeedback(targetSq);
      }
      return;
    }
  }

  function handleMoveAttempt({ from, to, promotion }, boardComponent) {
    if (!activeSession || !activeSession.stepRuntime) return;
    const rt = activeSession.stepRuntime;
    const evaluation = rt.cctDrill.evaluateDrillMove({ from, to, promotion });

    if (!evaluation.ok) {
      rt.selectedSquare = null;
      rt.legalTargets = [];
      render();
      return;
    }

    if (evaluation.solved) {
      const moveOutcome = rt.boardController.makeMove({ from, to, promotion });
      if (moveOutcome.isCheckmate || evaluation.firstTry) {
        sfxEngine.playBrilliant();
      } else if (moveOutcome.isCheck) {
        sfxEngine.playCheck();
      } else if (moveOutcome.isCapture) {
        sfxEngine.playCapture();
      } else {
        sfxEngine.playMove();
      }

      const drillReward = progressionEngine.recordDrillReward({
        firstTry: evaluation.firstTry,
        allCctScanned: evaluation.allScanned,
        mode: rt.drillType,
        piecesSaved: evaluation.firstTry ? 1 : 0,
      });
      activeSession.sessionNutsEarned += drillReward.nutsDelta;
      if (rt.drillType === 'opening') {
        activeSession.openingCompletedInSession = true;
      }

      if (rt.step.fromMistakeQueue) {
        const rev = mistakeQueue.recordReviewOutcome(rt.drill.id, {
          cleanFirstTry: evaluation.firstTry,
        });
        if (rev.mastered) {
          const masteryReward = progressionEngine.recordMistakeMastered({ piecesSaved: 0 });
          activeSession.sessionNutsEarned += masteryReward.nutsDelta;
        }
      }

      const explain = rt.drill.explainBestKey ? i18n.t(rt.drill.explainBestKey) : '';
      rt.coachState = 'happy';
      rt.coachMessage = explain || pickCoachLine('mascot.reactions.brilliant', 'brilliant');
      rt.arrows = evaluation.arrows;
      rt.highlights = [{ square: to, type: 'brilliant' }];
      rt.selectedSquare = null;
      rt.legalTargets = [];
      rt.stepDone = true;
      rt.stepResult = {
        passed: true,
        firstTry: evaluation.firstTry,
        blunders: rt.cctDrill.getState().blunderCount,
        xp: drillReward.xpDelta,
        nuts: drillReward.nutsDelta,
        piecesSaved: evaluation.firstTry ? 1 : 0,
      };

      render();
      if (activeBoardComponent) {
        activeBoardComponent.triggerBrilliantFeedback(to, drillReward.nutsDelta);
      }
      return;
    }

    if (evaluation.classification === 'good_alt') {
      sfxEngine.playMove();
      rt.coachState = 'thinking';
      rt.coachMessage = rt.drill.hintKey
        ? i18n.t(rt.drill.hintKey)
        : pickCoachLine('mascot.reactions.thinking', 'thinking');
      rt.selectedSquare = null;
      rt.legalTargets = [];
      render();
      return;
    }

    // Blunder -> instant retry + danger/correction arrows + mistake already recorded via onMistake
    sfxEngine.playBlunder();
    if (rt.step.fromMistakeQueue) {
      mistakeQueue.recordReviewOutcome(rt.drill.id, { cleanFirstTry: false });
    }
    const explain = rt.drill.explainBlunderKey ? i18n.t(rt.drill.explainBlunderKey) : '';
    rt.coachState = 'shocked';
    rt.coachMessage = explain || pickCoachLine('mascot.reactions.blunder', 'blunder');
    rt.arrows = evaluation.arrows;
    rt.highlights = [{ square: to, type: 'blunder' }];
    rt.selectedSquare = null;
    rt.legalTargets = [];
    render();
    const targetBoard = activeBoardComponent || boardComponent;
    if (targetBoard) {
      if (typeof targetBoard.animateBlunderMove === 'function') {
        targetBoard.animateBlunderMove(from, to, { holdMs: 650 });
      } else if (typeof targetBoard.triggerBlunderFeedback === 'function') {
        targetBoard.triggerBlunderFeedback(to);
      }
    }
  }

  function render() {
    if (!mounted || !mainViewEl) return;
    syncTheme();
    destroyMainComponents();

    const profile = profileStore.getState();

    if (activeOpeningSession) {
      renderActiveOpeningLineView();
    } else if (activeSession) {
      renderActiveDrillView();
    } else if (!profile.onboardingCompleted) {
      renderOnboardingView();
    } else if (profile.activeTab === 'train') {
      renderTrainView();
    } else if (profile.activeTab === 'openings') {
      renderOpeningsView();
    } else if (profile.activeTab === 'oak') {
      renderOakView();
    } else if (profile.activeTab === 'review') {
      renderReviewView();
    } else {
      renderTodayView();
    }

    renderVictoryModal();
    renderSettingsDrawer();
  }

  async function start() {
    await loadDictionariesIfNeeded();
    syncTheme();

    if (ensureShellLayers()) {
      mounted = true;
      unsubscribers.push(
        i18n.onLocaleChange(() => {
          render();
        }),
        mistakeQueue.subscribe(() => {
          if (bottomTabComponent) {
            bottomTabComponent.update({ reviewCount: mistakeQueue.getUnmasteredCount() });
          }
        })
      );
      render();
    }

    return api;
  }

  function destroy() {
    clearTimers();
    destroyMainComponents();
    if (bottomTabComponent) {
      bottomTabComponent.destroy();
      bottomTabComponent = null;
    }
    if (settingsDrawerComponent) {
      settingsDrawerComponent.destroy();
      settingsDrawerComponent = null;
    }
    if (victoryModalComponent) {
      victoryModalComponent.destroy();
      victoryModalComponent = null;
    }
    while (unsubscribers.length > 0) {
      const unsub = unsubscribers.pop();
      if (typeof unsub === 'function') unsub();
    }
    sfxEngine.dispose();
    mounted = false;
  }

  const api = Object.freeze({
    start,
    destroy,
    render,
    startDailyWorkout,
    startTrackSession,
    startRevengeSession,
    startFirstGuidedDrill,
    startOpeningLine,
    openSettings: () => {
      settingsOpen = true;
      renderSettingsDrawer();
    },
    closeSettings: () => {
      settingsOpen = false;
      renderSettingsDrawer();
    },
    getActiveSession: () => activeSession,
    getActiveOpeningSession: () => activeOpeningSession,
    i18n,
    profileStore,
    sfxEngine,
    progressionEngine,
    mistakeQueue,
    openingProgressStore,
  });

  return api;
}

/**
 * Registers the offline-first service worker (./sw.js) when supported.
 * Only runs over http(s) and never throws, so headless/file:// contexts are safe.
 * @param {object} [env]
 * @returns {Promise<unknown>|null}
 */
export function registerServiceWorker(env = {}) {
  try {
    const nav = env.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
    const loc = env.location ?? (typeof location !== 'undefined' ? location : null);
    if (!nav || !nav.serviceWorker || typeof nav.serviceWorker.register !== 'function') return null;
    if (!loc || (loc.protocol !== 'http:' && loc.protocol !== 'https:')) return null;
    return Promise.resolve(nav.serviceWorker.register('./sw.js'))
      .then((reg) => {
        if (reg && typeof reg.update === 'function') {
          Promise.resolve(reg.update()).catch(() => {});
        }
        return reg;
      })
      .catch(() => null);
  } catch (_err) {
    return null;
  }
}

// Browser auto-boot when mounted in src/index.html (#cn-app-root present)
if (typeof document !== 'undefined') {
  const autoBoot = () => {
    const root = document.getElementById('cn-app-root');
    if (root && !root.dataset.cnBooted) {
      root.dataset.cnBooted = 'true';
      if (
        typeof navigator !== 'undefined' &&
        navigator.serviceWorker &&
        typeof navigator.serviceWorker.addEventListener === 'function'
      ) {
        let swReloading = false;
        const hadController = Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController || swReloading) return;
          swReloading = true;
          if (typeof location !== 'undefined' && typeof location.reload === 'function') {
            location.reload();
          }
        });
      }
      const app = createChessNutsApp();
      app.start();
      registerServiceWorker();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoBoot, { once: true });
  } else {
    autoBoot();
  }
}

export default createChessNutsApp;
