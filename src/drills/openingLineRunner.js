/**
 * ChessNuts Multi-Move Opening Line Runner & Mastery Store (Spec 08 / V1.2)
 *
 * Drives guided multi-move opening sequences where opponent replies auto-play,
 * player moves are graded as `best` / `good_alt` / `blunder`, and mastered lines
 * persist under `chessnuts_opening_progress`.
 */

import { createBoardController } from '../chess/boardController.js';

export const OPENING_PROGRESS_STORAGE_KEY = 'chessnuts_opening_progress';
export const OPENING_LINE_MODES = Object.freeze(['learn', 'drill', 'quiz']);

function normalizeLineMode(mode) {
  return typeof mode === 'string' && OPENING_LINE_MODES.includes(mode) ? mode : 'drill';
}

function getGlobalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage access.
  }
  return null;
}

function parseUciArrow(uci) {
  if (typeof uci !== 'string' || uci.length < 4) return null;
  return {
    from: uci.slice(0, 2).toLowerCase(),
    to: uci.slice(2, 4).toLowerCase(),
  };
}

function normalizeMoveInput(moveInput) {
  if (typeof moveInput === 'string') {
    const clean = moveInput.trim().toLowerCase();
    if (clean.length < 4) return null;
    return {
      from: clean.slice(0, 2),
      to: clean.slice(2, 4),
      promotion: clean.length >= 5 ? clean[4] : undefined,
      uci: clean,
    };
  }
  if (!moveInput || typeof moveInput !== 'object') return null;
  const from = typeof moveInput.from === 'string' ? moveInput.from.trim().toLowerCase() : '';
  const to = typeof moveInput.to === 'string' ? moveInput.to.trim().toLowerCase() : '';
  const promotion =
    typeof moveInput.promotion === 'string' && moveInput.promotion
      ? moveInput.promotion.trim().toLowerCase()
      : undefined;
  if (from.length !== 2 || to.length !== 2) return null;
  return {
    from,
    to,
    promotion,
    uci: `${from}${to}${promotion || ''}`,
  };
}

/**
 * Create an interactive multi-move opening line runner.
 *
 * @param {{ opening: { id: string, side: 'white' | 'black' }, line: { id: string, startFen: string, steps: readonly any[] }, mode?: 'learn' | 'drill' | 'quiz' }} params
 */
