import { ChessPiece, Position, Move, PieceColor, PieceType } from "../types";

/**
 * Creates a unique ID for chess pieces
 */
export function generatePieceId(type: PieceType, color: PieceColor, index: number): string {
  return `${color}${type}${index}`;
}

/**
 * Initializes a standard chess board with White at rank 1,2 and Black at rank 7,8.
 */
export function getInitialBoard(): (ChessPiece | null)[][] {
  const board: (ChessPiece | null)[][] = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));

  const standardOrder: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];

  // Black major pieces (Row 0)
  for (let col = 0; col < 8; col++) {
    board[0][col] = {
      id: generatePieceId(standardOrder[col], "b", col),
      type: standardOrder[col],
      color: "b",
      hasMoved: false,
    };
  }

  // Black pawns (Row 1)
  for (let col = 0; col < 8; col++) {
    board[1][col] = {
      id: generatePieceId("p", "b", col),
      type: "p",
      color: "b",
      hasMoved: false,
    };
  }

  // White pawns (Row 6)
  for (let col = 0; col < 8; col++) {
    board[6][col] = {
      id: generatePieceId("p", "w", col),
      type: "p",
      color: "w",
      hasMoved: false,
    };
  }

  // White major pieces (Row 7)
  for (let col = 0; col < 8; col++) {
    board[7][col] = {
      id: generatePieceId(standardOrder[col], "w", col),
      type: standardOrder[col],
      color: "w",
      hasMoved: false,
    };
  }

  return board;
}

/**
 * Converts row/col to algebraic notation (e.g. 7,4 -> "e1")
 */
export function posToNotation(pos: Position): string {
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  return `${files[pos.col]}${ranks[pos.row]}`;
}

/**
 * Converts algebraic notation to indices (e.g. "e1" -> {row: 7, col: 4})
 */
export function notationToPos(not: string): Position | null {
  if (!not || not.length < 2) return null;
  const fileChar = not.charAt(0).toLowerCase();
  const rankChar = not.charAt(1);

  const col = fileChar.charCodeAt(0) - 97; // 'a' is 97
  const row = 8 - parseInt(rankChar, 10);

  if (col >= 0 && col < 8 && row >= 0 && row < 8) {
    return { row, col };
  }
  return null;
}

/**
 * Returns weather coordinates are inside bounds (0-7)
 */
export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

/**
 * Clone board state for simulation purposes
 */
export function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) =>
    row.map((item) => (item ? { ...item } : null))
  );
}

/**
 * Calculates raw (not considering checks) moves for a piece on the board
 */
export function getMovesForPiece(
  board: (ChessPiece | null)[][],
  pos: Position
): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  // If stunned, the piece cannot make any moves this turn
  if (piece.isStunned) {
    return [];
  }

  const moves: Position[] = [];
  const { row, col } = pos;
  const color = piece.color;
  const enemyColor = color === "w" ? "b" : "w";

  switch (piece.type) {
    case "p": {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;

      // Single step forward
      const nextRow = row + dir;
      if (inBounds(nextRow, col) && board[nextRow][col] === null) {
        moves.push({ row: nextRow, col });

        // Double step forward from baseline
        const doubleRow = row + 2 * dir;
        if (row === startRow && inBounds(doubleRow, col) && board[doubleRow][col] === null) {
          moves.push({ row: doubleRow, col });
        }
      }

      // Diagonal captures
      const diagCols = [col - 1, col + 1];
      for (const diagCol of diagCols) {
        if (inBounds(nextRow, diagCol)) {
          const target = board[nextRow][diagCol];
          if (target && target.color === enemyColor) {
            moves.push({ row: nextRow, col: diagCol });
          }
        }
      }
      break;
    }

    case "n": {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (const [rowOff, colOff] of offsets) {
        const targetRow = row + rowOff;
        const targetCol = col + colOff;
        if (inBounds(targetRow, targetCol)) {
          const target = board[targetRow][targetCol];
          if (!target || target.color === enemyColor) {
            moves.push({ row: targetRow, col: targetCol });
          }
        }
      }
      break;
    }

    case "b": {
      const dirs = [
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ];
      for (const [rDir, cDir] of dirs) {
        let r = row + rDir;
        let c = col + cDir;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === enemyColor) {
              moves.push({ row: r, col: c });
            }
            break; // Blocked
          }
          r += rDir;
          c += cDir;
        }
      }
      break;
    }

    case "r": {
      const dirs = [
        [-1, 0], [1, 0], [0, -1], [0, 1]
      ];
      for (const [rDir, cDir] of dirs) {
        let r = row + rDir;
        let c = col + cDir;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === enemyColor) {
              moves.push({ row: r, col: c });
            }
            break; // Blocked
          }
          r += rDir;
          c += cDir;
        }
      }
      break;
    }

    case "q": {
      // Queen is Rook + Bishop dirs
      const dirs = [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1]
      ];
      for (const [rDir, cDir] of dirs) {
        let r = row + rDir;
        let c = col + cDir;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === enemyColor) {
              moves.push({ row: r, col: c });
            }
            break; // Blocked
          }
          r += rDir;
          c += cDir;
        }
      }
      break;
    }

    case "k": {
      const dirs = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],          [0, 1],
        [1, -1],  [1, 0],  [1, 1]
      ];
      for (const [rDir, cDir] of dirs) {
        const r = row + rDir;
        const c = col + cDir;
        if (inBounds(r, c)) {
          const target = board[r][c];
          if (!target || target.color === enemyColor) {
            moves.push({ row: r, col: c });
          }
        }
      }
      break;
    }
  }

  return moves;
}

