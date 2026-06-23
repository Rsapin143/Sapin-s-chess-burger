/**
 * Shared Type Definitions for the Chess Adventure Mode app
 */

export type PieceType = "p" | "r" | "n" | "b" | "q" | "k";
export type PieceColor = "w" | "b";

export interface ChessPiece {
  id: string;
  type: PieceType;
  color: PieceColor;
  hasMoved?: boolean;
  isStunned?: boolean;          // Spell effect: cannot move next turn
  isAegisProtected?: boolean;   // Spell effect: immune to next capture
}

export interface Position {
  row: number; // 0 to 7
  col: number; // 0 to 7
}

export interface Move {
  from: Position;
  to: Position;
  piece: ChessPiece;
  capture?: ChessPiece;
  notation: string;
}

export interface Quest {
  id: string;
  name: string;
  description: string;
  objective: string;
  rewardDesc: string;
  rewardType: "spell" | "lore" | "skin";
  rewardId: string;
  completed: boolean;
  requirements?: string;
  storyIntro: string;
}

export interface Spell {
  id: string;
  name: string;
  description: string;
  cost: number; // Mana Cost
  icon: string; // Lucide icon name string
  targetType: "friendly" | "enemy" | "empty" | "any_piece";
  unlocked: boolean;
}

export interface LoreEntry {
  id: string;
  title: string;
  chapter: string;
  body: string;
  quote: string;
  date: string;
  unlocked: boolean;
}

export interface CosmeticSkin {
  id: string;
  name: string;
  description: string;
  previewColor: string;
  boardTheme: {
    lightSquare: string;
    darkSquare: string;
    border: string;
    activeSquare: string;
    selected: string;
    highlight: string;
    highlightTarget: string;
  };
  unlocked: boolean;
}

export interface GameStats {
  gold: number;
  mana: number;
  maxMana: number;
  totalGames: number;
  questsCompleted: number;
  voiceCommandsCount: number;
  spellsCastCount: number;
}