export function createOpeningLineRunner({ opening, line, mode = 'drill' }) {
  if (!opening || !line || !line.startFen || !Array.isArray(line.steps)) {
    throw new Error('createOpeningLineRunner requires valid opening and line objects');
  }

  const normalizedMode = normalizeLineMode(mode);
  const board = createBoardController({ fen: line.startFen });
  const initialPreFen = line.startFen;
  const orientation = opening.side === 'black' ? 'black' : 'white';
  const steps = line.steps;
  const totalPlayerSteps = steps.filter((step) => step.actor === 'player').length;

  let stepCursor = 0;
  let completedPlayerSteps = 0;
  let lastMove = null;
  let hadBlunder = false;
  const movesPlayed = [];

  function autoPlayOpponentSteps() {
    const played = [];
    while (stepCursor < steps.length && steps[stepCursor].actor === 'opponent') {
      const oppStep = steps[stepCursor];
      const res = board.makeMove(oppStep.move);
      if (!res.ok) {
        throw new Error(
          `Illegal scripted opponent move "${oppStep.move}" in line "${line.id}" at step ${stepCursor}`
        );
      }
      const fenAfter = board.getFen();
      lastMove = { from: res.move.from, to: res.move.to };
      movesPlayed.push({
        actor: 'opponent',
        uci: res.move.uci,
        from: res.move.from,
        to: res.move.to,
      });
      played.push(
        Object.freeze({
          move: res.move.uci,
          from: res.move.from,
          to: res.move.to,
          fenAfter,
          isCapture: Boolean(res.isCapture),
        })
      );
      stepCursor += 1;
    }
    return played;
  }

  // Auto-play any leading opponent moves immediately so the player sees the threat/setup.
  const leadingOpponentSteps = Object.freeze(autoPlayOpponentSteps());

  function isCompleted() {
    return stepCursor >= steps.length;
  }

  function getCurrentStep() {
    if (isCompleted()) return null;
    const step = steps[stepCursor];
    return step && step.actor === 'player' ? step : null;
  }

  function getGuidedArrow(currentStep, completed) {
    if (normalizedMode !== 'learn' || completed || !currentStep) return null;
    const bestMove =
      Array.isArray(currentStep.bestMoves) && typeof currentStep.bestMoves[0] === 'string'
        ? currentStep.bestMoves[0]
        : '';
    if (bestMove.length < 4) return null;
    return Object.freeze({
      from: bestMove.slice(0, 2).toLowerCase(),
      to: bestMove.slice(2, 4).toLowerCase(),
      color: 'hint',
    });
  }

  function getState() {
    const completed = isCompleted();
    const currentStep = getCurrentStep();
    return Object.freeze({
      openingId: opening.id,
      lineId: line.id,
      mode: normalizedMode,
      guidedArrow: getGuidedArrow(currentStep, completed),
      initialPreFen,
      leadingOpponentSteps,
      fen: board.getFen(),
      orientation,
      lastMove: lastMove ? Object.freeze({ ...lastMove }) : null,
      currentPlayerStepIndex: completedPlayerSteps,
      totalPlayerSteps,
      currentStep,
      completed,
      hadBlunder,
      movesPlayed: Object.freeze(movesPlayed.map((m) => Object.freeze({ ...m }))),
    });
  }

  function getLegalMoves(square = null) {
    return board.getLegalMoves(square);
  }

  function getHintArrow() {
    const step = getCurrentStep();
    if (!step || !Array.isArray(step.bestMoves) || step.bestMoves.length === 0) return null;
    return parseUciArrow(step.bestMoves[0]);
  }

  function submitPlayerMove(moveInput) {
    if (isCompleted()) {
      return {
        ok: false,
        outcome: 'completed',
        mascotState: 'happy',
        completed: true,
        lastMove,
        explainKey: null,
        nextStep: null,
        state: getState(),
      };
    }

    const step = getCurrentStep();
    const parsed = normalizeMoveInput(moveInput);
    if (!step || !parsed) {
      return {
        ok: false,
        outcome: 'illegal',
        mascotState: 'idle',
        completed: false,
        lastMove,
        explainKey: null,
        nextStep: step,
        state: getState(),
      };
    }

    const legal = board.getLegalMoves(parsed.from);
    const matchedLegal = legal.find(
      (m) =>
        m.to === parsed.to &&
        (!m.isPromotion || (parsed.promotion || 'q') === m.promotion)
    );
    if (!matchedLegal) {
      return {
        ok: false,
        outcome: 'illegal',
        mascotState: 'idle',
        completed: false,
        lastMove,
        explainKey: null,
        nextStep: step,
        state: getState(),
      };
    }

    const uci = matchedLegal.uci;
    const bestMoves = (step.bestMoves || []).map((m) => m.toLowerCase());
    const safeAlts = (step.safeAlts || []).map((m) => m.toLowerCase());

    if (bestMoves.includes(uci)) {
      const moveRes = board.makeMove({
        from: matchedLegal.from,
        to: matchedLegal.to,
        promotion: matchedLegal.promotion,
      });
      const playerFenAfter = board.getFen();
      lastMove = { from: moveRes.move.from, to: moveRes.move.to };
      movesPlayed.push({
        actor: 'player',
        uci: moveRes.move.uci,
        from: moveRes.move.from,
        to: moveRes.move.to,
      });
      completedPlayerSteps += 1;
      stepCursor += 1;

      const opponentReplies = autoPlayOpponentSteps();
      const completed = isCompleted();

      return {
        ok: true,
        outcome: 'best',
        mascotState: 'happy',
        completed,
        lastMove: lastMove ? { ...lastMove } : null,
        playerMove: {
          from: moveRes.move.from,
          to: moveRes.move.to,
          fenAfter: playerFenAfter,
          isCapture: Boolean(moveRes.isCapture),
        },
        opponentReplies,
        isCheck: moveRes.isCheck,
        isCapture: moveRes.isCapture,
        isCheckmate: moveRes.isCheckmate,
        explainKey: step.explainBestKey,
        nextStep: getCurrentStep(),
        state: getState(),
      };
    }

    if (safeAlts.includes(uci)) {
      return {
        ok: true,
        outcome: 'good_alt',
        mascotState: 'thinking',
        completed: false,
        lastMove: lastMove ? { ...lastMove } : null,
        explainKey: step.hintKey,
        nextStep: step,
        state: getState(),
      };
    }

    hadBlunder = true;
    return {
      ok: true,
      outcome: 'blunder',
      mascotState: 'shocked',
      completed: false,
      lastMove: lastMove ? { ...lastMove } : null,
      playedMove: uci,
      hintArrow: parseUciArrow(bestMoves[0]),
      explainKey: step.explainBlunderKey,
      nextStep: step,
      state: getState(),
    };
  }

  return Object.freeze({
    getState,
    getLegalMoves,
    getHintArrow,
    submitPlayerMove,
  });
}

/**
 * Create a reactive store persisting mastered opening lines under
 * `chessnuts_opening_progress`.
 *
 * @param {{ storage?: Pick<Storage, 'getItem' | 'setItem'> | null }} [options]
 */
