/**
 * ChessNuts Self-Contained Chess Rules & Board State Machine (Spec 02)
 *
 * Zero-dependency vanilla ESM chess engine compatible with modern browsers
 * and Node.js v20. Supports full FEN parsing/serialization, legal move
 * generation (pins, checks, castling, en passant, promotions), undo history,
 * tactical SVG arrow payloads, and move outcome -> mascot state mapping.
 */

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const FILES = Object.freeze(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
export const RANKS = Object.freeze(['8', '7', '6', '5', '4', '3', '2', '1']);
export const PROMOTION_PIECES = Object.freeze(['q', 'r', 'b', 'n']);

export const PIECE_VALUES = Object.freeze({
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
});

const KNIGHT_OFFSETS = Object.freeze([
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
]);

const KING_OFFSETS = Object.freeze([
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]);

const DIAGONAL_DIRS = Object.freeze([
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]);

const ORTHOGONAL_DIRS = Object.freeze([
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]);

const VALID_PIECE_TYPES = new Set(['p', 'n', 'b', 'r', 'q', 'k']);

/**
 * Return the opposite chess side (`'w'` <-> `'b'`).
 *
 * @param {'w' | 'b'} color
 * @returns {'w' | 'b'}
 */
export function oppositeColor(color) {
  return color === 'w' ? 'b' : 'w';
}

/**
 * Convert algebraic square (`'e4'`) into `{ row, col }` (`0..7`).
 * Returns `null` if invalid.
 *
 * @param {string} square
 * @returns {{ row: number, col: number } | null}
 */
export function squareToCoords(square) {
  if (typeof square !== 'string' || square.length !== 2) return null;
  const col = FILES.indexOf(square[0].toLowerCase());
  const row = RANKS.indexOf(square[1]);
  if (col === -1 || row === -1) return null;
  return { row, col };
}

/**
 * Convert `{ row, col }` (`0..7`) into algebraic square (`'e4'`).
 * Returns `null` if out of bounds.
 *
 * @param {number} row
 * @param {number} col
 * @returns {string | null}
 */
export function coordsToSquare(row, col) {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  return `${FILES[col]}${RANKS[row]}`;
}

function inBounds(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

/**
 * Deep-clone a parsed position object.
 *
 * @param {ReturnType<typeof parseFen>} pos
 */
export function clonePosition(pos) {
  return {
    board: pos.board.map((rank) => rank.map((cell) => (cell ? { ...cell } : null))),
    turn: pos.turn,
    castling: { ...pos.castling },
    enPassant: pos.enPassant,
    halfmoveClock: pos.halfmoveClock,
    fullmoveNumber: pos.fullmoveNumber,
  };
}

/**
 * Resolve either a FEN string or an already-parsed position object.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 */
function ensurePosition(positionOrFen) {
  if (typeof positionOrFen === 'string') {
    return parseFen(positionOrFen);
  }
  if (positionOrFen && Array.isArray(positionOrFen.board)) {
    return positionOrFen;
  }
  throw new Error('Expected a valid FEN string or parsed position object.');
}

/**
 * Parse a FEN string into a structured board position object.
 *
 * @param {string} fen
 */
export function parseFen(fen) {
  if (typeof fen !== 'string' || !fen.trim()) {
    throw new Error('FEN must be a non-empty string.');
  }

  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4 || parts.length > 6) {
    throw new Error(`Invalid FEN field count (${parts.length}): "${fen}"`);
  }

  const [placement, turnRaw, castlingRaw, epRaw, halfRaw = '0', fullRaw = '1'] = parts;
  const rankStrings = placement.split('/');
  if (rankStrings.length !== 8) {
    throw new Error(`Invalid FEN rank count (${rankStrings.length}): "${fen}"`);
  }

  const board = [];
  for (let row = 0; row < 8; row += 1) {
    const rankStr = rankStrings[row];
    const rankCells = [];
    for (const ch of rankStr) {
      if (ch >= '1' && ch <= '8') {
        const emptyCount = Number(ch);
        for (let i = 0; i < emptyCount; i += 1) {
          rankCells.push(null);
        }
      } else {
        const lower = ch.toLowerCase();
        if (!VALID_PIECE_TYPES.has(lower)) {
          throw new Error(`Invalid FEN piece character "${ch}" in "${fen}"`);
        }
        rankCells.push({
          type: lower,
          color: ch === lower ? 'b' : 'w',
        });
      }
    }
    if (rankCells.length !== 8) {
      throw new Error(`Invalid FEN rank width (${rankCells.length}) on row ${row}: "${fen}"`);
    }
    board.push(rankCells);
  }

  if (turnRaw !== 'w' && turnRaw !== 'b') {
    throw new Error(`Invalid FEN active color "${turnRaw}"`);
  }

  const castling = {
    K: castlingRaw.includes('K'),
    Q: castlingRaw.includes('Q'),
    k: castlingRaw.includes('k'),
    q: castlingRaw.includes('q'),
  };

  let enPassant = null;
  if (epRaw !== '-') {
    if (!squareToCoords(epRaw)) {
      throw new Error(`Invalid FEN en passant square "${epRaw}"`);
    }
    enPassant = epRaw.toLowerCase();
  }

  const halfmoveClock = Number.parseInt(halfRaw, 10);
  const fullmoveNumber = Number.parseInt(fullRaw, 10);

  return {
    board,
    turn: turnRaw,
    castling,
    enPassant,
    halfmoveClock: Number.isFinite(halfmoveClock) && halfmoveClock >= 0 ? halfmoveClock : 0,
    fullmoveNumber: Number.isFinite(fullmoveNumber) && fullmoveNumber >= 1 ? fullmoveNumber : 1,
  };
}

/**
 * Serialize a parsed position object back into a standard 6-field FEN string.
 *
 * @param {ReturnType<typeof parseFen>} pos
 * @returns {string}
 */
export function toFen(pos) {
  const rankParts = [];
  for (let row = 0; row < 8; row += 1) {
    let rankStr = '';
    let emptyRun = 0;
    for (let col = 0; col < 8; col += 1) {
      const piece = pos.board[row][col];
      if (!piece) {
        emptyRun += 1;
      } else {
        if (emptyRun > 0) {
          rankStr += String(emptyRun);
          emptyRun = 0;
        }
        rankStr += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (emptyRun > 0) {
      rankStr += String(emptyRun);
    }
    rankParts.push(rankStr);
  }

  let castlingStr = '';
  if (pos.castling.K) castlingStr += 'K';
  if (pos.castling.Q) castlingStr += 'Q';
  if (pos.castling.k) castlingStr += 'k';
  if (pos.castling.q) castlingStr += 'q';
  if (!castlingStr) castlingStr = '-';

  const epStr = pos.enPassant || '-';
  return `${rankParts.join('/')} ${pos.turn} ${castlingStr} ${epStr} ${pos.halfmoveClock} ${pos.fullmoveNumber}`;
}

/**
 * Get the piece located at an algebraic square (`'e4'`), or `null` if empty.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {string} square
 * @returns {{ type: string, color: 'w' | 'b' } | null}
 */
export function getPieceAt(positionOrFen, square) {
  const pos = ensurePosition(positionOrFen);
  const coords = squareToCoords(square);
  if (!coords) return null;
  const cell = pos.board[coords.row][coords.col];
  return cell ? { ...cell } : null;
}

/**
 * Find the algebraic square of the king for a given color, or `null` if absent.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {'w' | 'b'} color
 * @returns {string | null}
 */
export function findKingSquare(positionOrFen, color) {
  const pos = ensurePosition(positionOrFen);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cell = pos.board[row][col];
      if (cell && cell.color === color && cell.type === 'k') {
        return coordsToSquare(row, col);
      }
    }
  }
  return null;
}

/**
 * Return all pieces of `byColor` currently attacking `square`.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {string} square
 * @param {'w' | 'b'} byColor
 * @returns {Array<{ square: string, piece: { type: string, color: 'w' | 'b' } }>}
 */
export function getAttackersOfSquare(positionOrFen, square, byColor) {
  const pos = ensurePosition(positionOrFen);
  const coords = squareToCoords(square);
  if (!coords) return [];

  const { row, col } = coords;
  const attackers = [];

  // Pawn attacks: white pawns attack upward (row - 1), so an attacking white pawn sits at row + 1
  const pawnRow = byColor === 'w' ? row + 1 : row - 1;
  for (const dc of [-1, 1]) {
    const pc = col + dc;
    if (inBounds(pawnRow, pc)) {
      const cell = pos.board[pawnRow][pc];
      if (cell && cell.color === byColor && cell.type === 'p') {
        attackers.push({ square: coordsToSquare(pawnRow, pc), piece: { ...cell } });
      }
    }
  }

  // Knight attacks
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const cell = pos.board[nr][nc];
      if (cell && cell.color === byColor && cell.type === 'n') {
        attackers.push({ square: coordsToSquare(nr, nc), piece: { ...cell } });
      }
    }
  }

  // King attacks
  for (const [dr, dc] of KING_OFFSETS) {
    const kr = row + dr;
    const kc = col + dc;
    if (inBounds(kr, kc)) {
      const cell = pos.board[kr][kc];
      if (cell && cell.color === byColor && cell.type === 'k') {
        attackers.push({ square: coordsToSquare(kr, kc), piece: { ...cell } });
      }
    }
  }

  // Diagonal sliders (bishop / queen)
  for (const [dr, dc] of DIAGONAL_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const cell = pos.board[r][c];
      if (cell) {
        if (cell.color === byColor && (cell.type === 'b' || cell.type === 'q')) {
          attackers.push({ square: coordsToSquare(r, c), piece: { ...cell } });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Orthogonal sliders (rook / queen)
  for (const [dr, dc] of ORTHOGONAL_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const cell = pos.board[r][c];
      if (cell) {
        if (cell.color === byColor && (cell.type === 'r' || cell.type === 'q')) {
          attackers.push({ square: coordsToSquare(r, c), piece: { ...cell } });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return attackers;
}

/**
 * Determine whether `square` is attacked by any piece of `byColor`.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {string} square
 * @param {'w' | 'b'} byColor
 * @returns {boolean}
 */
export function isSquareAttacked(positionOrFen, square, byColor) {
  return getAttackersOfSquare(positionOrFen, square, byColor).length > 0;
}

/**
 * Check whether the specified side (defaults to active turn) is currently in check.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {'w' | 'b'} [color]
 * @returns {boolean}
 */
export function isInCheck(positionOrFen, color) {
  const pos = ensurePosition(positionOrFen);
  const side = color || pos.turn;
  const kingSq = findKingSquare(pos, side);
  if (!kingSq) return false;
  return isSquareAttacked(pos, kingSq, oppositeColor(side));
}

/**
 * Apply a move descriptor to a parsed position and return the next cloned position.
 *
 * @param {ReturnType<typeof parseFen>} position
 * @param {object} move
 */
export function applyMoveToPosition(position, move) {
  const next = clonePosition(position);
  const fromCoords = squareToCoords(move.from);
  const toCoords = squareToCoords(move.to);
  const movingPiece = next.board[fromCoords.row][fromCoords.col];

  next.board[fromCoords.row][fromCoords.col] = null;

  // En passant capture removes the opponent pawn adjacent to the moving pawn
  if (move.isEnPassant) {
    next.board[fromCoords.row][toCoords.col] = null;
  }

  // Place moving (or promoted) piece
  next.board[toCoords.row][toCoords.col] = {
    type: move.promotion || movingPiece.type,
    color: movingPiece.color,
  };

  // Castling relocates the corresponding rook
  if (move.isCastle === 'K') {
    next.board[7][5] = next.board[7][7];
    next.board[7][7] = null;
  } else if (move.isCastle === 'Q') {
    next.board[7][3] = next.board[7][0];
    next.board[7][0] = null;
  } else if (move.isCastle === 'k') {
    next.board[0][5] = next.board[0][7];
    next.board[0][7] = null;
  } else if (move.isCastle === 'q') {
    next.board[0][3] = next.board[0][0];
    next.board[0][0] = null;
  }

  // Update castling rights when kings/rooks move or corner rooks are captured
  if (movingPiece.type === 'k') {
    if (movingPiece.color === 'w') {
      next.castling.K = false;
      next.castling.Q = false;
    } else {
      next.castling.k = false;
      next.castling.q = false;
    }
  }
  if (move.from === 'a1' || move.to === 'a1') next.castling.Q = false;
  if (move.from === 'h1' || move.to === 'h1') next.castling.K = false;
  if (move.from === 'a8' || move.to === 'a8') next.castling.q = false;
  if (move.from === 'h8' || move.to === 'h8') next.castling.k = false;

  // Update en passant square on pawn double push
  if (movingPiece.type === 'p' && Math.abs(toCoords.row - fromCoords.row) === 2) {
    const midRow = (fromCoords.row + toCoords.row) / 2;
    next.enPassant = coordsToSquare(midRow, fromCoords.col);
  } else {
    next.enPassant = null;
  }

  // Update clocks and active turn
  if (movingPiece.type === 'p' || move.isCapture) {
    next.halfmoveClock = 0;
  } else {
    next.halfmoveClock += 1;
  }

  if (movingPiece.color === 'b') {
    next.fullmoveNumber += 1;
  }

  next.turn = oppositeColor(movingPiece.color);
  return next;
}

/**
 * Generate pseudo-legal moves for a single piece at `(row, col)`.
 */
function generatePseudoMovesForPiece(pos, row, col) {
  const piece = pos.board[row][col];
  if (!piece) return [];

  const from = coordsToSquare(row, col);
  const { type, color } = piece;
  const enemy = oppositeColor(color);
  const moves = [];

  const pushMove = (toRow, toCol, extra = {}) => {
    const to = coordsToSquare(toRow, toCol);
    const target = pos.board[toRow][toCol];
    const isEnPassant = Boolean(extra.isEnPassant);
    const captured = isEnPassant ? 'p' : target ? target.type : null;
    const isCapture = Boolean(captured);
    const promotion = extra.promotion || null;
    moves.push({
      from,
      to,
      piece: type,
      color,
      captured,
      promotion,
      isCapture,
      isEnPassant,
      isCastle: extra.isCastle || null,
      isPromotion: Boolean(promotion),
      uci: `${from}${to}${promotion || ''}`,
    });
  };

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    // Single forward push
    const oneStepRow = row + dir;
    if (inBounds(oneStepRow, col) && !pos.board[oneStepRow][col]) {
      if (oneStepRow === promoRow) {
        for (const promo of PROMOTION_PIECES) {
          pushMove(oneStepRow, col, { promotion: promo });
        }
      } else {
        pushMove(oneStepRow, col);
        // Double forward push from starting rank
        const twoStepRow = row + dir * 2;
        if (row === startRow && inBounds(twoStepRow, col) && !pos.board[twoStepRow][col]) {
          pushMove(twoStepRow, col);
        }
      }
    }

    // Diagonal captures & en passant
    for (const dc of [-1, 1]) {
      const capCol = col + dc;
      if (!inBounds(oneStepRow, capCol)) continue;
      const target = pos.board[oneStepRow][capCol];
      const destSq = coordsToSquare(oneStepRow, capCol);

      if (target && target.color === enemy) {
        if (oneStepRow === promoRow) {
          for (const promo of PROMOTION_PIECES) {
            pushMove(oneStepRow, capCol, { promotion: promo });
          }
        } else {
          pushMove(oneStepRow, capCol);
        }
      } else if (pos.enPassant && destSq === pos.enPassant) {
        const epPawn = pos.board[row][capCol];
        if (epPawn && epPawn.color === enemy && epPawn.type === 'p') {
          pushMove(oneStepRow, capCol, { isEnPassant: true });
        }
      }
    }
    return moves;
  }

  if (type === 'n') {
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const target = pos.board[nr][nc];
      if (!target || target.color === enemy) {
        pushMove(nr, nc);
      }
    }
    return moves;
  }

  if (type === 'b' || type === 'r' || type === 'q') {
    const dirs =
      type === 'b'
        ? DIAGONAL_DIRS
        : type === 'r'
          ? ORTHOGONAL_DIRS
          : [...DIAGONAL_DIRS, ...ORTHOGONAL_DIRS];

    for (const [dr, dc] of dirs) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const target = pos.board[r][c];
        if (!target) {
          pushMove(r, c);
        } else {
          if (target.color === enemy) {
            pushMove(r, c);
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  if (type === 'k') {
    for (const [dr, dc] of KING_OFFSETS) {
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const target = pos.board[nr][nc];
      if (!target || target.color === enemy) {
        pushMove(nr, nc);
      }
    }

    // Castling (requires king not in check, clear path, intact rook, and safe transit squares)
    if (color === 'w' && row === 7 && col === 4 && !isSquareAttacked(pos, 'e1', 'b')) {
      if (
        pos.castling.K &&
        !pos.board[7][5] &&
        !pos.board[7][6] &&
        pos.board[7][7]?.color === 'w' &&
        pos.board[7][7]?.type === 'r' &&
        !isSquareAttacked(pos, 'f1', 'b') &&
        !isSquareAttacked(pos, 'g1', 'b')
      ) {
        pushMove(7, 6, { isCastle: 'K' });
      }
      if (
        pos.castling.Q &&
        !pos.board[7][3] &&
        !pos.board[7][2] &&
        !pos.board[7][1] &&
        pos.board[7][0]?.color === 'w' &&
        pos.board[7][0]?.type === 'r' &&
        !isSquareAttacked(pos, 'd1', 'b') &&
        !isSquareAttacked(pos, 'c1', 'b')
      ) {
        pushMove(7, 2, { isCastle: 'Q' });
      }
    } else if (color === 'b' && row === 0 && col === 4 && !isSquareAttacked(pos, 'e8', 'w')) {
      if (
        pos.castling.k &&
        !pos.board[0][5] &&
        !pos.board[0][6] &&
        pos.board[0][7]?.color === 'b' &&
        pos.board[0][7]?.type === 'r' &&
        !isSquareAttacked(pos, 'f8', 'w') &&
        !isSquareAttacked(pos, 'g8', 'w')
      ) {
        pushMove(0, 6, { isCastle: 'k' });
      }
      if (
        pos.castling.q &&
        !pos.board[0][3] &&
        !pos.board[0][2] &&
        !pos.board[0][1] &&
        pos.board[0][0]?.color === 'b' &&
        pos.board[0][0]?.type === 'r' &&
        !isSquareAttacked(pos, 'd8', 'w') &&
        !isSquareAttacked(pos, 'c8', 'w')
      ) {
        pushMove(0, 2, { isCastle: 'q' });
      }
    }
  }

  return moves;
}

/**
 * Generate all strictly legal moves for a position (or for a specific square).
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @param {{ square?: string, color?: 'w' | 'b' }} [options]
 */
export function generateLegalMoves(positionOrFen, { square = null, color = null } = {}) {
  const pos = ensurePosition(positionOrFen);
  const side = color || pos.turn;
  const enemy = oppositeColor(side);
  const legalMoves = [];

  if (square) {
    const coords = squareToCoords(square);
    if (!coords) return [];
    const cell = pos.board[coords.row][coords.col];
    if (!cell || cell.color !== side) return [];
    const pseudo = generatePseudoMovesForPiece(pos, coords.row, coords.col);
    for (const move of pseudo) {
      const nextPos = applyMoveToPosition(pos, move);
      const kingSq = findKingSquare(nextPos, side);
      if (!kingSq || !isSquareAttacked(nextPos, kingSq, enemy)) {
        legalMoves.push(move);
      }
    }
    return legalMoves;
  }

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cell = pos.board[row][col];
      if (!cell || cell.color !== side) continue;
      const pseudo = generatePseudoMovesForPiece(pos, row, col);
      for (const move of pseudo) {
        const nextPos = applyMoveToPosition(pos, move);
        const kingSq = findKingSquare(nextPos, side);
        if (!kingSq || !isSquareAttacked(nextPos, kingSq, enemy)) {
          legalMoves.push(move);
        }
      }
    }
  }

  return legalMoves;
}

/**
 * Return `true` when the side to move has no legal moves and is in check.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @returns {boolean}
 */
export function isCheckmate(positionOrFen) {
  const pos = ensurePosition(positionOrFen);
  return isInCheck(pos, pos.turn) && generateLegalMoves(pos).length === 0;
}

/**
 * Return `true` when the side to move has no legal moves and is not in check.
 *
 * @param {string | ReturnType<typeof parseFen>} positionOrFen
 * @returns {boolean}
 */
export function isStalemate(positionOrFen) {
  const pos = ensurePosition(positionOrFen);
  return !isInCheck(pos, pos.turn) && generateLegalMoves(pos).length === 0;
}

/**
 * Map a move or drill outcome to one of the 4 Coach Squirrel mascot states
 * (`happy`, `shocked`, `thinking`, `idle`) aligned with `src/theme/theme.js`.
 *
 * @param {string | { classification?: string, isCheckmate?: boolean, ok?: boolean }} outcome
 * @returns {'happy' | 'shocked' | 'thinking' | 'idle'}
 */
export function classifyMoveOutcome(outcome) {
  if (outcome && typeof outcome === 'object') {
    if (outcome.ok === false) return 'shocked';
    if (outcome.isCheckmate) return 'happy';
    if (typeof outcome.classification === 'string') {
      return classifyMoveOutcome(outcome.classification);
    }
    return 'idle';
  }

  const normalized = typeof outcome === 'string' ? outcome.trim().toLowerCase() : '';
  if (
    normalized === 'brilliant' ||
    normalized === 'best' ||
    normalized === 'great' ||
    normalized === 'good' ||
    normalized === 'checkmate' ||
    normalized === 'solved' ||
    normalized === 'hit'
  ) {
    return 'happy';
  }

  if (
    normalized === 'blunder' ||
    normalized === 'mistake' ||
    normalized === 'miss' ||
    normalized === 'timeout' ||
    normalized === 'illegal'
  ) {
    return 'shocked';
  }

  if (
    normalized === 'good_alt' ||
    normalized === 'hint' ||
    normalized === 'thinking' ||
    normalized === 'scanning'
  ) {
    return 'thinking';
  }

  return 'idle';
}

/**
 * Normalize an arrow payload for the chessboard SVG tactical overlay layer.
 *
 * @param {{ from: string, to: string, kind?: string, color?: string }} arrow
 */
function normalizeArrow(arrow) {
  if (!arrow || typeof arrow !== 'object') return null;
  const from = typeof arrow.from === 'string' ? arrow.from.toLowerCase() : '';
  const to = typeof arrow.to === 'string' ? arrow.to.toLowerCase() : '';
  if (!squareToCoords(from) || !squareToCoords(to)) return null;
  const kind =
    arrow.kind === 'blunder' || arrow.kind === 'best' || arrow.kind === 'threat'
      ? arrow.kind
      : 'hint';
  return Object.freeze({
    from,
    to,
    kind,
    ...(typeof arrow.color === 'string' ? { color: arrow.color } : {}),
  });
}

/**
 * Parse either a move object `{ from, to, promotion }` or UCI string `'e2e4'` / `'e7e8q'`.
 *
 * @param {string | { from: string, to: string, promotion?: string }} input
 */
function parseMoveInput(input) {
  if (typeof input === 'string') {
    const trimmed = input.trim().toLowerCase();
    if (trimmed.length < 4 || trimmed.length > 5) return null;
    return {
      from: trimmed.slice(0, 2),
      to: trimmed.slice(2, 4),
      promotion: trimmed.length === 5 ? trimmed[4] : undefined,
    };
  }
  if (input && typeof input === 'object') {
    const from = typeof input.from === 'string' ? input.from.trim().toLowerCase() : '';
    const to = typeof input.to === 'string' ? input.to.trim().toLowerCase() : '';
    const promotion =
      typeof input.promotion === 'string' && input.promotion.trim()
        ? input.promotion.trim().toLowerCase()
        : undefined;
    if (!from || !to) return null;
    return { from, to, promotion };
  }
  return null;
}

/**
 * Create a reactive chessboard controller managing position state, legal moves,
 * promotions, undo stack, and tactical SVG arrow overlays.
 *
 * @param {{ fen?: string }} [options]
 */
export function createBoardController({ fen = INITIAL_FEN } = {}) {
  let position = parseFen(fen);
  let history = [];
  let lastMove = null;
  let arrows = [];

  /** @type {Set<(state: ReturnType<typeof getState>) => void>} */
  const listeners = new Set();

  function getState() {
    const inCheckNow = isInCheck(position, position.turn);
    const legalCount = generateLegalMoves(position).length;
    return Object.freeze({
      fen: toFen(position),
      turn: position.turn,
      inCheck: inCheckNow,
      isCheckmate: inCheckNow && legalCount === 0,
      isStalemate: !inCheckNow && legalCount === 0,
      lastMove: lastMove ? Object.freeze({ ...lastMove }) : null,
      arrows: Object.freeze(arrows.map((a) => Object.freeze({ ...a }))),
      canUndo: history.length > 0,
      moveCount: history.length,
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

  function loadFen(nextFen) {
    position = parseFen(nextFen);
    history = [];
    lastMove = null;
    arrows = [];
    return notify();
  }

  function getFen() {
    return toFen(position);
  }

  function getTurn() {
    return position.turn;
  }

  function getPiece(square) {
    return getPieceAt(position, square);
  }

  function getBoard() {
    return position.board.map((rank) => rank.map((cell) => (cell ? { ...cell } : null)));
  }

  function getLegalMoves(square = null) {
    return generateLegalMoves(position, { square });
  }

  function isPromotionMove(from, to) {
    if (typeof from !== 'string' || typeof to !== 'string') return false;
    const fromSq = from.trim().toLowerCase();
    const toSq = to.trim().toLowerCase();
    return generateLegalMoves(position, { square: fromSq }).some(
      (move) => move.to === toSq && move.isPromotion
    );
  }

  function makeMove(input) {
    const parsed = parseMoveInput(input);
    if (!parsed) {
      return {
        ok: false,
        reason: 'invalid_input',
        move: null,
        fen: getFen(),
        isCheck: isInCheck(position, position.turn),
        isCheckmate: false,
        isStalemate: false,
        isCapture: false,
        isPromotion: false,
      };
    }

    const candidates = generateLegalMoves(position, { square: parsed.from }).filter(
      (move) => move.to === parsed.to
    );

    if (candidates.length === 0) {
      return {
        ok: false,
        reason: 'illegal_move',
        move: null,
        fen: getFen(),
        isCheck: isInCheck(position, position.turn),
        isCheckmate: false,
        isStalemate: false,
        isCapture: false,
        isPromotion: false,
      };
    }

    let chosen = null;
    if (candidates[0].isPromotion) {
      const requestedPromo = parsed.promotion || 'q';
      if (!PROMOTION_PIECES.includes(requestedPromo)) {
        return {
          ok: false,
          reason: 'invalid_promotion',
          move: null,
          fen: getFen(),
          isCheck: isInCheck(position, position.turn),
          isCheckmate: false,
          isStalemate: false,
          isCapture: false,
          isPromotion: false,
        };
      }
      chosen = candidates.find((m) => m.promotion === requestedPromo) || null;
    } else {
      chosen = candidates[0];
    }

    if (!chosen) {
      return {
        ok: false,
        reason: 'illegal_move',
        move: null,
        fen: getFen(),
        isCheck: isInCheck(position, position.turn),
        isCheckmate: false,
        isStalemate: false,
        isCapture: false,
        isPromotion: false,
      };
    }

    history.push({
      position: clonePosition(position),
      lastMove: lastMove ? { ...lastMove } : null,
      arrows: [...arrows],
    });

    position = applyMoveToPosition(position, chosen);
    lastMove = { ...chosen };
    arrows = [];

    const checkNow = isInCheck(position, position.turn);
    const nextLegal = generateLegalMoves(position);
    const mateNow = checkNow && nextLegal.length === 0;
    const stalemateNow = !checkNow && nextLegal.length === 0;
    const nextFen = toFen(position);

    notify();

    return {
      ok: true,
      move: Object.freeze({ ...chosen }),
      fen: nextFen,
      isCheck: checkNow,
      isCheckmate: mateNow,
      isStalemate: stalemateNow,
      isCapture: chosen.isCapture,
      isPromotion: chosen.isPromotion,
    };
  }

  function undo() {
    if (history.length === 0) {
      return { ok: false, fen: getFen() };
    }
    const previous = history.pop();
    position = previous.position;
    lastMove = previous.lastMove;
    arrows = previous.arrows;
    notify();
    return { ok: true, fen: getFen() };
  }

  function reset() {
    return loadFen(INITIAL_FEN);
  }

  function setArrows(nextArrows = []) {
    arrows = Array.isArray(nextArrows)
      ? nextArrows.map(normalizeArrow).filter(Boolean)
      : [];
    return notify();
  }

  function getArrows() {
    return Object.freeze(arrows.map((a) => Object.freeze({ ...a })));
  }

  function clearArrows() {
    if (arrows.length === 0) return getState();
    arrows = [];
    return notify();
  }

  return Object.freeze({
    loadFen,
    getFen,
    getTurn,
    getPiece,
    getBoard,
    getLegalMoves,
    isPromotionMove,
    makeMove,
    undo,
    reset,
    setArrows,
    getArrows,
    clearArrows,
    getState,
    subscribe,
  });
}

export default createBoardController;
