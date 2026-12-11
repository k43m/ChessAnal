/**
 * ChessNuts Daily Workout Session Runner & 5-Second Blunder Reflex (Spec 03)
 *
 * Generates balanced 4 (`casual`), 6 (`regular`), or 9 (`serious`) exercise
 * playlists combining reflex, C.C.T., opening survival, mistake revenge, and
 * essential endgames, plus the deterministic 5-second Blunder Reflex state machine.
 */

export const STEP_TYPE_KEYS = Object.freeze({
  reflex: 'session.step_types.reflex',
  cct: 'session.step_types.cct',
  opening: 'session.step_types.opening',
  revenge: 'session.step_types.revenge',
  endgame: 'session.step_types.endgame',
});

export const SESSION_TEMPLATES = Object.freeze({
  casual: Object.freeze(['reflex', 'cct', 'opening', 'revenge']),
  regular: Object.freeze(['reflex', 'cct', 'opening', 'cct', 'endgame', 'revenge']),
  serious: Object.freeze([
    'reflex',
    'cct',
    'opening',
    'reflex',
    'cct',
    'endgame',
    'opening',
    'cct',
    'revenge',
  ]),
});

export const REFLEX_URGENT_THRESHOLD = 0.35;
export const REFLEX_DEFAULT_TIMER_MS = 5000;
export const REFLEX_AUTO_START_DELAY_MS = 600;

/**
 * Extract due, unmastered items from a player's mistake queue.
 *
 * @param {Array<object>} mistakeQueue
 * @param {number} nowMs
 */
function getDueMistakes(mistakeQueue, nowMs) {
  if (!Array.isArray(mistakeQueue)) return [];
  return mistakeQueue.filter((item) => {
    if (!item || typeof item !== 'object') return false;
    if (item.mastered === true) return false;
    if (typeof item.dueAt === 'number' && item.dueAt > nowMs) return false;
    return true;
  });
}

/**
 * Fisher-Yates shuffle copy using a supplied `random` function.
 */
function shuffleWith(list, randomFn) {
  const copy = [...list];
  if (typeof randomFn !== 'function' || copy.length <= 1) return copy;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.9999999, Number(randomFn()) || 0)) * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Order a drill pool so drills not in `recentSet` are served first, optionally
 * shuffled with `randomFn`. Deterministic when `randomFn` is omitted.
 */
function preparePool(pool, recentSet, randomFn) {
  if (!Array.isArray(pool) || pool.length === 0) return [];
  const fresh = [];
  const recent = [];
  for (const item of pool) {
    if (item && item.id && recentSet.has(item.id)) {
      recent.push(item);
    } else {
      fresh.push(item);
    }
  }
  return [...shuffleWith(fresh, randomFn), ...shuffleWith(recent, randomFn)];
}

/**
 * Pull the next item round-robin from a pool array, returning `null` if empty.
 */
function pickFromPool(pool, cursors, poolName) {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  const idx = cursors[poolName] || 0;
  cursors[poolName] = idx + 1;
  return pool[idx % pool.length];
}

/**
 * Create a Duolingo-style Daily Workout Session playlist runner.
 *
 * @param {object} [options]
 * @param {'casual' | 'regular' | 'serious'} [options.dailyGoalId='regular']
 * @param {number | string} [options.eloBand=800]
 * @param {Array<object>} [options.mistakeQueue=[]]
 * @param {Array<object>} [options.openingPool=[]]
 * @param {Record<string, Array<object>>} [options.drillPools={}]
 * @param {() => number} [options.now]
 * @param {(() => number) | null} [options.random=null]
 * @param {Iterable<string>} [options.recentDrillIds=[]]
 */