export function createOpeningProgressStore({ storage = undefined } = {}) {
  const resolvedStorage = storage === undefined ? getGlobalStorage() : storage;
  /** @type {Record<string, string[]>} */
  let masteredByOpening = {};
  /** @type {Record<string, string[]>} */
  let completedNodesByOpening = {};
  const listeners = new Set();

  function load() {
    if (!resolvedStorage || typeof resolvedStorage.getItem !== 'function') return;
    try {
      const raw = resolvedStorage.getItem(OPENING_PROGRESS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const cleanLines = {};
        const cleanNodes = {};
        if (parsed.nodes && typeof parsed.nodes === 'object' && !Array.isArray(parsed.nodes)) {
          for (const [openingId, nodeIds] of Object.entries(parsed.nodes)) {
            if (Array.isArray(nodeIds)) {
              cleanNodes[openingId] = Array.from(
                new Set(nodeIds.filter((id) => typeof id === 'string' && id.length > 0))
              );
            }
          }
        }
        for (const [openingId, lineIds] of Object.entries(parsed)) {
          if (openingId === 'nodes') continue;
          if (Array.isArray(lineIds)) {
            cleanLines[openingId] = Array.from(
              new Set(lineIds.filter((id) => typeof id === 'string' && id.length > 0))
            );
          }
        }
        masteredByOpening = cleanLines;
        completedNodesByOpening = cleanNodes;
      }
    } catch {
      masteredByOpening = {};
      completedNodesByOpening = {};
    }
  }

  function persist() {
    if (!resolvedStorage || typeof resolvedStorage.setItem !== 'function') return;
    try {
      resolvedStorage.setItem(
        OPENING_PROGRESS_STORAGE_KEY,
        JSON.stringify({
          ...masteredByOpening,
          nodes: completedNodesByOpening,
        })
      );
    } catch {
      // Ignore storage quota / privacy errors.
    }
  }

  function notify() {
    const snapshot = getSnapshot();
    for (const listener of Array.from(listeners)) {
      listener(snapshot);
    }
  }

  function getSnapshot() {
    const copy = {};
    for (const [k, v] of Object.entries(masteredByOpening)) {
      copy[k] = Object.freeze([...v]);
    }
    const nodesCopy = {};
    for (const [k, v] of Object.entries(completedNodesByOpening)) {
      nodesCopy[k] = Object.freeze([...v]);
    }
    copy.nodes = Object.freeze(nodesCopy);
    return Object.freeze(copy);
  }

  load();

  function markLineMastered(openingId, lineId) {
    if (typeof openingId !== 'string' || !openingId || typeof lineId !== 'string' || !lineId) {
      return false;
    }
    const existing = masteredByOpening[openingId] || [];
    if (existing.includes(lineId)) {
      return false;
    }
    masteredByOpening = {
      ...masteredByOpening,
      [openingId]: [...existing, lineId],
    };
    persist();
    notify();
    return true;
  }

  function isLineMastered(openingId, lineId) {
    const existing = masteredByOpening[openingId];
    return Array.isArray(existing) && existing.includes(lineId);
  }

  function markNodeCompleted(openingId, nodeId, { lineId = null, nodeType = null } = {}) {
    if (typeof openingId !== 'string' || !openingId || typeof nodeId !== 'string' || !nodeId) {
      return false;
    }
    let changed = false;
    const existingNodes = completedNodesByOpening[openingId] || [];
    if (!existingNodes.includes(nodeId)) {
      completedNodesByOpening = {
        ...completedNodesByOpening,
        [openingId]: [...existingNodes, nodeId],
      };
      changed = true;
    }
    if ((nodeType === 'drill' || nodeType === 'quiz') && typeof lineId === 'string' && lineId) {
      const existingLines = masteredByOpening[openingId] || [];
      if (!existingLines.includes(lineId)) {
        masteredByOpening = {
          ...masteredByOpening,
          [openingId]: [...existingLines, lineId],
        };
        changed = true;
      }
    }
    if (!changed) return false;
    persist();
    notify();
    return true;
  }

  function isNodeCompleted(openingId, nodeId) {
    const existing = completedNodesByOpening[openingId];
    return Array.isArray(existing) && existing.includes(nodeId);
  }

  function getCompletedNodes(openingId) {
    const existing = completedNodesByOpening[openingId];
    return Array.isArray(existing) ? [...existing] : [];
  }

  function getOpeningMastery(opening) {
    if (!opening || !Array.isArray(opening.lines)) {
      return { masteredCount: 0, totalCount: 0, percent: 0, masteredLineIds: [] };
    }
    const totalCount = opening.lines.length;
    const validLineIds = new Set(opening.lines.map((l) => l.id));
    const masteredLineIds = (masteredByOpening[opening.id] || []).filter((id) =>
      validLineIds.has(id)
    );
    const masteredCount = masteredLineIds.length;
    const percent = totalCount === 0 ? 0 : Math.round((masteredCount / totalCount) * 100);
    return {
      masteredCount,
      totalCount,
      percent,
      masteredLineIds,
    };
  }

  function getMasteryMap(openings = []) {
    const map = {};
    for (const opening of openings) {
      if (opening && opening.id) {
        map[opening.id] = getOpeningMastery(opening);
      }
    }
    return map;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function reset() {
    masteredByOpening = {};
    completedNodesByOpening = {};
    persist();
    notify();
  }

  return Object.freeze({
    markLineMastered,
    isLineMastered,
    markNodeCompleted,
    isNodeCompleted,
    getCompletedNodes,
    getOpeningMastery,
    getMasteryMap,
    getSnapshot,
    subscribe,
    reset,
  });
}

export const openingProgressStore = createOpeningProgressStore();

export default createOpeningLineRunner;
