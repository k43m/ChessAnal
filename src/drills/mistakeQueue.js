/**
 * ChessNuts Spaced-Repetition Mistake Review Queue (Spec 06)
 *
 * Automatically captures blunders and missed reflex targets across all modes
 * and schedules spaced-repetition reviews requiring 2 clean first-try solves
 * (`0 -> 1 (+1 day) -> 2 (mastered)`) before graduating.
 */

import {
  toLocalDateKey,
  addCalendarDays,
} from '../gamification/progressionEngine.js';

export const MISTAKE_QUEUE_STORAGE_KEY = 'chessnuts_mistake_queue';
export const MASTERY_CLEAN_STREAK_TARGET = 2;

function getGlobalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted privacy contexts.
  }
  return null;
}

function cloneEntry(entry) {
  return Object.freeze({
    ...entry,
    bestMoves: Object.freeze([...(entry.bestMoves || [])]),
    safeAlts: Object.freeze([...(entry.safeAlts || [])]),
    opponentMove: entry.opponentMove ? Object.freeze({ ...entry.opponentMove }) : null,
  });
}

function hydrateQueue(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return [];
  }
  try {
    const raw = storage.getItem(MISTAKE_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id)
      .map((item) => ({
        id: item.id,
        drillId: typeof item.drillId === 'string' ? item.drillId : item.id,
        type: typeof item.type === 'string' ? item.type : 'cct',
        fen: typeof item.fen === 'string' ? item.fen : '',
        preFen: typeof item.preFen === 'string' ? item.preFen : null,
        opponentMove:
          item.opponentMove && typeof item.opponentMove === 'object'
            ? { from: item.opponentMove.from, to: item.opponentMove.to }
            : null,
        orientation: item.orientation === 'black' ? 'black' : 'white',
        bestMoves: Array.isArray(item.bestMoves) ? [...item.bestMoves] : [],
        safeAlts: Array.isArray(item.safeAlts) ? [...item.safeAlts] : [],
        targetSquare: typeof item.targetSquare === 'string' ? item.targetSquare : null,
        titleKey: typeof item.titleKey === 'string' ? item.titleKey : '',
        promptKey: typeof item.promptKey === 'string' ? item.promptKey : '',
        hintKey: typeof item.hintKey === 'string' ? item.hintKey : '',
        explainBestKey: typeof item.explainBestKey === 'string' ? item.explainBestKey : '',
        explainBlunderKey: typeof item.explainBlunderKey === 'string' ? item.explainBlunderKey : '',
        wrongMove: typeof item.wrongMove === 'string' ? item.wrongMove : null,
        mistakeCount: Math.max(1, Number(item.mistakeCount) || 1),
        cleanStreak: Math.max(0, Number(item.cleanStreak) || 0),
        mastered: Boolean(item.mastered),
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
        dueDate: typeof item.dueDate === 'string' ? item.dueDate : null,
        lastReviewedAt: typeof item.lastReviewedAt === 'string' ? item.lastReviewedAt : null,
      }));
  } catch {
    return [];
  }
}

/**
 * Create a reactive spaced-repetition Mistake Review Queue.
 *
 * @param {object} [options]
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [options.storage]
 * @param {() => Date | number} [options.now] Injectable clock for deterministic tests.
 */