export function createDailySession({
  dailyGoalId = 'regular',
  eloBand = 800,
  mistakeQueue = [],
  openingPool = [],
  drillPools = {},
  now = () => Date.now(),
  random = null,
  recentDrillIds = [],
} = {}) {
  const resolvedGoalId = Object.prototype.hasOwnProperty.call(SESSION_TEMPLATES, dailyGoalId)
    ? dailyGoalId
    : 'regular';
  const template = SESSION_TEMPLATES[resolvedGoalId];
  const dueMistakes = getDueMistakes(mistakeQueue, now());
  const cursors = {};
  const recentSet = new Set(recentDrillIds || []);

  const rawOpeningPool =
    Array.isArray(openingPool) && openingPool.length > 0
      ? openingPool
      : Array.isArray(drillPools.opening)
        ? drillPools.opening
        : [];

  const preparedPools = {
    cct: preparePool(drillPools.cct, recentSet, random),
    reflex: preparePool(drillPools.reflex, recentSet, random),
    endgame: preparePool(drillPools.endgame, recentSet, random),
    opening: preparePool(rawOpeningPool, recentSet, random),
  };

  let mistakeCursor = 0;

  const items = template.map((requestedType, index) => {
    let type = requestedType;
    let payload = null;
    let fromMistakeQueue = false;

    if (requestedType === 'revenge') {
      if (mistakeCursor < dueMistakes.length) {
        payload = dueMistakes[mistakeCursor];
        mistakeCursor += 1;
        fromMistakeQueue = true;
      } else {
        // Fallback to bonus C.C.T. Save-the-Piece when mistake queue has no due items
        type = 'cct';
        payload = pickFromPool(preparedPools.cct, cursors, 'cct');
      }
    } else if (requestedType === 'opening') {
      payload = pickFromPool(preparedPools.opening, cursors, 'opening');
    } else {
      const pool = preparedPools[requestedType] || preparePool(drillPools[requestedType], recentSet, random);
      payload = pickFromPool(pool, cursors, requestedType);
    }

    return Object.freeze({
      id: (payload && payload.id) || `step_${index + 1}_${type}`,
      stepIndex: index,
      type,
      requestedType,
      labelKey: STEP_TYPE_KEYS[type],
      eloBand,
      fromMistakeQueue,
      payload: payload ? { ...payload } : null,
    });
  });

  const totalCount = items.length;
  let currentIndex = 0;
  let completedCount = 0;
  let passedCount = 0;
  let cleanStepsCount = 0;
  let firstTryStreak = 0;
  let bestStreak = 0;
  let totalBlunders = 0;
  let totalXp = 0;
  let totalNuts = 0;
  let piecesSaved = 0;
  const results = [];

  /** @type {Set<(state: ReturnType<typeof getState>) => void>} */
  const listeners = new Set();

  function computeAccuracy() {
    if (completedCount === 0) return 100;
    return Math.round((cleanStepsCount / completedCount) * 100);
  }

  function isComplete() {
    return completedCount >= totalCount;
  }

  function getSummary() {
    const flawless = isComplete() && totalBlunders === 0 && passedCount === totalCount;
    return Object.freeze({
      dailyGoalId: resolvedGoalId,
      eloBand,
      totalSteps: totalCount,
      completedCount,
      passedCount,
      accuracy: computeAccuracy(),
      flawless,
      titleKey: flawless ? 'victory.title_flawless' : 'victory.title_great',
      firstTryStreak,
      bestStreak,
      totalBlunders,
      xpEarned: totalXp,
      nutsEarned: totalNuts,
      piecesSaved,
      isComplete: isComplete(),
      results: Object.freeze(results.map((r) => Object.freeze({ ...r }))),
    });
  }

  function getState() {
    const complete = isComplete();
    return Object.freeze({
      dailyGoalId: resolvedGoalId,
      eloBand,
      items: Object.freeze([...items]),
      totalCount,
      currentIndex,
      currentStep: complete ? null : items[currentIndex],
      completedCount,
      passedCount,
      accuracy: computeAccuracy(),
      firstTryStreak,
      bestStreak,
      totalBlunders,
      totalXp,
      totalNuts,
      piecesSaved,
      progressPercent: totalCount === 0 ? 100 : Math.round((completedCount / totalCount) * 100),
      needsQuitConfirm: completedCount > 0 && !complete,
      isComplete: complete,
    });
  }

  function notify() {
    const snapshot = getState();
    for (const listener of Array.from(listeners)) {
      listener(snapshot);
    }
    return snapshot;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function getCurrentStep() {
    return isComplete() ? null : items[currentIndex];
  }

  /**
   * Record the outcome of the current playlist step and advance to the next step.
   *
   * @param {object} [result]
   * @param {boolean} [result.passed=true]
   * @param {boolean} [result.firstTry=true]
   * @param {number} [result.blunders=0]
   * @param {number} [result.xp=0]
   * @param {number} [result.nuts=0]
   * @param {number} [result.piecesSaved=0]
   */
  function recordStepResult({
    passed = true,
    firstTry = true,
    blunders = 0,
    xp = 0,
    nuts = 0,
    piecesSaved: stepPiecesSaved = 0,
  } = {}) {
    if (isComplete()) {
      return { state: getState(), summary: getSummary() };
    }

    const step = items[currentIndex];
    const safeBlunders = Math.max(0, Number(blunders) || 0);
    const safeXp = Math.max(0, Number(xp) || 0);
    const safeNuts = Math.max(0, Number(nuts) || 0);
    const safePiecesSaved = Math.max(0, Number(stepPiecesSaved) || 0);
    const isClean = Boolean(passed) && Boolean(firstTry) && safeBlunders === 0;

    completedCount += 1;
    if (passed) passedCount += 1;
    if (isClean) cleanStepsCount += 1;

    if (passed && firstTry) {
      firstTryStreak += 1;
      if (firstTryStreak > bestStreak) {
        bestStreak = firstTryStreak;
      }
    } else {
      firstTryStreak = 0;
    }

    totalBlunders += safeBlunders;
    totalXp += safeXp;
    totalNuts += safeNuts;
    piecesSaved += safePiecesSaved;

    results.push({
      stepId: step.id,
      stepIndex: currentIndex,
      type: step.type,
      passed: Boolean(passed),
      firstTry: Boolean(firstTry),
      blunders: safeBlunders,
      xp: safeXp,
      nuts: safeNuts,
      piecesSaved: safePiecesSaved,
    });

    currentIndex += 1;

    const state = notify();
    return {
      state,
      summary: isComplete() ? getSummary() : null,
    };
  }

  return Object.freeze({
    getState,
    getCurrentStep,
    recordStepResult,
    getSummary,
    subscribe,
  });
}

/**
 * Normalize target squares on a Blunder Reflex round descriptor.
 */
function resolveTargetSquares(round) {
  if (!round || typeof round !== 'object') return [];
  if (Array.isArray(round.targetSquares) && round.targetSquares.length > 0) {
    return round.targetSquares.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof round.targetSquare === 'string' && round.targetSquare.trim()) {
    return [round.targetSquare.trim().toLowerCase()];
  }
  return [];
}

/**
 * Create a 5-Second Blunder Reflex drill state machine.
 *
 * Lifecycle per round: `preRound` -> `playing` -> `hit` | `miss` | `timeout` -> (`nextRound`) -> `preRound` | `complete`.
 *
 * @param {object} [options]
 * @param {Array<object>} [options.rounds=[]]
 * @param {number} [options.timerMs=5000]
 * @param {() => number} [options.now]
 */
export function createBlunderReflexSession({
  rounds = [],
  timerMs = REFLEX_DEFAULT_TIMER_MS,
  now = () => Date.now(),
} = {}) {
  const safeTimerMs = Number(timerMs) > 0 ? Number(timerMs) : REFLEX_DEFAULT_TIMER_MS;
  const roundList = Array.isArray(rounds) ? rounds.map((r) => ({ ...r })) : [];

  let roundIndex = 0;
  let status = roundList.length > 0 ? 'preRound' : 'complete';
  let roundStartMs = null;
  let remainingMs = safeTimerMs;
  let reactionMs = null;
  let mascotState = 'idle';
  let bannerKey = roundList.length > 0 ? 'reflex.ready_prompt' : null;
  let hits = 0;
  let misses = 0;
  let timeouts = 0;
  let piecesSaved = 0;
  let fastestReactionMs = null;
  const history = [];

  /** @type {Set<(state: ReturnType<typeof getState>) => void>} */
  const listeners = new Set();

  function getState() {
    const remainingRatio = Math.max(0, Math.min(1, remainingMs / safeTimerMs));
    const currentRound = roundIndex < roundList.length ? roundList[roundIndex] : null;
    return Object.freeze({
      status,
      roundIndex,
      totalRounds: roundList.length,
      currentRound: currentRound ? Object.freeze({ ...currentRound }) : null,
      targetSquares: Object.freeze(resolveTargetSquares(currentRound)),
      timerMs: safeTimerMs,
      remainingMs,
      remainingRatio,
      urgent: status === 'playing' && remainingRatio < REFLEX_URGENT_THRESHOLD,
      reactionMs,
      reactionSeconds: reactionMs !== null ? Number((reactionMs / 1000).toFixed(2)) : null,
      hits,
      misses,
      timeouts,
      piecesSaved,
      fastestReactionMs,
      mascotState,
      bannerKey,
      autoStartDelayMs: roundIndex >= 1 ? REFLEX_AUTO_START_DELAY_MS : 0,
      isComplete: status === 'complete',
      history: Object.freeze(history.map((h) => Object.freeze({ ...h }))),
    });
  }

  function notify() {
    const snapshot = getState();
    for (const listener of Array.from(listeners)) {
      listener(snapshot);
    }
    return snapshot;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function startRound(currentMs = now()) {
    if (status === 'complete' || roundIndex >= roundList.length) {
      return getState();
    }
    status = 'playing';
    roundStartMs = currentMs;
    remainingMs = safeTimerMs;
    reactionMs = null;
    mascotState = 'thinking';
    bannerKey = null;
    return notify();
  }

  function finalizeTimeout() {
    status = 'timeout';
    remainingMs = 0;
    reactionMs = safeTimerMs;
    mascotState = 'shocked';
    bannerKey = 'reflex.timeout_banner';
    timeouts += 1;

    const currentRound = roundList[roundIndex];
    history.push({
      roundIndex,
      roundId: currentRound?.id || `reflex_${roundIndex + 1}`,
      outcome: 'timeout',
      reactionMs: safeTimerMs,
      reactionSeconds: Number((safeTimerMs / 1000).toFixed(2)),
      piecesSaved: 0,
      xp: 0,
      nuts: 0,
    });

    return notify();
  }

  function tick(currentMs = now()) {
    if (status !== 'playing' || roundStartMs === null) {
      return getState();
    }
    const elapsed = Math.max(0, currentMs - roundStartMs);
    remainingMs = Math.max(0, safeTimerMs - elapsed);
    if (remainingMs <= 0) {
      return finalizeTimeout();
    }
    return notify();
  }

  function submitSquare(square, currentMs = now()) {
    if (status !== 'playing' || roundStartMs === null) {
      return getState();
    }

    const elapsed = Math.max(0, currentMs - roundStartMs);
    if (elapsed > safeTimerMs) {
      return finalizeTimeout();
    }

    remainingMs = Math.max(0, safeTimerMs - elapsed);
    reactionMs = elapsed;

    const tapped = typeof square === 'string' ? square.trim().toLowerCase() : '';
    const currentRound = roundList[roundIndex];
    const targets = resolveTargetSquares(currentRound);
    const isHit = targets.includes(tapped);

    if (isHit) {
      status = 'hit';
      mascotState = 'happy';
      bannerKey = 'reflex.hit_banner';
      hits += 1;
      piecesSaved += 1;
      if (fastestReactionMs === null || reactionMs < fastestReactionMs) {
        fastestReactionMs = reactionMs;
      }
      history.push({
        roundIndex,
        roundId: currentRound?.id || `reflex_${roundIndex + 1}`,
        outcome: 'hit',
        tappedSquare: tapped,
        reactionMs,
        reactionSeconds: Number((reactionMs / 1000).toFixed(2)),
        piecesSaved: 1,
        xp: 12,
        nuts: 8,
      });
    } else {
      status = 'miss';
      mascotState = 'shocked';
      bannerKey = 'reflex.miss_banner';
      misses += 1;
      history.push({
        roundIndex,
        roundId: currentRound?.id || `reflex_${roundIndex + 1}`,
        outcome: 'miss',
        tappedSquare: tapped,
        reactionMs,
        reactionSeconds: Number((reactionMs / 1000).toFixed(2)),
        piecesSaved: 0,
        xp: 0,
        nuts: 0,
      });
    }

    return notify();
  }

  function nextRound() {
    if (status === 'complete') {
      return getState();
    }
    roundIndex += 1;
    roundStartMs = null;
    remainingMs = safeTimerMs;
    reactionMs = null;

    if (roundIndex >= roundList.length) {
      status = 'complete';
      mascotState = 'happy';
      bannerKey = null;
    } else {
      status = 'preRound';
      mascotState = 'idle';
      bannerKey = 'reflex.ready_prompt';
    }
    return notify();
  }

  return Object.freeze({
    getState,
    startRound,
    tick,
    submitSquare,
    nextRound,
    subscribe,
  });
}

export default createDailySession;
