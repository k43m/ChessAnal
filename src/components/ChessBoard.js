import { boardThemes, boardHighlights, cctTokens } from '../theme/theme.js';
import {
  createEl,
  defaultT,
  mountIfContainer,
  resolveAsset,
} from './domUtils.js';

const FILES = Object.freeze(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
const RANKS = Object.freeze(['8', '7', '6', '5', '4', '3', '2', '1']);
const PROMOTION_PIECES = Object.freeze(['q', 'r', 'b', 'n']);

const UNICODE_PIECES = Object.freeze({
  wK: '♔',
  wQ: '♕',
  wR: '♖',
  wB: '♗',
  wN: '♘',
  wP: '♙',
  bK: '♚',
  bQ: '♛',
  bR: '♜',
  bB: '♝',
  bN: '♞',
  bP: '♟',
});

const CCT_BADGE_ICONS = Object.freeze({
  check: '!',
  capture: '×',
  threat: '⚠',
});

const GLIDE_DURATION_MS = 240;
const BLUNDER_OUT_DURATION_MS = 200;
const BLUNDER_BACK_DURATION_MS = 240;
const GLIDE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

const CASTLING_ROOK_MOVES = Object.freeze({
  'e1-g1': Object.freeze({ king: 'wK', rook: 'wR', from: 'h1', to: 'f1' }),
  'e1-c1': Object.freeze({ king: 'wK', rook: 'wR', from: 'a1', to: 'd1' }),
  'e8-g8': Object.freeze({ king: 'bK', rook: 'bR', from: 'h8', to: 'f8' }),
  'e8-c8': Object.freeze({ king: 'bK', rook: 'bR', from: 'a8', to: 'd8' }),
});

function serializePiecesSignature(pieces) {
  if (!pieces || typeof pieces !== 'object') return '';
  return Object.keys(pieces)
    .sort()
    .map((sq) => `${sq}:${pieces[sq]}`)
    .join('|');
}

function getMoveKey(move) {
  if (!move || typeof move.from !== 'string' || typeof move.to !== 'string') return null;
  if (!move.from || !move.to || move.from === move.to) return null;
  return `${move.from}-${move.to}`;
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Parse a standard FEN piece placement string into a `{ [square]: 'wP' | 'bK' ... }` map.
 *
 * @param {string} fen
 * @returns {Record<string, string>}
 */
export function parseFenPieces(fen) {
  const pieces = {};
  if (typeof fen !== 'string' || !fen.trim()) return pieces;
  const placement = fen.trim().split(/\s+/)[0];
  const rows = placement.split('/');
  if (rows.length !== 8) return pieces;

  for (let r = 0; r < 8; r += 1) {
    let fileIdx = 0;
    const row = rows[r];
    for (let i = 0; i < row.length && fileIdx < 8; i += 1) {
      const ch = row[i];
      const emptyCount = Number(ch);
      if (Number.isInteger(emptyCount) && emptyCount >= 1 && emptyCount <= 8) {
        fileIdx += emptyCount;
      } else if (/[pnbrqkPNBRQK]/.test(ch)) {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        const type = ch.toUpperCase();
        const square = `${FILES[fileIdx]}${RANKS[r]}`;
        pieces[square] = `${color}${type}`;
        fileIdx += 1;
      }
    }
  }
  return pieces;
}

function normalizeCctCategory(cat) {
  if (cat === 'check' || cat === 'checks') return 'check';
  if (cat === 'capture' || cat === 'captures') return 'capture';
  if (cat === 'threat' || cat === 'threats') return 'threat';
  return null;
}

function squareToGridCoords(square, orientation) {
  if (typeof square !== 'string' || square.length !== 2) return null;
  const f = FILES.indexOf(square[0]);
  const r = RANKS.indexOf(square[1]);
  if (f === -1 || r === -1) return null;
  const col = orientation === 'black' ? 7 - f : f;
  const row = orientation === 'black' ? 7 - r : r;
  return { col, row };
}

function isPawnPromotionMove(pieceCode, toSquare) {
  if (!pieceCode || typeof toSquare !== 'string' || toSquare.length !== 2) return false;
  const color = pieceCode[0];
  const type = pieceCode[1];
  if (type !== 'P') return false;
  return (color === 'w' && toSquare[1] === '8') || (color === 'b' && toSquare[1] === '1');
}

/**
 * Create the unified interactive ChessBoard component (Spec 02).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {string} [options.fen]
 * @param {Record<string, string>} [options.pieces]
 * @param {'white' | 'black'} [options.orientation='white']
 * @param {'woodland' | 'oakWood' | 'tealClub'} [options.boardTheme='woodland']
 * @param {string | null} [options.selectedSquare=null]
 * @param {{ from: string, to: string } | null} [options.lastMove=null]
 * @param {Array<string | { square: string, isCapture?: boolean, isPromotion?: boolean }>} [options.legalTargets=[]]
 * @param {Array<{ from: string, to: string, type?: 'hint' | 'best' | 'blunder' | 'threat' }>} [options.arrows=[]]
 * @param {Array<{ square: string, category: 'check' | 'capture' | 'threat' | 'checks' | 'captures' | 'threats' }>} [options.cctBadges=[]]
 * @param {Array<{ square: string, type: 'best' | 'blunder' | 'brilliant' }>} [options.highlights=[]]
 * @param {boolean} [options.disabled=false]
 * @param {boolean} [options.allowFreeMove=false]
 * @param {string} [options.assetBasePath='./']
 * @param {Record<string, string>} [options.assets]
 * @param {(pieceCode: string) => string} [options.pieceAssetResolver]
 * @param {(move: { from: string, to: string, promotion: string | null }) => void} [options.onMove]
 * @param {(square: string | null) => void} [options.onSquareSelect]
 */
export function createChessBoard(options = {}) {
  const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    pieces: options.pieces
      ? { ...options.pieces }
      : parseFenPieces(options.fen ?? DEFAULT_FEN),
    orientation: options.orientation === 'black' ? 'black' : 'white',
    boardTheme: boardThemes[options.boardTheme] ? options.boardTheme : 'woodland',
    selectedSquare: options.selectedSquare ?? null,
    lastMove: options.lastMove ?? null,
    legalTargets: Array.isArray(options.legalTargets) ? options.legalTargets : [],
    arrows: Array.isArray(options.arrows) ? options.arrows : [],
    cctBadges: Array.isArray(options.cctBadges) ? options.cctBadges : [],
    highlights: Array.isArray(options.highlights) ? options.highlights : [],
    disabled: Boolean(options.disabled),
    allowFreeMove: Boolean(options.allowFreeMove),
    assetBasePath: options.assetBasePath ?? './',
    assets: options.assets ?? {},
    pieceAssetResolver:
      typeof options.pieceAssetResolver === 'function' ? options.pieceAssetResolver : null,
    onMove: typeof options.onMove === 'function' ? options.onMove : () => {},
    onSquareSelect: typeof options.onSquareSelect === 'function' ? options.onSquareSelect : () => {},
    pendingPromotion: null,
  };

  const squareNodes = new Map();
  const activeTimers = new Set();
  const activeAnimCleanups = new Set();

  let dragSession = null;
  let renderEpoch = 0;
  let lastPositionSignature = serializePiecesSignature(state.pieces);
  let lastAnimatedMoveKey = getMoveKey(state.lastMove);
  let lastDroppedMoveKey = null;

  const root = createEl('div', {
    className: 'cn-board',
    dataset: { boardTheme: state.boardTheme, orientation: state.orientation },
  });

  const frame = createEl('div', { className: 'cn-board__frame' });
  const stage = createEl('div', {
    className: 'cn-board__stage',
    attrs: { role: 'grid', 'aria-label': state.t('board.aria_label') },
  });

  const gridEl = createEl('div', { className: 'cn-board__grid' });
  const overlayLayer = createEl('div', {
    className: 'cn-board__overlay',
    attrs: { 'aria-hidden': 'true' },
  });
  const feedbackLayer = createEl('div', {
    className: 'cn-board__feedback-layer',
    attrs: { 'aria-hidden': 'true' },
  });
  const animLayer = createEl('div', {
    className: 'cn-board__anim-layer',
    attrs: { 'aria-hidden': 'true' },
  });
  const promoLayer = createEl('div', { className: 'cn-board__promo-layer' });

  stage.appendChild(gridEl);
  stage.appendChild(overlayLayer);
  stage.appendChild(feedbackLayer);
  stage.appendChild(animLayer);
  stage.appendChild(promoLayer);
  frame.appendChild(stage);
  root.appendChild(frame);

  function scheduleTimer(fn, delayMs) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, delayMs);
    activeTimers.add(id);
    return id;
  }

  function clearScheduledTimer(id) {
    if (id == null) return;
    clearTimeout(id);
    activeTimers.delete(id);
  }

  function cancelActiveAnimations() {
    for (const cleanup of [...activeAnimCleanups]) {
      cleanup();
    }
    activeAnimCleanups.clear();
    animLayer.replaceChildren();
  }

  function getSquareOverlayBox(square) {
    const sqNode = squareNodes.get(square);
    if (
      sqNode &&
      typeof stage.getBoundingClientRect === 'function' &&
      typeof sqNode.getBoundingClientRect === 'function'
    ) {
      const stageRect = stage.getBoundingClientRect();
      const sqRect = sqNode.getBoundingClientRect();
      if (stageRect && sqRect && stageRect.width > 0 && sqRect.width > 0) {
        return {
          x: `${sqRect.left - stageRect.left}px`,
          y: `${sqRect.top - stageRect.top}px`,
          width: `${sqRect.width}px`,
          height: `${sqRect.height}px`,
        };
      }
    }

    const coords = squareToGridCoords(square, state.orientation);
    if (!coords) return null;
    return {
      x: `${coords.col * 100}%`,
      y: `${coords.row * 100}%`,
      width: '12.5%',
      height: '12.5%',
    };
  }

  function createAnimClone(pieceCode, box) {
    return createEl(
      'div',
      {
        className: 'cn-board__anim-piece',
        style: {
          width: box.width,
          height: box.height,
          transform: `translate3d(${box.x}, ${box.y}, 0)`,
        },
      },
      [buildPieceGraphic(pieceCode)]
    );
  }

  function animatePieceGlides(moves) {
    if (!Array.isArray(moves) || !moves.length || prefersReducedMotion()) return;

    for (const move of moves) {
      const toNode = squareNodes.get(move.to);
      if (!toNode) continue;
      const destPieceEl = toNode.querySelector('.cn-board__piece');
      if (!destPieceEl) continue;

      const pieceCode = move.pieceCode ?? destPieceEl.dataset.piece ?? state.pieces[move.to];
      const fromBox = getSquareOverlayBox(move.from);
      const toBox = getSquareOverlayBox(move.to);
      if (!pieceCode || !fromBox || !toBox) continue;

      const clone = createAnimClone(pieceCode, toBox);
      if (typeof clone.animate !== 'function') {
        continue;
      }

      destPieceEl.style.visibility = 'hidden';
      animLayer.appendChild(clone);

      let settled = false;
      let safetyTimerId = null;
      let anim = null;

      const cleanup = () => {
        if (settled) return;
        settled = true;
        clearScheduledTimer(safetyTimerId);
        activeAnimCleanups.delete(cleanup);
        if (anim) {
          anim.onfinish = null;
          anim.oncancel = null;
          try {
            anim.cancel();
          } catch {
            // Ignore cancellation errors on finished animations.
          }
        }
        destPieceEl.style.visibility = '';
        clone.remove();
      };

      activeAnimCleanups.add(cleanup);

      anim = clone.animate(
        [
          { transform: `translate3d(${fromBox.x}, ${fromBox.y}, 0)` },
          { transform: `translate3d(${toBox.x}, ${toBox.y}, 0)` },
        ],
        {
          duration: GLIDE_DURATION_MS,
          easing: GLIDE_EASING,
          fill: 'forwards',
        }
      );

      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
      safetyTimerId = scheduleTimer(cleanup, GLIDE_DURATION_MS + 40);
    }
  }

  /**
   * Chess.com-style blunder bounce-back animation:
   * glides the piece from `fromSq` to `toSq` (200ms), stamps a coral `✕` badge,
   * holds for `holdMs` (default 650ms), then glides smoothly back to `fromSq` (240ms).
   *
   * @param {string} fromSq
   * @param {string} toSq
   * @param {{ holdMs?: number, onComplete?: () => void }} [opts]
   */
  function animateBlunderMove(fromSq, toSq, opts = {}) {
    const holdMs = Math.max(0, Number(opts.holdMs ?? 650) || 0);
    const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;

    cancelActiveAnimations();

    const fromNode = squareNodes.get(fromSq);
    const sourcePieceEl = fromNode ? fromNode.querySelector('.cn-board__piece') : null;
    const pieceCode = state.pieces[fromSq] ?? sourcePieceEl?.dataset.piece ?? null;
    const fromBox = getSquareOverlayBox(fromSq);
    const toBox = getSquareOverlayBox(toSq);

    if (!pieceCode || !sourcePieceEl || !fromBox || !toBox || prefersReducedMotion()) {
      if (onComplete) onComplete();
      return;
    }

    const clone = createAnimClone(pieceCode, fromBox);
    if (typeof clone.animate !== 'function') {
      if (onComplete) onComplete();
      return;
    }

    sourcePieceEl.style.visibility = 'hidden';
    animLayer.appendChild(clone);

    const badge = createEl('span', {
      className: 'cn-board__blunder-badge',
      attrs: { 'aria-hidden': 'true' },
      text: '✕',
    });

    let settled = false;
    let currentAnim = null;
    let phaseTimerId = null;
    let cancelCleanup = null;

    const cleanup = (invokeComplete = false) => {
      if (settled) return;
      settled = true;
      clearScheduledTimer(phaseTimerId);
      if (cancelCleanup) activeAnimCleanups.delete(cancelCleanup);
      if (currentAnim) {
        currentAnim.onfinish = null;
        currentAnim.oncancel = null;
        try {
          currentAnim.cancel();
        } catch {
          // Ignore cancellation errors on finished animations.
        }
        currentAnim = null;
      }
      sourcePieceEl.style.visibility = '';
      clone.remove();
      if (invokeComplete && onComplete) {
        onComplete();
      }
    };

    cancelCleanup = () => cleanup(false);
    activeAnimCleanups.add(cancelCleanup);

    const startReturnGlide = () => {
      if (settled) return;
      badge.remove();

      let returnDone = false;
      const finishReturn = () => {
        if (returnDone || settled) return;
        returnDone = true;
        cleanup(true);
      };

      currentAnim = clone.animate(
        [
          { transform: `translate3d(${toBox.x}, ${toBox.y}, 0)` },
          { transform: `translate3d(${fromBox.x}, ${fromBox.y}, 0)` },
        ],
        {
          duration: BLUNDER_BACK_DURATION_MS,
          easing: GLIDE_EASING,
          fill: 'forwards',
        }
      );
      currentAnim.onfinish = finishReturn;
      phaseTimerId = scheduleTimer(finishReturn, BLUNDER_BACK_DURATION_MS + 40);
    };

    let outDone = false;
    const onOutFinished = () => {
      if (outDone || settled) return;
      outDone = true;
      clearScheduledTimer(phaseTimerId);
      clone.appendChild(badge);
      phaseTimerId = scheduleTimer(startReturnGlide, holdMs);
    };

    currentAnim = clone.animate(
      [
        { transform: `translate3d(${fromBox.x}, ${fromBox.y}, 0)` },
        { transform: `translate3d(${toBox.x}, ${toBox.y}, 0)` },
      ],
      {
        duration: BLUNDER_OUT_DURATION_MS,
        easing: GLIDE_EASING,
        fill: 'forwards',
      }
    );
    currentAnim.onfinish = onOutFinished;
    phaseTimerId = scheduleTimer(onOutFinished, BLUNDER_OUT_DURATION_MS + 40);
  }

  function resolvePieceUrl(pieceCode) {
    if (state.pieceAssetResolver) {
      return state.pieceAssetResolver(pieceCode);
    }
    const filename = `pieces/wood/${pieceCode.toLowerCase()}.png`;
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  function buildPieceGraphic(pieceCode, extraClass = '') {
    const glyph = UNICODE_PIECES[pieceCode] ?? '';
    const colorClass = pieceCode[0] === 'w' ? 'is-white' : 'is-black';
    const wrap = createEl('span', {
      className: `cn-board__piece ${colorClass}${extraClass ? ` ${extraClass}` : ''}`,
      dataset: { piece: pieceCode },
    });

    const fallback = createEl('span', {
      className: 'cn-board__piece-glyph',
      text: glyph,
      attrs: { 'aria-hidden': 'true' },
    });
    fallback.hidden = true;

    const img = createEl('img', {
      className: 'cn-board__piece-img',
      src: resolvePieceUrl(pieceCode),
      alt: '',
      attrs: { draggable: 'false', decoding: 'async', 'aria-hidden': 'true' },
      on: {
        error: () => {
          img.hidden = true;
          fallback.hidden = false;
        },
      },
    });

    wrap.appendChild(img);
    wrap.appendChild(fallback);
    return wrap;
  }

  function getNormalizedLegalTargetsMap() {
    const map = new Map();
    for (const entry of state.legalTargets) {
      if (typeof entry === 'string') {
        map.set(entry, {
          square: entry,
          isCapture: Boolean(state.pieces[entry]),
          isPromotion: false,
        });
      } else if (entry && typeof entry.square === 'string') {
        map.set(entry.square, {
          square: entry.square,
          isCapture:
            entry.isCapture !== undefined ? Boolean(entry.isCapture) : Boolean(state.pieces[entry.square]),
          isPromotion: Boolean(entry.isPromotion),
        });
      }
    }
    return map;
  }

  function attemptMove(from, to) {
    if (state.disabled || !from || !to || from === to) return false;
    const legalMap = getNormalizedLegalTargetsMap();
    const targetInfo = legalMap.get(to);

    if (!targetInfo && !state.allowFreeMove) {
      return false;
    }

    const pieceCode = state.pieces[from];
    const needsPromotion =
      Boolean(targetInfo && targetInfo.isPromotion) || isPawnPromotionMove(pieceCode, to);

    if (needsPromotion && pieceCode) {
      openPromotion(from, to, pieceCode[0]);
      return true;
    }

    const epochBefore = renderEpoch;
    state.selectedSquare = null;
    state.onMove({ from, to, promotion: null });
    if (renderEpoch === epochBefore) {
      render();
    }
    return true;
  }

  function handleSquareClick(square) {
    if (state.disabled || state.pendingPromotion) return;

    if (state.selectedSquare && square !== state.selectedSquare) {
      const moved = attemptMove(state.selectedSquare, square);
      if (moved) return;
    }

    if (state.selectedSquare === square) {
      state.selectedSquare = null;
      state.onSquareSelect(null);
      render();
      return;
    }

    state.selectedSquare = square;
    state.onSquareSelect(square);
    render();
  }

  function resolveSquareAtPoint(clientX, clientY) {
    if (typeof gridEl.getBoundingClientRect !== 'function') return null;
    const rect = gridEl.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const col = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
    const file = state.orientation === 'black' ? FILES[7 - col] : FILES[col];
    const rank = state.orientation === 'black' ? RANKS[7 - row] : RANKS[row];
    return `${file}${rank}`;
  }

  function cleanupDragSession() {
    if (!dragSession) return;
    if (dragSession.ghostEl) {
      dragSession.ghostEl.remove();
    }
    if (dragSession.sourceNode) {
      dragSession.sourceNode.classList.remove('is-drag-source');
    }
    if (dragSession.hoveredNode) {
      dragSession.hoveredNode.classList.remove('is-drag-over');
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
    }
    dragSession = null;
  }

  function positionDragGhost(ghostEl, clientX, clientY) {
    // Offset slightly above finger/thumb so destination square remains visible on mobile
    ghostEl.style.left = `${clientX}px`;
    ghostEl.style.top = `${clientY - 34}px`;
  }

  function onWindowPointerMove(event) {
    if (!dragSession || event.pointerId !== dragSession.pointerId) return;
    const dx = event.clientX - dragSession.startX;
    const dy = event.clientY - dragSession.startY;

    if (!dragSession.active && Math.hypot(dx, dy) >= 6) {
      dragSession.active = true;
      const ghost = createEl('div', { className: 'cn-board__drag-ghost' }, [
        buildPieceGraphic(dragSession.pieceCode),
      ]);
      positionDragGhost(ghost, event.clientX, event.clientY);
      if (typeof document !== 'undefined' && document.body) {
        document.body.appendChild(ghost);
      }
      dragSession.ghostEl = ghost;
      if (dragSession.sourceNode) {
        dragSession.sourceNode.classList.add('is-drag-source');
      }
      if (state.selectedSquare !== dragSession.from) {
        state.selectedSquare = dragSession.from;
        state.onSquareSelect(dragSession.from);
        render();
        const refreshedSource = squareNodes.get(dragSession.from);
        if (refreshedSource) {
          dragSession.sourceNode = refreshedSource;
          refreshedSource.classList.add('is-drag-source');
        }
      }
    }

    if (dragSession.active && dragSession.ghostEl) {
      positionDragGhost(dragSession.ghostEl, event.clientX, event.clientY);
      const hoveredSq = resolveSquareAtPoint(event.clientX, event.clientY);
      if (hoveredSq !== dragSession.hoveredSquare) {
        if (dragSession.hoveredNode) {
          dragSession.hoveredNode.classList.remove('is-drag-over');
        }
        dragSession.hoveredSquare = hoveredSq;
        dragSession.hoveredNode = hoveredSq ? squareNodes.get(hoveredSq) ?? null : null;
        if (dragSession.hoveredNode) {
          dragSession.hoveredNode.classList.add('is-drag-over');
        }
      }
    }
  }

  function onWindowPointerUp(event) {
    if (!dragSession || event.pointerId !== dragSession.pointerId) return;
    const wasDragging = dragSession.active;
    const fromSquare = dragSession.from;
    const dropSquare = wasDragging ? resolveSquareAtPoint(event.clientX, event.clientY) : null;
    cleanupDragSession();

    if (wasDragging) {
      if (dropSquare && dropSquare !== fromSquare) {
        const dropKey = `${fromSquare}-${dropSquare}`;
        lastDroppedMoveKey = dropKey;
        const accepted = attemptMove(fromSquare, dropSquare);
        if (!accepted) {
          lastDroppedMoveKey = null;
        }
      }
      // Suppress synthetic click immediately following a real drag
      suppressNextClick = true;
      scheduleTimer(() => {
        suppressNextClick = false;
      }, 40);
    }
  }

  function onWindowPointerCancel() {
    cleanupDragSession();
  }

  let suppressNextClick = false;

  function handleSquarePointerDown(event, square) {
    if (state.disabled || state.pendingPromotion) return;
    if (event.button !== undefined && event.button !== 0) return;
    const pieceCode = state.pieces[square];
    if (!pieceCode) return;

    cleanupDragSession();
    dragSession = {
      pointerId: event.pointerId ?? 1,
      from: square,
      pieceCode,
      startX: event.clientX ?? 0,
      startY: event.clientY ?? 0,
      active: false,
      ghostEl: null,
      sourceNode: squareNodes.get(square) ?? null,
      hoveredSquare: null,
      hoveredNode: null,
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', onWindowPointerMove);
      window.addEventListener('pointerup', onWindowPointerUp);
      window.addEventListener('pointercancel', onWindowPointerCancel);
    }
  }

  function buildArrowOverlaySvg() {
    overlayLayer.replaceChildren();
    if (!state.arrows.length || typeof document.createElementNS !== 'function') return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'cn-board__arrows-svg');
    svg.setAttribute('viewBox', '0 0 800 800');
    svg.setAttribute('aria-hidden', 'true');

    const defs = document.createElementNS(svgNS, 'defs');
    const arrowColors = {
      hint: boardHighlights.hintArrow,
      best: boardHighlights.hintArrow,
      blunder: boardHighlights.blunderArrow,
      threat: cctTokens.threat.accent,
    };

    for (const [kind, color] of Object.entries(arrowColors)) {
      const marker = document.createElementNS(svgNS, 'marker');
      marker.setAttribute('id', `cn-arrow-head-${kind}`);
      marker.setAttribute('markerWidth', '4.5');
      marker.setAttribute('markerHeight', '4.5');
      marker.setAttribute('refX', '2.5');
      marker.setAttribute('refY', '2.25');
      marker.setAttribute('orient', 'auto');

      const poly = document.createElementNS(svgNS, 'polygon');
      poly.setAttribute('points', '0 0, 4.5 2.25, 0 4.5');
      poly.setAttribute('fill', color);
      marker.appendChild(poly);
      defs.appendChild(marker);
    }

    svg.appendChild(defs);

    state.arrows.forEach((arrow) => {
      if (!arrow || !arrow.from || !arrow.to) return;
      const fromCoords = squareToGridCoords(arrow.from, state.orientation);
      const toCoords = squareToGridCoords(arrow.to, state.orientation);
      if (!fromCoords || !toCoords) return;

      const x1 = fromCoords.col * 100 + 50;
      const y1 = fromCoords.row * 100 + 50;
      const x2Raw = toCoords.col * 100 + 50;
      const y2Raw = toCoords.row * 100 + 50;

      const dx = x2Raw - x1;
      const dy = y2Raw - y1;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;

      // Shorten endpoint slightly so the arrowhead sits cleanly on square center
      const shorten = 20;
      const x2 = x2Raw - (dx / len) * shorten;
      const y2 = y2Raw - (dy / len) * shorten;

      const kind = arrowColors[arrow.type] ? arrow.type : 'hint';
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('class', `cn-board__arrow is-${kind}`);
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      line.setAttribute('stroke', arrowColors[kind]);
      line.setAttribute('stroke-width', '14');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('marker-end', `url(#cn-arrow-head-${kind})`);
      svg.appendChild(line);
    });

    overlayLayer.appendChild(svg);
  }

  function renderPromotionPopover() {
    promoLayer.replaceChildren();
    if (!state.pendingPromotion) {
      promoLayer.classList.remove('is-open');
      return;
    }

    const { from, to, color } = state.pendingPromotion;
    const coords = squareToGridCoords(to, state.orientation);
    const col = coords ? coords.col : 4;
    const alignBottom = coords ? coords.row >= 4 : false;

    promoLayer.classList.add('is-open');

    const backdrop = createEl('div', {
      className: 'cn-board__promo-backdrop',
      on: { click: () => closePromotion() },
    });

    const title = createEl('div', {
      className: 'cn-board__promo-title',
      text: state.t('board.promote_prompt'),
    });

    const buttons = PROMOTION_PIECES.map((promoCode) => {
      const pieceCode = `${color}${promoCode.toUpperCase()}`;
      return createEl(
        'button',
        {
          type: 'button',
          className: 'cn-board__promo-btn',
          dataset: { promotion: promoCode },
          attrs: { 'aria-label': `${state.t('board.promote_prompt')} (${promoCode.toUpperCase()})` },
          on: {
            click: () => {
              const epochBefore = renderEpoch;
              state.pendingPromotion = null;
              state.selectedSquare = null;
              state.onMove({ from, to, promotion: promoCode });
              if (renderEpoch === epochBefore) {
                render();
              }
            },
          },
        },
        [buildPieceGraphic(pieceCode)]
      );
    });

    const popover = createEl(
      'div',
      {
        className: `cn-board__promo-popover${alignBottom ? ' is-bottom' : ''}`,
        style: { '--cn-promo-col': String(col) },
        attrs: { role: 'dialog', 'aria-label': state.t('board.promote_prompt') },
      },
      [title, createEl('div', { className: 'cn-board__promo-choices' }, buttons)]
    );

    promoLayer.appendChild(backdrop);
    promoLayer.appendChild(popover);
  }

  function applyThemeTokens() {
    const themeObj = boardThemes[state.boardTheme] ?? boardThemes.woodland;
    root.dataset.boardTheme = themeObj.id;
    root.dataset.orientation = state.orientation;
    root.style.setProperty('--cn-board-light', themeObj.lightSquare);
    root.style.setProperty('--cn-board-dark', themeObj.darkSquare);
    root.style.setProperty('--cn-board-frame', themeObj.frame);
    root.style.setProperty('--cn-board-coord-light', themeObj.coordOnLight);
    root.style.setProperty('--cn-board-coord-dark', themeObj.coordOnDark);
    root.style.setProperty('--cn-square-selected', boardHighlights.selectedSquare);
    root.style.setProperty('--cn-square-last-from', boardHighlights.lastMoveFrom);
    root.style.setProperty('--cn-square-last-to', boardHighlights.lastMoveTo);
    root.style.setProperty('--cn-square-legal-dot', boardHighlights.legalMoveDot);
    root.style.setProperty('--cn-square-legal-capture', boardHighlights.legalCaptureRing);
    root.style.setProperty('--cn-square-best', boardHighlights.bestMoveSquare);
    root.style.setProperty('--cn-square-blunder', boardHighlights.blunderSquare);
    root.style.setProperty('--cn-square-brilliant', boardHighlights.brilliantSquare);
  }

  function render() {
    renderEpoch += 1;
    applyThemeTokens();
    stage.setAttribute('aria-label', state.t('board.aria_label'));

    const legalMap = getNormalizedLegalTargetsMap();
    const cctMap = new Map();
    for (const badge of state.cctBadges) {
      if (!badge || typeof badge.square !== 'string') continue;
      const cat = normalizeCctCategory(badge.category);
      if (cat) cctMap.set(badge.square, cat);
    }

    const highlightMap = new Map();
    for (const hl of state.highlights) {
      if (hl && typeof hl.square === 'string' && hl.type) {
        highlightMap.set(hl.square, hl.type);
      }
    }

    gridEl.replaceChildren();
    squareNodes.clear();

    const orderedRanks = state.orientation === 'black' ? [...RANKS].reverse() : RANKS;
    const orderedFiles = state.orientation === 'black' ? [...FILES].reverse() : FILES;

    orderedRanks.forEach((rank, rowIdx) => {
      orderedFiles.forEach((file, colIdx) => {
        const square = `${file}${rank}`;
        const fileIdx = FILES.indexOf(file);
        const rankNum = Number(rank);
        const isLight = (fileIdx + rankNum) % 2 === 1;

        const classes = ['cn-board__square', isLight ? 'is-light' : 'is-dark'];
        if (state.selectedSquare === square) classes.push('is-selected');
        if (state.lastMove && state.lastMove.from === square) classes.push('is-last-from');
        if (state.lastMove && state.lastMove.to === square) classes.push('is-last-to');

        const hlType = highlightMap.get(square);
        if (hlType) classes.push(`is-hl-${hlType}`);

        const cctCat = cctMap.get(square);
        if (cctCat) classes.push(`is-cct-${cctCat}`);

        const targetInfo = legalMap.get(square);
        const pieceCode = state.pieces[square];

        const sqChildren = [];

        if (colIdx === 0) {
          sqChildren.push(
            createEl('span', {
              className: 'cn-board__coord is-rank',
              text: rank,
              attrs: { 'aria-hidden': 'true' },
            })
          );
        }

        if (rowIdx === 7) {
          sqChildren.push(
            createEl('span', {
              className: 'cn-board__coord is-file',
              text: file,
              attrs: { 'aria-hidden': 'true' },
            })
          );
        }

        if (pieceCode) {
          sqChildren.push(buildPieceGraphic(pieceCode));
        }

        if (targetInfo) {
          sqChildren.push(
            createEl('span', {
              className: targetInfo.isCapture ? 'cn-board__legal-capture' : 'cn-board__legal-dot',
              attrs: { 'aria-hidden': 'true' },
            })
          );
        }

        if (cctCat && cctTokens[cctCat]) {
          sqChildren.push(
            createEl('span', {
              className: `cn-board__cct-badge is-${cctCat}`,
              style: { '--cn-cct-badge-bg': cctTokens[cctCat].accent },
              text: CCT_BADGE_ICONS[cctCat],
              attrs: { 'aria-hidden': 'true' },
            })
          );
        }

        const sqBtn = createEl(
          'button',
          {
            type: 'button',
            className: classes.join(' '),
            dataset: { square },
            attrs: {
              role: 'gridcell',
              'aria-label': square,
              'aria-pressed': String(state.selectedSquare === square),
            },
            disabled: state.disabled,
            on: {
              pointerdown: (event) => handleSquarePointerDown(event, square),
              click: () => {
                if (suppressNextClick) return;
                handleSquareClick(square);
              },
            },
          },
          sqChildren
        );

        squareNodes.set(square, sqBtn);
        gridEl.appendChild(sqBtn);
      });
    });

    buildArrowOverlaySvg();
    renderPromotionPopover();
  }

  /**
   * Play blunder visual juice (220ms horizontal micro-shake + coral flash) on a square.
   *
   * @param {string} square
   */
  function triggerBlunderFeedback(square) {
    const node = squareNodes.get(square);
    if (!node) return;
    node.classList.remove('is-blunder-nudge');
    if (typeof node.offsetWidth === 'number') {
      void node.offsetWidth;
    }
    node.classList.add('is-blunder-nudge');
    scheduleTimer(() => {
      node.classList.remove('is-blunder-nudge');
    }, 320);
  }

  /**
   * Play brilliant visual juice (forest/teal shimmer + floating +N 🌰 pill) on a square.
   *
   * @param {string} square
   * @param {number} [nutsDelta=10]
   */
  function triggerBrilliantFeedback(square, nutsDelta = 10) {
    const node = squareNodes.get(square);
    if (node) {
      node.classList.remove('is-brilliant-shimmer');
      if (typeof node.offsetWidth === 'number') {
        void node.offsetWidth;
      }
      node.classList.add('is-brilliant-shimmer');
      scheduleTimer(() => {
        node.classList.remove('is-brilliant-shimmer');
      }, 540);
    }

    const coords = squareToGridCoords(square, state.orientation);
    if (coords && Number(nutsDelta) > 0) {
      const pill = createEl('span', {
        className: 'cn-board__float-nuts',
        style: {
          left: `${(coords.col + 0.5) * 12.5}%`,
          top: `${(coords.row + 0.2) * 12.5}%`,
        },
        text: `+${Math.trunc(Number(nutsDelta))} 🌰`,
      });
      feedbackLayer.appendChild(pill);
      scheduleTimer(() => {
        pill.remove();
      }, 560);
    }
  }

  function openPromotion(from, to, color = 'w') {
    state.pendingPromotion = { from, to, color: color === 'b' ? 'b' : 'w' };
    renderPromotionPopover();
  }

  function closePromotion() {
    if (!state.pendingPromotion) return;
    state.pendingPromotion = null;
    renderPromotionPopover();
  }

  function update(nextProps = {}) {
    const prevPositionSignature = lastPositionSignature;

    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.pieces && typeof nextProps.pieces === 'object') {
      state.pieces = { ...nextProps.pieces };
    } else if (typeof nextProps.fen === 'string') {
      state.pieces = parseFenPieces(nextProps.fen);
    }
    if (nextProps.orientation === 'white' || nextProps.orientation === 'black') {
      state.orientation = nextProps.orientation;
    }
    if (nextProps.boardTheme && boardThemes[nextProps.boardTheme]) {
      state.boardTheme = nextProps.boardTheme;
    }
    if (nextProps.selectedSquare !== undefined) state.selectedSquare = nextProps.selectedSquare;
    if (nextProps.lastMove !== undefined) state.lastMove = nextProps.lastMove;
    if (Array.isArray(nextProps.legalTargets)) state.legalTargets = nextProps.legalTargets;
    if (Array.isArray(nextProps.arrows)) state.arrows = nextProps.arrows;
    if (Array.isArray(nextProps.cctBadges)) state.cctBadges = nextProps.cctBadges;
    if (Array.isArray(nextProps.highlights)) state.highlights = nextProps.highlights;
    if (nextProps.disabled !== undefined) state.disabled = Boolean(nextProps.disabled);
    if (nextProps.allowFreeMove !== undefined) state.allowFreeMove = Boolean(nextProps.allowFreeMove);
    if (typeof nextProps.assetBasePath === 'string') state.assetBasePath = nextProps.assetBasePath;
    if (nextProps.assets && typeof nextProps.assets === 'object') state.assets = nextProps.assets;
    if (typeof nextProps.pieceAssetResolver === 'function') {
      state.pieceAssetResolver = nextProps.pieceAssetResolver;
    }
    if (typeof nextProps.onMove === 'function') state.onMove = nextProps.onMove;
    if (typeof nextProps.onSquareSelect === 'function') state.onSquareSelect = nextProps.onSquareSelect;

    const nextPositionSignature = serializePiecesSignature(state.pieces);
    const positionChanged = nextPositionSignature !== prevPositionSignature;
    lastPositionSignature = nextPositionSignature;

    const moveKey = getMoveKey(state.lastMove);
    const shouldAnimate =
      nextProps.animateLastMove !== false &&
      positionChanged &&
      Boolean(moveKey) &&
      moveKey !== lastAnimatedMoveKey &&
      moveKey !== lastDroppedMoveKey;

    if (!moveKey) {
      lastAnimatedMoveKey = null;
    } else if (positionChanged) {
      lastAnimatedMoveKey = moveKey;
    }

    if (positionChanged) {
      lastDroppedMoveKey = null;
    }

    cancelActiveAnimations();
    render();

    if (shouldAnimate && state.lastMove) {
      const slides = [
        {
          from: state.lastMove.from,
          to: state.lastMove.to,
          pieceCode: state.pieces[state.lastMove.to],
        },
      ];
      const castle = CASTLING_ROOK_MOVES[moveKey];
      if (
        castle &&
        state.pieces[state.lastMove.to] === castle.king &&
        state.pieces[castle.to] === castle.rook
      ) {
        slides.push({ from: castle.from, to: castle.to, pieceCode: castle.rook });
      }
      animatePieceGlides(slides);
    }
  }

  function destroy() {
    cleanupDragSession();
    cancelActiveAnimations();
    for (const id of activeTimers) {
      clearTimeout(id);
    }
    activeTimers.clear();
    squareNodes.clear();
    root.remove();
  }

  render();
  mountIfContainer(root, options.container);

  return {
    element: root,
    update,
    triggerBlunderFeedback,
    triggerBrilliantFeedback,
    animateBlunderMove,
    openPromotion,
    closePromotion,
    destroy,
  };
}

export const ChessBoard = createChessBoard;
export default createChessBoard;