export function createMistakeQueue({
  storage = undefined,
  now = () => Date.now(),
} = {}) {
  const resolvedStorage = storage === undefined ? getGlobalStorage() : storage;
  let entries = hydrateQueue(resolvedStorage);

  /** @type {Set<(snapshot: { items: readonly object[], unmasteredCount: number, dueCount: number }) => void>} */
  const listeners = new Set();

  function getTodayKey() {
    return toLocalDateKey(now());
  }

  function getNowIso() {
    const raw = now();
    const d = raw instanceof Date ? raw : new Date(raw);
    return d.toISOString();
  }

  function persist() {
    if (!resolvedStorage || typeof resolvedStorage.setItem !== 'function') return;
    try {
      resolvedStorage.setItem(MISTAKE_QUEUE_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage write quota errors.
    }
  }

  function sortQueueEntries(list) {
    return [...list].sort((a, b) => {
      const dueA = a.dueDate || '9999-12-31';
      const dueB = b.dueDate || '9999-12-31';
      if (dueA !== dueB) return dueA < dueB ? -1 : 1;
      if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
      return String(a.addedAt).localeCompare(String(b.addedAt));
    });
  }

  function getDueItems({ includeUpcoming = false } = {}) {
    const today = getTodayKey();
    const filtered = entries.filter((entry) => {
      if (entry.mastered) return false;
      if (includeUpcoming) return true;
      return !entry.dueDate || entry.dueDate <= today;
    });
    return Object.freeze(sortQueueEntries(filtered).map(cloneEntry));
  }

  function getUnmasteredItems() {
    return getDueItems({ includeUpcoming: true });
  }

  function getUnmasteredCount() {
    return entries.reduce((acc, entry) => acc + (entry.mastered ? 0 : 1), 0);
  }

  function getAll() {
    return Object.freeze(entries.map(cloneEntry));
  }

  function notify() {
    const snapshot = Object.freeze({
      items: getAll(),
      unmasteredCount: getUnmasteredCount(),
      dueCount: getDueItems().length,
    });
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

  /**
   * Insert a new mistake or bump an existing entry (`mistakeCount += 1`,
   * resets `cleanStreak = 0`, `mastered = false`, `dueDate = today`).
   *
   * @param {object} item
   */
  function recordMistake(item = {}) {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const today = getTodayKey();
    const nowIso = getNowIso();
    const id =
      (typeof item.id === 'string' && item.id.trim()) ||
      (typeof item.drillId === 'string' && item.drillId.trim()) ||
      (typeof item.fen === 'string' && item.fen.trim() ? `fen:${item.fen.trim()}` : `mistake_${Date.now()}`);

    const existing = entries.find((e) => e.id === id);
    if (existing) {
      existing.mistakeCount += 1;
      existing.cleanStreak = 0;
      existing.mastered = false;
      existing.dueDate = today;
      if (typeof item.wrongMove === 'string' || typeof item.playedMove === 'string') {
        existing.wrongMove = item.wrongMove || item.playedMove;
      }
      if (typeof item.fen === 'string' && item.fen) existing.fen = item.fen;
      if (typeof item.preFen === 'string') existing.preFen = item.preFen;
      if (item.opponentMove && typeof item.opponentMove === 'object') {
        existing.opponentMove = { from: item.opponentMove.from, to: item.opponentMove.to };
      }
      if (Array.isArray(item.bestMoves) && item.bestMoves.length > 0) {
        existing.bestMoves = [...item.bestMoves];
      }
      if (Array.isArray(item.safeAlts)) {
        existing.safeAlts = [...item.safeAlts];
      }
      if (typeof item.targetSquare === 'string') existing.targetSquare = item.targetSquare;
      if (typeof item.titleKey === 'string' && item.titleKey) existing.titleKey = item.titleKey;
      if (typeof item.promptKey === 'string' && item.promptKey) existing.promptKey = item.promptKey;
      if (typeof item.hintKey === 'string' && item.hintKey) existing.hintKey = item.hintKey;
      if (typeof item.explainBestKey === 'string' && item.explainBestKey) {
        existing.explainBestKey = item.explainBestKey;
      }
      if (typeof item.explainBlunderKey === 'string' && item.explainBlunderKey) {
        existing.explainBlunderKey = item.explainBlunderKey;
      }
      if (item.orientation === 'white' || item.orientation === 'black') {
        existing.orientation = item.orientation;
      }
      if (typeof item.type === 'string' && item.type) existing.type = item.type;

      persist();
      notify();
      return cloneEntry(existing);
    }

    const created = {
      id,
      drillId: (typeof item.drillId === 'string' && item.drillId.trim()) || id,
      type: typeof item.type === 'string' && item.type ? item.type : 'cct',
      fen: typeof item.fen === 'string' ? item.fen : '',
      preFen: typeof item.preFen === 'string' ? item.preFen : null,
      opponentMove:
        item.opponentMove && typeof item.opponentMove === 'object'
          ? { from: item.opponentMove.from, to: item.opponentMove.to }
          : null,
      orientation: item.orientation === 'black' ? 'black' : 'white',
      bestMoves: Array.isArray(item.bestMoves) ? [...item.bestMoves] : [],
      safeAlts: Array.isArray(item.safeAlts) ? [...item.safeAlts] : [],
      targetSquare: typeof item.targetSquare === 'string' ? item.targetSquare : null,
      titleKey: typeof item.titleKey === 'string' ? item.titleKey : '',
      promptKey: typeof item.promptKey === 'string' ? item.promptKey : '',
      hintKey: typeof item.hintKey === 'string' ? item.hintKey : '',
      explainBestKey: typeof item.explainBestKey === 'string' ? item.explainBestKey : '',
      explainBlunderKey: typeof item.explainBlunderKey === 'string' ? item.explainBlunderKey : '',
      wrongMove:
        typeof item.wrongMove === 'string'
          ? item.wrongMove
          : typeof item.playedMove === 'string'
            ? item.playedMove
            : null,
      mistakeCount: 1,
      cleanStreak: 0,
      mastered: false,
      addedAt: nowIso,
      dueDate: today,
      lastReviewedAt: null,
    };

    entries.push(created);
    persist();
    notify();
    return cloneEntry(created);
  }

  /**
   * Apply spaced-repetition mastery progression after reviewing a queued mistake.
   *
   * - `cleanFirstTry: true`:
   *   - `cleanStreak === 1`: schedules `dueDate = today + 1 day`, `mastered: false`
   *   - `cleanStreak >= 2`: marks `mastered: true`
   * - `cleanFirstTry: false`:
   *   - resets `cleanStreak = 0`, increments `mistakeCount`, sets `dueDate = today`
   *
   * @param {string} id
   * @param {{ cleanFirstTry?: boolean }} [outcome]
   */
  function recordReviewOutcome(id, { cleanFirstTry = false } = {}) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) {
      return {
        ok: false,
        reason: 'not_found',
        id,
        mastered: false,
        cleanStreak: 0,
        dueDate: null,
        entry: null,
      };
    }

    const today = getTodayKey();
    entry.lastReviewedAt = getNowIso();

    if (cleanFirstTry) {
      entry.cleanStreak += 1;
      if (entry.cleanStreak >= MASTERY_CLEAN_STREAK_TARGET) {
        entry.mastered = true;
      } else {
        entry.mastered = false;
        entry.dueDate = addCalendarDays(today, 1);
      }
    } else {
      entry.cleanStreak = 0;
      entry.mistakeCount += 1;
      entry.mastered = false;
      entry.dueDate = today;
    }

    persist();
    notify();

    return {
      ok: true,
      id: entry.id,
      mastered: entry.mastered,
      cleanStreak: entry.cleanStreak,
      dueDate: entry.dueDate,
      entry: cloneEntry(entry),
    };
  }

  function remove(id) {
    const before = entries.length;
    entries = entries.filter((e) => e.id !== id);
    if (entries.length === before) return false;
    persist();
    notify();
    return true;
  }

  function clear() {
    if (entries.length === 0) return;
    entries = [];
    persist();
    notify();
  }

  return Object.freeze({
    recordMistake,
    recordReviewOutcome,
    getDueItems,
    getUnmasteredItems,
    getUnmasteredCount,
    getAll,
    remove,
    clear,
    subscribe,
  });
}

export const mistakeQueue = createMistakeQueue();

export default mistakeQueue;