/**
 * Searches the board to find the King of the specified color
 */
export function findKing(board: (ChessPiece | null)[][], color: PieceColor): Position | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === "k" && piece.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

/**
 * Tests if the given color's King is under attack on the given board
 */
export function isKingInCheck(board: (ChessPiece | null)[][], color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;

  const enemyColor = color === "w" ? "b" : "w";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === enemyColor) {
        // Generate pseudo-legal attacks from this piece
        const moves = getMovesForPiece(board, { row: r, col: c });
        const canAttackKing = moves.some(
          (m) => m.row === kingPos.row && m.col === kingPos.col
        );
        if (canAttackKing) return true;
      }
    }
  }

  return false;
}

/**
 * Simulates a move and checks if it results in self-check
 */
export function wouldMoveCauseCheck(
  board: (ChessPiece | null)[][],
  from: Position,
  to: Position,
  color: PieceColor
): boolean {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[from.row][from.col];

  // Make move
  nextBoard[to.row][to.col] = piece;
  nextBoard[from.row][from.col] = null;

  return isKingInCheck(nextBoard, color);
}

/**
 * Computes strictly legal moves for a piece (takes castling and self-check into account)
 */
export function getStrictLegalMoves(
  board: (ChessPiece | null)[][],
  pos: Position
): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const rawMoves = getMovesForPiece(board, pos);
  const legalMoves = rawMoves.filter(
    (m) => !wouldMoveCauseCheck(board, pos, m, piece.color)
  );

  // Castling addition for King
  if (piece.type === "k" && !piece.hasMoved && !isKingInCheck(board, piece.color)) {
    const rIdx = piece.color === "w" ? 7 : 0;

    // Kingside castle
    const kr = board[rIdx][7];
    if (kr && kr.type === "r" && kr.color === piece.color && !kr.hasMoved) {
      if (board[rIdx][5] === null && board[rIdx][6] === null) {
        if (
          !wouldMoveCauseCheck(board, pos, { row: rIdx, col: 5 }, piece.color) &&
          !wouldMoveCauseCheck(board, pos, { row: rIdx, col: 6 }, piece.color)
        ) {
          legalMoves.push({ row: rIdx, col: 6 });
        }
      }
    }

    // Queenside castle
    const qr = board[rIdx][0];
    if (qr && qr.type === "r" && qr.color === piece.color && !qr.hasMoved) {
      if (board[rIdx][1] === null && board[rIdx][2] === null && board[rIdx][3] === null) {
        if (
          !wouldMoveCauseCheck(board, pos, { row: rIdx, col: 2 }, piece.color) &&
          !wouldMoveCauseCheck(board, pos, { row: rIdx, col: 3 }, piece.color)
        ) {
          legalMoves.push({ row: rIdx, col: 2 });
        }
      }
    }
  }

  return legalMoves;
}

/**
 * Compiles all strictly legal moves for a player's color
 */
export interface ComprehensiveMove {
  from: Position;
  to: Position;
  notation: string;
  pieceType: PieceType;
}

export function getAllLegalMoves(
  board: (ChessPiece | null)[][],
  color: PieceColor
): ComprehensiveMove[] {
  const list: ComprehensiveMove[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === color) {
        const subMoves = getStrictLegalMoves(board, { row: r, col: c });
        for (const target of subMoves) {
          const fromNot = posToNotation({ row: r, col: c });
          const toNot = posToNotation(target);
          list.push({
            from: { row: r, col: c },
            to: target,
            notation: `${fromNot}-${toNot}`,
            pieceType: piece.type,
          });
        }
      }
    }
  }

  return list;
}

/**
 * Verifies if a side has any legal moves left. If not, it's either checkmate or stalemate.
 */
export function checkGameState(
  board: (ChessPiece | null)[][],
  activeColor: PieceColor
): "active" | "checkmate" | "stalemate" {
  const moves = getAllLegalMoves(board, activeColor);
  if (moves.length > 0) return "active";

  const checked = isKingInCheck(board, activeColor);
  return checked ? "checkmate" : "stalemate";
}
