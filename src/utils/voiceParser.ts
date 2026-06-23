import { Position, ChessPiece } from "../types";
import { notationToPos, getAllLegalMoves, posToNotation } from "./chessEngine";

export interface VoiceAction {
  type: "move" | "spell" | "system" | "error";
  rawText: string;
  feedback: string;
  payload?: {
    from?: Position;
    to?: Position;
    fromNotation?: string;
    toNotation?: string;
    spellId?: string;
    actionName?: string;
  };
}

/**
 * Parses user draft text into a formal VoiceAction
 */
export function parseVoiceCommand(
  text: string,
  board: (ChessPiece | null)[][],
  activeColor: "w" | "b"
): VoiceAction {
  const t = text.toLowerCase().trim();

  // Basic system commands
  if (t.includes("reset") || t.includes("restart")) {
    return {
      type: "system",
      rawText: text,
      feedback: "Restarting chess match...",
      payload: { actionName: "reset" },
    };
  }

  if (t.includes("open lore") || t.includes("show lore") || t.includes("view lore") || t === "lore") {
    return {
      type: "system",
      rawText: text,
      feedback: "Opening ancient lore archives...",
      payload: { actionName: "lore" },
    };
  }

  if (t.includes("show quest") || t.includes("open adventure") || t.includes("adventure")) {
    return {
      type: "system",
      rawText: text,
      feedback: "Displaying quest logs...",
      payload: { actionName: "adventure" },
    };
  }

  if (t.includes("close") || t.includes("exit")) {
    return {
      type: "system",
      rawText: text,
      feedback: "Dismissing menu...",
      payload: { actionName: "close" },
    };
  }

  // Spell commands: "cast aegis", "cast tempest", "cast chrono", "cast transmute"
  if (t.includes("cast") || t.includes("spell")) {
    let spellId = "";
    let feedbackName = "";

    if (t.includes("tempest") || t.includes("gale") || t.includes("wind") || t.includes("swap")) {
      spellId = "spell_tempest";
      feedbackName = "Tempest Gale";
    } else if (t.includes("aegis") || t.includes("shield") || t.includes("protect")) {
      spellId = "spell_aegis";
      feedbackName = "Aegis Bastion";
    } else if (t.includes("transmute") || t.includes("alchemy") || t.includes("transform")) {
      spellId = "spell_transmute";
      feedbackName = "Alchemical Transmute";
    } else if (t.includes("chrono") || t.includes("shift") || t.includes("undo")) {
      spellId = "spell_chrono";
      feedbackName = "Chrono Shift";
    }

    if (spellId) {
      return {
        type: "spell",
        rawText: text,
        feedback: `Chanting spell: ${feedbackName}! Click target square.`,
        payload: { spellId },
      };
    }
  }

  // Regex 1: Coordinate to Coordinate, e.g. "e2 to e4", "e2 e4", "move e2 e4"
  // Look for any letter a-h followed by digit 1-8 twice in the string
  const coordRegex = /\b([a-h][1-8])\s*(?:to|2|takes)?\s*([a-h][1-8])\b/i;
  const coordMatch = t.match(coordRegex);

  if (coordMatch) {
    const fromNotation = coordMatch[1];
    const toNotation = coordMatch[2];
    const fromPos = notationToPos(fromNotation);
    const toPos = notationToPos(toNotation);

    if (fromPos && toPos) {
      return {
        type: "move",
        rawText: text,
        feedback: `Moving ${fromNotation.toUpperCase()} to ${toNotation.toUpperCase()}...`,
        payload: {
          from: fromPos,
          to: toPos,
          fromNotation,
          toNotation,
        },
      };
    }
  }

  // Regex 2: Piece algebraic notation e.g. "Knight to c3", "Rook to d1", "Pawn to e4"
  // We can find if standard pieces match the target tile.
  const pieceNames = {
    knight: "n",
    night: "n", // common homophone
    bishop: "b",
    rook: "r",
    queen: "q",
    king: "k",
    pawn: "p",
  };

  const pieceMatch = t.match(/\b(knight|night|bishop|rook|queen|king|pawn)\s*(?:to|2)?\s*([a-h][1-8])\b/i);
  if (pieceMatch) {
    const speechPieceName = pieceMatch[1] as keyof typeof pieceNames;
    const targetNot = pieceMatch[2];
    const targetPos = notationToPos(targetNot);
    const pieceLetter = pieceNames[speechPieceName];

    if (targetPos && pieceLetter) {
      // Find what friendly piece of this type can legal-move to targetPos
      const allLegal = getAllLegalMoves(board, activeColor);
      const candidates = allLegal.filter(
        (m) => m.pieceType === pieceLetter && m.to.row === targetPos.row && m.to.col === targetPos.col
      );

      if (candidates.length === 1) {
        const fromNot = posToNotation(candidates[0].from);
        return {
          type: "move",
          rawText: text,
          feedback: `Resolving speech: ${speechPieceName} on ${fromNot.toUpperCase()} to ${targetNot.toUpperCase()}`,
          payload: {
            from: candidates[0].from,
            to: targetPos,
            fromNotation: fromNot,
            toNotation: targetNot,
          },
        };
      } else if (candidates.length > 1) {
        return {
          type: "error",
          rawText: text,
          feedback: `Ambiguous move! ${candidates.length} ${speechPieceName}s can move to ${targetNot.toUpperCase()}. Try specify "move ${posToNotation(candidates[0].from)} to ${targetNot}".`,
        };
      } else {
        return {
          type: "error",
          rawText: text,
          feedback: `No ${speechPieceName} can legally move to ${targetNot.toUpperCase()}.`,
        };
      }
    }
  }

  // Shorthand simple tile click e.g. "select e2"
  const selectMatch = t.match(/\b(?:select|click|square)\s*([a-h][1-8])\b/i);
  if (selectMatch) {
    const not = selectMatch[1];
    const pos = notationToPos(not);
    if (pos) {
      return {
        type: "system",
        rawText: text,
        feedback: `Selecting square ${not.toUpperCase()}`,
        payload: { actionName: "select", from: pos, fromNotation: not },
      };
    }
  }

  return {
    type: "error",
    rawText: text,
    feedback: `Spoken: "${text}". Instruction not recognized. Try e.g., "e2 to e4", "Knight to c3" or "cast Aegis".`,
  };
}
