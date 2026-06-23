import React, { useState, useEffect, useRef } from "react";
import {
  Crown,
  Sword,
  Flame,
  Shield,
  ShieldAlert,
  Sparkles,
  Wind,
  RotateCcw,
  Zap,
  Volume2,
  Mic,
  MicOff,
  BookOpen,
  Palette,
  Coins,
  Scroll,
  Trophy,
  Play,
  Square,
  HelpCircle,
  Activity,
  User,
  BrainCircuit,
  MessageSquare,
  Info,
  CheckCircle,
  Clock,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import {
  ChessPiece,
  Position,
  Move,
  Quest,
  Spell,
  LoreEntry,
  CosmeticSkin,
  GameStats,
} from "./types";
import {
  getInitialBoard,
  getStrictLegalMoves,
  posToNotation,
  isKingInCheck,
  cloneBoard,
  getAllLegalMoves,
  checkGameState,
  notationToPos,
} from "./utils/chessEngine";
import {
  INITIAL_STATS,
  INITIAL_QUESTS,
  ALL_SPELLS,
  ALL_LORE,
  ALL_SKINS,
} from "./utils/adventureData";
import { parseVoiceCommand, VoiceAction } from "./utils/voiceParser";

// Browser Speech Recognition declaration
const SpeechRecognitionAPI =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export default function App() {
  // Game Configuration & Engine States
  const [board, setBoard] = useState<(ChessPiece | null)[][]>(getInitialBoard());
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalTargetPos, setLegalTargetPos] = useState<Position[]>([]);
  const [turn, setTurn] = useState<"w" | "b">("w");
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [graveyard, setGraveyard] = useState<{ w: ChessPiece[]; b: ChessPiece[] }>({
    w: [],
    b: [],
  });

  // Game UI/Interaction Modes
  const [activeTab, setActiveTab] = useState<"quests" | "spells" | "lore" | "skins">("quests");
  const [difficulty, setDifficulty] = useState<"Apprentice" | "Warmaster" | "Mythic">("Warmaster");
  const [kingCheckedMessage, setKingCheckedMessage] = useState<string | null>(null);
  const [gameResult, setGameResult] = useState<{
    status: "victory" | "defeat" | "stalemate" | null;
    reason: string;
  }>({ status: null, reason: "" });

  // Adventure Mode Persisted Progression States
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [quests, setQuests] = useState<Quest[]>(INITIAL_QUESTS);
  const [spells, setSpells] = useState<Spell[]>(ALL_SPELLS);
  const [lore, setLore] = useState<LoreEntry[]>(ALL_LORE);
  const [skins, setSkins] = useState<CosmeticSkin[]>(ALL_SKINS);
  const [activeSkin, setActiveSkin] = useState<CosmeticSkin>(ALL_SKINS[0]);
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);

  // Magic Spell Casting States
  const [spellCastActive, setSpellCastActive] = useState<string | null>(null);
  const [spellSourcePiece, setSpellSourcePiece] = useState<Position | null>(null);

  // Voice Speech Command States
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceLog, setVoiceLog] = useState<{ text: string; success: boolean; type?: string }[]>([]);
  const [transcriptCandidate, setTranscriptCandidate] = useState("");
  const [voiceTooltip, setVoiceTooltip] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // AI Gemma Opponent Dialogue & States
  const [gemmaDialogue, setGemmaDialogue] = useState<string>(
    "Prepare your mind, mortal. The Alabaster pieces will break, and the Obsidian Flame shall engulf the realm!"
  );
  const [aiIsThinking, setAiIsThinking] = useState(false);
  const [totalMovesCount, setTotalMovesCount] = useState<number>(0);
  const [showSpellsHelp, setShowSpellsHelp] = useState(false);

  // Quest objective checks for special constraints
  const [kingEverChecked, setKingEverChecked] = useState(false);
  const [queenCaptured, setQueenCaptured] = useState(false);

  // Load progress from Local Storage on mount
  useEffect(() => {
    try {
      const savedStats = localStorage.getItem("chess_adventure_stats");
      const savedQuests = localStorage.getItem("chess_adventure_quests");
      const savedSpells = localStorage.getItem("chess_adventure_spells");
      const savedLore = localStorage.getItem("chess_adventure_lore");
      const savedSkins = localStorage.getItem("chess_adventure_skins");
      const savedSkinId = localStorage.getItem("chess_adventure_skin_id");

      if (savedStats) setStats(JSON.parse(savedStats));
      if (savedQuests) setQuests(JSON.parse(savedQuests));
      if (savedSpells) setSpells(JSON.parse(savedSpells));
      if (savedLore) setLore(JSON.parse(savedLore));
      if (savedSkins) setSkins(JSON.parse(savedSkins));
      if (savedSkinId) {
        const loadedSkins: CosmeticSkin[] = savedSkins ? JSON.parse(savedSkins) : ALL_SKINS;
        const currentSelected = loadedSkins.find((s) => s.id === savedSkinId);
        if (currentSelected) setActiveSkin(currentSelected);
      }
    } catch (e) {
      console.error("Local storage restoration error:", e);
    }
  }, []);

  // Save states helper
  const persistState = (
    newStats: GameStats,
    newQuests: Quest[],
    newSpells: Spell[],
    newLore: LoreEntry[],
    newSkins: CosmeticSkin[]
  ) => {
    localStorage.setItem("chess_adventure_stats", JSON.stringify(newStats));
    localStorage.setItem("chess_adventure_quests", JSON.stringify(newQuests));
    localStorage.setItem("chess_adventure_spells", JSON.stringify(newSpells));
    localStorage.setItem("chess_adventure_lore", JSON.stringify(newLore));
    localStorage.setItem("chess_adventure_skins", JSON.stringify(newSkins));
  };

  // Sound and speaking effect generator placeholder
  const speakDialogue = (txt: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(txt);
      utterance.rate = 0.95;
      utterance.pitch = 0.85; // Low dark wizard tone
      window.speechSynthesis.speak(utterance);
    }
  };

  // Reset Game Match and restore mana
  const resetLiveMatch = (newActiveQuest: Quest | null = null, preserveProgress = true) => {
    setBoard(getInitialBoard());
    setSelectedSquare(null);
    setLegalTargetPos([]);
    setTurn("w");
    setMoveHistory([]);
    setGraveyard({ w: [], b: [] });
    setSpellCastActive(null);
    setSpellSourcePiece(null);
    setKingEverChecked(false);
    setQueenCaptured(false);
    setTotalMovesCount(0);
    setGameResult({ status: null, reason: "" });
    setKingCheckedMessage(null);

    // Regenerate and preserve stats
    const updatedStats = {
      ...stats,
      gold: stats.gold,
      mana: Math.min(stats.maxMana, stats.mana + 3), // Grant +3 mana on raw resets
      totalGames: stats.totalGames + 1,
    };
    setStats(updatedStats);

    if (newActiveQuest) {
      setActiveQuest(newActiveQuest);
      setGemmaDialogue(
        `Ah, so you pursue: "${newActiveQuest.name}"? It will lead you straight into an abyssal checkmate, ${stats.questsCompleted > 0 ? "commander" : "apprentice"}!`
      );
      speakDialogue(newActiveQuest.storyIntro);
    } else {
      setActiveQuest(null);
      setGemmaDialogue(
        "A standard skirmish on the pristine granite slate! Come, let us test your raw cognitive steel."
      );
    }

    if (preserveProgress) {
      persistState(updatedStats, quests, spells, lore, skins);
    }
  };

  // Standard mana gain per turn cycle
  useEffect(() => {
    if (turn === "w" && moveHistory.length > 0) {
      setStats((prev) => {
        const nextMana = Math.min(prev.maxMana, prev.mana + 1);
        const nextStats = { ...prev, mana: nextMana };
        persistState(nextStats, quests, spells, lore, skins);
        return nextStats;
      });
    }
  }, [turn]);

  // Trigger AI calculation on Black's Turn
  useEffect(() => {
    if (turn === "b" && !gameResult.status) {
      triggerGemmaAIMove();
    }
  }, [turn]);

  // Execute actual chess movement
  const executeMove = (from: Position, to: Position, isSpell = false): boolean => {
    const fromPiece = board[from.row][from.col];
    if (!fromPiece) return false;

    // Check castling condition
    let rookCastled = false;
    if (fromPiece.type === "k" && Math.abs(from.col - to.col) === 2) {
      const rowIdx = from.row;
      if (to.col === 6) {
        // Kingside castle Rook moves 7 to 5
        const rook = board[rowIdx][7];
        if (rook) {
          board[rowIdx][5] = { ...rook, hasMoved: true };
          board[rowIdx][7] = null;
          rookCastled = true;
        }
      } else if (to.col === 2) {
        // Queenside castle Rook moves 0 to 3
        const rook = board[rowIdx][0];
        if (rook) {
          board[rowIdx][3] = { ...rook, hasMoved: true };
          board[rowIdx][0] = null;
          rookCastled = true;
        }
      }
    }

    const targetPiece = board[to.row][to.col];
    const newBoard = cloneBoard(board);

    // Apply capture
    if (targetPiece) {
      // Check Aegis protection spell
      if (targetPiece.isAegisProtected) {
        // Shield absorbs the blow! Move fails or capture is neutralised
        // Capture is ignored, target piece survives, Aegis breaks
        const sourceClone = { ...fromPiece, hasMoved: true };
        newBoard[from.row][from.col] = null;
        // Target survives, shield breaks
        newBoard[to.row][to.col] = { ...targetPiece, isAegisProtected: false };

        setBoard(newBoard);
        setTurn(turn === "w" ? "b" : "w");
        setGemmaDialogue(
          "Unfair magic! My obsidian vanguard struck your piece, but your Aegis shield absorbed the blow!"
        );
        speakDialogue("Your shield absorbed the assault!");
        return true;
      }

      setGraveyard((prev) => {
        const color = targetPiece.color;
        return {
          ...prev,
          [color]: [...prev[color], targetPiece],
        };
      });

      if (targetPiece.type === "q" && targetPiece.color === "w") {
        setQueenCaptured(true);
      }
    }

    // Move piece on state board
    newBoard[to.row][to.col] = { ...fromPiece, hasMoved: true };
    newBoard[from.row][from.col] = null;

    // Standard Pawn Promotion directly to Queen when reaching final ranks
    if (fromPiece.type === "p") {
      if ((fromPiece.color === "w" && to.row === 0) || (fromPiece.color === "b" && to.row === 7)) {
        newBoard[to.row][to.col] = {
          ...fromPiece,
          type: "q",
          id: fromPiece.id + "_promoted",
          hasMoved: true,
        };
      }
    }

    // Remove any stuns on active players
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = newBoard[r][c];
        if (p && p.color === turn && p.isStunned) {
          newBoard[r][c] = { ...p, isStunned: false };
        }
      }
    }

    // Set board
    setBoard(newBoard);

    // Add Move History log
    const notation = `${posToNotation(from)}-${posToNotation(to)}`;
    const freshMove: Move = {
      from,
      to,
      piece: fromPiece,
      capture: targetPiece || undefined,
      notation,
    };
    const nextHistory = [...moveHistory, freshMove];
    setMoveHistory(nextHistory);
    setTotalMovesCount((prev) => prev + 1);

    // Check King placement after move is delivered
    const nextTurn = turn === "w" ? "b" : "w";
    const inCheckNow = isKingInCheck(newBoard, nextTurn);
    if (inCheckNow) {
      if (nextTurn === "w") setKingEverChecked(true);
      setKingCheckedMessage(`${nextTurn === "w" ? "Your" : "Gemma's"} King is placed in Check!`);
    } else {
      setKingCheckedMessage(null);
    }

    // Verify victory / checkmate
    const gameState = checkGameState(newBoard, nextTurn);
    if (gameState === "checkmate") {
      const winner = turn === "w" ? "victory" : "defeat";
      setGameResult({
        status: winner,
        reason: winner === "victory" ? "Checkmate delivered by player!" : "Gemma delivered absolute checkmate.",
      });
      if (winner === "victory") {
        handleMatchWon(nextHistory);
      }
    } else if (gameState === "stalemate") {
      setGameResult({ status: "stalemate", reason: "No legal moves left (Stalemate)." });
    }

    setSelectedSquare(null);
    setLegalTargetPos([]);
    setTurn(nextTurn);
    return true;
  };

  // Handle Board Cell Clicks
  const handleCellClick = (row: number, col: number) => {
    if (gameResult.status || aiIsThinking) return;

    // Handle Active Spell Target selection first!
    if (spellCastActive) {
      handleSpellTargetSelection({ row, col });
      return;
    }

    const clickedPiece = board[row][col];

    // If a piece is already selected, try to move
    if (selectedSquare) {
      const isLegalTarget = legalTargetPos.some((pos) => pos.row === row && pos.col === col);
      if (isLegalTarget) {
        // Complete the move
        executeMove(selectedSquare, { row, col });
        return;
      }
    }

    // Select friendly piece
    if (clickedPiece && clickedPiece.color === "w") {
      setSelectedSquare({ row, col });
      const legals = getStrictLegalMoves(board, { row, col });
      setLegalTargetPos(legals);
    } else {
      // Clicked on empty space or enemy without valid path
      setSelectedSquare(null);
      setLegalTargetPos([]);
    }
  };

  // Handle Spell Target Clicks
  const handleSpellTargetSelection = (pos: Position) => {
    const activeSpell = spells.find((s) => s.id === spellCastActive);
    if (!activeSpell) return;

    // Spell: Tempest Gale (Swap friendly piece with adjacent empty cell)
    if (activeSpell.id === "spell_tempest") {
      if (!spellSourcePiece) {
        // Phase 1: Select friendly piece
        const targetPiece = board[pos.row][pos.col];
        if (targetPiece && targetPiece.color === "w") {
          setSpellSourcePiece(pos);
          setGemmaDialogue(
            `Tempest Gale target lock: Selected your ${targetPiece.type.toUpperCase()}. Click any adjacent empty square to gale-shift!`
          );
        } else {
          setGemmaDialogue("Spell Target Error: You must pick your own active piece to gale-shift.");
          cancelSpellCasting();
        }
      } else {
        // Phase 2: Select adjacent empty square
        const rDiff = Math.abs(spellSourcePiece.row - pos.row);
        const cDiff = Math.abs(spellSourcePiece.col - pos.col);
        const isEmpty = board[pos.row][pos.col] === null;

        if (isEmpty && rDiff <= 1 && cDiff <= 1) {
          // Perform magic shift
          const sourcePiece = board[spellSourcePiece.row][spellSourcePiece.col];
          const newBoard = cloneBoard(board);
          newBoard[pos.row][pos.col] = sourcePiece;
          newBoard[spellSourcePiece.row][spellSourcePiece.col] = null;

          setBoard(newBoard);
          deductMana(activeSpell.cost);

          setVoiceTooltip(`Successfully casted ${activeSpell.name}!`);
          setGemmaDialogue("What insolent trick is this! Teleporting your combatants during battle? Code violation!");
          speakDialogue("Tempest Gale deployed!");

          // Stats update
          setStats((prev) => ({ ...prev, spellsCastCount: prev.spellsCastCount + 1 }));

          cancelSpellCasting();
          setTurn("b"); // Cast counts as player action turn
        } else {
          setGemmaDialogue("Spell Target Error: Target square must be empty and immediately adjacent!");
          cancelSpellCasting();
        }
      }
    }

    // Spell: Aegis Bastion (Imbue friendly piece with protection)
    if (activeSpell.id === "spell_aegis") {
      const piece = board[pos.row][pos.col];
      if (piece && piece.color === "w") {
        const newBoard = cloneBoard(board);
        newBoard[pos.row][pos.col] = { ...piece, isAegisProtected: true };

        setBoard(newBoard);
        deductMana(activeSpell.cost);

        setVoiceTooltip(`Successfully shielded your piece with Aegis Bastion!`);
        setGemmaDialogue(
          "Unbecoming resistance! You cover your files in divine golden light... But shields eventually crumble."
        );
        speakDialogue("Sovereign Aegis, stand protected!");

        setStats((prev) => ({ ...prev, spellsCastCount: prev.spellsCastCount + 1 }));

        cancelSpellCasting();
        setTurn("b");
      } else {
        setGemmaDialogue("Spell Target Error: Pick an active friendly piece to shield with Aegis!");
        cancelSpellCasting();
      }
    }

    // Spell: Alchemical Transmute (Turn pawn into Knight or Bishop instantly)
    if (activeSpell.id === "spell_transmute") {
      const piece = board[pos.row][pos.col];
      if (piece && piece.color === "w" && piece.type === "p") {
        const typeChoice = Math.random() > 0.5 ? "n" : "b";
        const newBoard = cloneBoard(board);
        newBoard[pos.row][pos.col] = {
          ...piece,
          type: typeChoice,
          id: piece.id + "_transmuted",
        };

        setBoard(newBoard);
        deductMana(activeSpell.cost);

        setVoiceTooltip(`Transmuted Pawn into a ${typeChoice === "n" ? "Knight" : "Bishop"}!`);
        setGemmaDialogue(
          `Curse your alchemical sorcery! Transmuting a low sentinel directly into a grand ${
            typeChoice === "n" ? "Knight" : "Bishop"
          }!`
        );
        speakDialogue(`Alchemical transmutation successful!`);

        setStats((prev) => ({ ...prev, spellsCastCount: prev.spellsCastCount + 1 }));

        cancelSpellCasting();
        setTurn("b");
      } else {
        setGemmaDialogue("Alchemical Transmute error: You can only target a friendly white PAWN!");
        cancelSpellCasting();
      }
    }
  };

  // Deduct mana
  const deductMana = (cost: number) => {
    setStats((prev) => ({ ...prev, mana: Math.max(0, prev.mana - cost) }));
  };

  // Cancel spell flow
  const cancelSpellCasting = () => {
    setSpellCastActive(null);
    setSpellSourcePiece(null);
  };

  // Undo / Chrono Shift Spell (costs 3 mana)
  const castChronoShift = () => {
    const activeSpell = spells.find((s) => s.id === "spell_chrono");
    if (!activeSpell) return;

    if (stats.mana < activeSpell.cost) {
      setGemmaDialogue("Inadequate mana pools! Chrono Shift requires 3 units.");
      return;
    }

    if (moveHistory.length < 2) {
      setGemmaDialogue("Temporal void is stagnant. No move exists to chronoshift!");
      return;
    }

    // Roll board state back 2 moves (Player's last move and AI's last response)
    // To make it simple, we rebuild the board from initial up to history.length - 2
    try {
      const targetHistoryLength = moveHistory.length - 2;
      const initial = getInitialBoard();

      // Simple simulator
      for (let i = 0; i < targetHistoryLength; i++) {
        const step = moveHistory[i];
        const { from, to } = step;
        const p = initial[from.row][from.col];
        if (p) {
          initial[to.row][to.col] = { ...p, hasMoved: true };
          initial[from.row][from.col] = null;
        }
      }

      setBoard(initial);
      setMoveHistory(moveHistory.slice(0, targetHistoryLength));
      setStats((prev) => ({
        ...prev,
        mana: Math.min(prev.maxMana, prev.mana - activeSpell.cost + 2), // Refund +2 mana for time shift
        spellsCastCount: prev.spellsCastCount + 1,
      }));
      setTurn("w");
      setGemmaDialogue("Wh— What? Time recoils! Back into the scroll of memory we fly...");
      speakDialogue("Chronoshift! Time bends at your command!");
    } catch (e: any) {
      setGemmaDialogue("Failed to temporal-wind board state.");
    }
  };

  // Handle completed quest awards when match is won!
  const handleMatchWon = (finalHistory: Move[]) => {
    // Determine which active quest was achieved
    if (!activeQuest) {
      // Standard win
      addPlayerReward(50, null);
      return;
    }

    let questAchieved = false;
    let goldReward = 100;

    if (activeQuest.id === "quest_knight") {
      // Goal: Win with a knight prominently placed or game won in under 15 moves.
      const lastMove = finalHistory[finalHistory.length - 1];
      if (lastMove && (lastMove.piece.type === "n" || finalHistory.length <= 15)) {
        questAchieved = true;
      }
    } else if (activeQuest.id === "quest_aegis") {
      // Goal: Won the game and King was never checked
      if (!kingEverChecked) {
        questAchieved = true;
      }
    } else if (activeQuest.id === "quest_pawn") {
      // Goal: One pawn promoted and wins
      // Look for promoted pieces in finalHistory
      const promotedMoveExists = finalHistory.some(
        (m) => m.piece.type === "p" && (m.to.row === 0 || m.to.row === 7)
      );
      if (promotedMoveExists) {
        questAchieved = true;
      }
    } else if (activeQuest.id === "quest_empress") {
      // Goal: Wins and Queen never captured
      if (!queenCaptured) {
        questAchieved = true;
      }
    }

    if (questAchieved) {
      addPlayerReward(goldReward, activeQuest.id);
    } else {
      // Standard reward despite quest fail
      addPlayerReward(30, null);
      setGemmaDialogue("You claim standard victory, yet your adventure quest targets went unfulfilled!");
    }
  };

  // Perform gold increments and unlock spells/skins/lore!
  const addPlayerReward = (gold: number, completedQuestId: string | null) => {
    let nextStats = { ...stats, gold: stats.gold + gold };
    let nextQuests = [...quests];
    let nextSpells = [...spells];
    let nextLore = [...lore];
    let nextSkins = [...skins];

    if (completedQuestId) {
      nextStats.questsCompleted += 1;

      // Mark completed
      nextQuests = nextQuests.map((q) => (q.id === completedQuestId ? { ...q, completed: true } : q));

      // Unlock corresponding rewards based on database definition
      if (completedQuestId === "quest_knight") {
        // Unlocks Tempest Gale + Section I Lore
        nextSpells = nextSpells.map((s) => (s.id === "spell_tempest" ? { ...s, unlocked: true } : s));
        nextLore = nextLore.map((l) => (l.id === "lore_knights" ? { ...l, unlocked: true } : l));
        setGemmaDialogue(
          "Unacceptable gall! Complete triumph. You have unlocked the Oakhaven Cavalry's scroll and the Tempest Gale spell!"
        );
        speakDialogue("Quest Complete! Tempest spell unlocked!");
      } else if (completedQuestId === "quest_aegis") {
        // Unlocks Aegis Bastion spell + celestial skin
        nextSpells = nextSpells.map((s) => (s.id === "spell_aegis" ? { ...s, unlocked: true } : s));
        nextSkins = nextSkins.map((sk) => (sk.id === "skin_celestial" ? { ...sk, unlocked: true } : sk));
        nextLore = nextLore.map((l) => (l.id === "lore_aegis" ? { ...l, unlocked: true } : l));
        setGemmaDialogue(
          "A stunning flawless defense! The golden Aegis spell is yours, alongside the Sunlit Citadel cosmetic board skin!"
        );
        speakDialogue("Aegis Shield and Sunlit skin unlocked!");
      } else if (completedQuestId === "quest_pawn") {
        // Unlocks Alchemical Transmute + Ruby Crimson skin
        nextSpells = nextSpells.map((s) => (s.id === "spell_transmute" ? { ...s, unlocked: true } : s));
        nextSkins = nextSkins.map((sk) => (sk.id === "skin_ruby" ? { ...sk, unlocked: true } : sk));
        nextLore = nextLore.map((l) => (l.id === "lore_scouts" ? { ...l, unlocked: true } : l));
        setGemmaDialogue(
          "Your scout emerged from hell crowned as a monarch! Alchemical Transmute and Ruby Crimson skin unlocked!"
        );
        speakDialogue("Transmuter and Ruby Crimson unlocked!");
      } else if (completedQuestId === "quest_empress") {
        // Unlocks Chrono Shift spell + Imperial Amethyst skin
        nextSpells = nextSpells.map((s) => (s.id === "spell_chrono" ? { ...s, unlocked: true } : s));
        nextSkins = nextSkins.map((sk) => (sk.id === "skin_amethyst" ? { ...sk, unlocked: true } : sk));
        nextLore = nextLore.map((l) => (l.id === "lore_empress" ? { ...l, unlocked: true } : l));
        setGemmaDialogue(
          "The Empress remains pure! Chronoshift time reversal and Imperial Amethyst skin unlocked!"
        );
        speakDialogue("Temporal flight path unlocked!");
      }
    }

    setStats(nextStats);
    setQuests(nextQuests);
    setSpells(nextSpells);
    setLore(nextLore);
    setSkins(nextSkins);

    persistState(nextStats, nextQuests, nextSpells, nextLore, nextSkins);
  };

  // Call express server backend to query Gemma AI move
  const triggerGemmaAIMove = async () => {
    setAiIsThinking(true);
    setGemmaDialogue("Gemma is whispering to the dark obsidian files...");

    // Format current board readable structure
    const readableBoard: { pos: string; type: string; color: string }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          readableBoard.push({
            pos: posToNotation({ row: r, col: c }),
            type: piece.type,
            color: piece.color,
          });
        }
      }
    }

    // Capture legal moves list and adapt coordinates format to AI input
    const blackLegalMoves = getAllLegalMoves(board, "b");
    const serializedMoves = blackLegalMoves.map((m) => ({
      from: posToNotation(m.from),
      to: posToNotation(m.to),
      pieceType: m.pieceType,
    }));

    if (serializedMoves.length === 0) {
      setAiIsThinking(false);
      const checked = isKingInCheck(board, "b");
      setGameResult({
        status: "victory",
        reason: checked ? "Player delivers checkmate!" : "Draw by Stalemate.",
      });
      return;
    }

    try {
      const response = await fetch("/api/chess/ai-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boardState: readableBoard,
          moveHistory: moveHistory.slice(-6).map((m) => m.notation), // recent history
          activeQuest,
          legalMoves: serializedMoves,
          aiColor: "b",
          difficulty,
        }),
      });

      const data = await response.json();
      setAiIsThinking(false);

      if (data && data.choice) {
        const fromPos = notationToPos(data.choice.from);
        const toPos = notationToPos(data.choice.to);

        if (fromPos && toPos) {
          // Play chosen move!
          executeMove(fromPos, toPos);
          if (data.banter) {
            setGemmaDialogue(data.banter);
            speakDialogue(data.banter);
          }
        }
      } else {
        // Fallback
        playFallbackMove(blackLegalMoves);
      }
    } catch (e: any) {
      console.error("Express AI move error:", e);
      setAiIsThinking(false);
      playFallbackMove(blackLegalMoves);
    }
  };

  // Fallback random move in case server is unavailable
  const playFallbackMove = (list: any[]) => {
    if (list.length > 0) {
      const randomItem = list[Math.floor(Math.random() * list.length)];
      executeMove(randomItem.from, randomItem.to);
      setGemmaDialogue(
        "Gemma: A calculated silent step, mortal! My direct alignment is blocked, yet my sword strikes!"
      );
      speakDialogue("Fate selects a step!");
    }
  };

  // Purchase unlocked skins or high level components via Gold!
  const buySkinsOrSpells = (type: "skin" | "spell", id: string, cost: number) => {
    if (stats.gold < cost) {
      setGemmaDialogue("Inadequate treasury funds! Defeat me in quests to plunder gold chests.");
      return;
    }

    const nextStats = { ...stats, gold: stats.gold - cost };
    let nextSkins = [...skins];
    let nextSpells = [...spells];

    if (type === "skin") {
      nextSkins = nextSkins.map((s) => (s.id === id ? { ...s, unlocked: true } : s));
      setSkins(nextSkins);
      setGemmaDialogue("A masterful transaction! You have bought a beautiful realistic cosmetic skin.");
      speakDialogue("Unlock complete!");
    } else {
      nextSpells = nextSpells.map((s) => (s.id === id ? { ...s, unlocked: true } : s));
      setSpells(nextSpells);
      setGemmaDialogue("A masterful alchemy deal! The grimoire has unlocked your spell.");
      speakDialogue("Spell grimoire updated!");
    }

    setStats(nextStats);
    persistState(nextStats, quests, nextSpells, lore, nextSkins);
  };

  // Voice Speech Command Microphone Control
  const toggleVoiceMode = () => {
    if (!SpeechRecognitionAPI) {
      alert("This browser does not support Speech Recognition. Please try Google Chrome or Microsoft Edge.");
      return;
    }

    if (isVoiceActive) {
      recognitionRef.current?.stop();
      setIsVoiceActive(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsVoiceActive(true);
      setTranscriptCandidate("");
      setVoiceTooltip("Speak now: say e.g., 'e2 to e4', 'Knight to c3' or 'cast Aegis'");
    };

    recognition.onerror = (e: any) => {
      console.error("Speech Recognition Error:", e);
      setVoiceTooltip("Calibration error. Try again!");
      setIsVoiceActive(false);
    };

    recognition.onend = () => {
      setIsVoiceActive(false);
    };

    recognition.onresult = (event: any) => {
      const result = event.results[0][0].transcript;
      setTranscriptCandidate(result);
      processSpeechInput(result);
    };

    recognition.start();
  };

  // Parse speech transcript with modular helper
  const processSpeechInput = (text: string) => {
    const action: VoiceAction = parseVoiceCommand(text, board, "w");

    // Stat counting
    setStats((prev) => {
      const updated = { ...prev, voiceCommandsCount: prev.voiceCommandsCount + 1 };
      persistState(updated, quests, spells, lore, skins);
      return updated;
    });

    if (action.type === "error") {
      setVoiceLog((prev) => [{ text, success: false, type: "error" }, ...prev].slice(0, 5));
      setVoiceTooltip(action.feedback);
      setGemmaDialogue(`Mortal blundering: "${text}". I do not understand that dialect!`);
      speakDialogue("Command unrecorded.");
      return;
    }

    if (action.type === "system") {
      setVoiceLog((prev) => [{ text, success: true, type: "system" }, ...prev].slice(0, 5));
      setVoiceTooltip(action.feedback);

      if (action.payload?.actionName === "reset") {
        resetLiveMatch(activeQuest);
      } else if (action.payload?.actionName === "lore") {
        setActiveTab("lore");
      } else if (action.payload?.actionName === "adventure") {
        setActiveTab("quests");
      } else if (action.payload?.actionName === "select" && action.payload?.from) {
        handleCellClick(action.payload.from.row, action.payload.from.col);
      }
      return;
    }

    if (action.type === "spell" && action.payload?.spellId) {
      const spellToCast = spells.find((s) => s.id === action.payload?.spellId);
      if (spellToCast) {
        if (!spellToCast.unlocked) {
          setVoiceTooltip(`Spell ${spellToCast.name} is currently locked!`);
          setGemmaDialogue(`That grimoire file is sealed, mortal. Unlocking requires adventure coins.`);
          return;
        }
        if (stats.mana < spellToCast.cost) {
          setVoiceTooltip(`Insufficient mana! Need ${spellToCast.cost}`);
          return;
        }
        setVoiceLog((prev) => [{ text, success: true, type: "spell" }, ...prev].slice(0, 5));
        setVoiceTooltip(action.feedback);
        setSpellCastActive(spellToCast.id);
      }
      return;
    }

    if (action.type === "move" && action.payload?.from && action.payload?.to) {
      const { from, to } = action.payload;
      const piece = board[from.row][from.col];

      if (!piece || piece.color !== "w") {
        setVoiceTooltip("Speech Error: No white piece found on the source coordinate.");
        return;
      }

      // Check if move is legally valid
      const legals = getStrictLegalMoves(board, from);
      const isValid = legals.some((l) => l.row === to.row && l.col === to.col);

      if (isValid) {
        setVoiceLog((prev) => [{ text, success: true, type: "move" }, ...prev].slice(0, 5));
        setVoiceTooltip(action.feedback);
        executeMove(from, to);
      } else {
        setVoiceTooltip(`Speech Error: Move from ${posToNotation(from).toUpperCase()} to ${posToNotation(to).toUpperCase()} is illegal!`);
        setGemmaDialogue(`Your speech is loud, but your vectors conform to no chess rules!`);
        speakDialogue("Move is illegal.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0e12] bg-[radial-gradient(circle_at_50%_0%,#1a202c_0%,#0c0e12_100%)] text-slate-200 font-sans tracking-normal relative overflow-x-hidden">
      
      {/* Decorative epic background banner (Generated visual asset) */}
      <div className="absolute top-0 left-0 w-full h-[400px] opacity-20 bg-cover bg-center pointer-events-none mix-blend-color-dodge transition-opacity duration-500"
           style={{ backgroundImage: `url('src/assets/images/chess_adventure_banner_1782197019342.jpg')` }} />

      {/* Glassmorphic Global Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-xl sticky top-0 z-40 items-center">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap justify-between items-center gap-4">
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl shadow-[0_0_15px_rgba(245,158,11,0.35)] border border-white/15">
              <Crown className="w-6 h-6 text-slate-950 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-black bg-gradient-to-r from-amber-200 to-amber-500 bg-clip-text text-transparent uppercase tracking-wider">
                Adventure Mode
              </h1>
              <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest mt-0.5">
                EPISODE I: THE FORGOTTEN KINGDOM
              </p>
            </div>
          </div>

          {/* Frosted Stats Bar */}
          <div className="flex flex-wrap items-center gap-4">
            {/* Connected status badge */}
            <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-full px-5 py-2 flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]"></div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-sans">AI Gemma Connected</span>
            </div>

            {/* Treasury badge */}
            <div className="backdrop-blur-xl bg-amber-550/10 border border-amber-500/20 rounded-full px-5 py-2 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 font-sans">Rank: Grandmaster ({stats.gold}g)</span>
            </div>

            {/* Mana Pool indicator */}
            <div className="backdrop-blur-xl bg-cyan-500/10 border border-cyan-500/20 rounded-full px-5 py-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400 fill-cyan-400/30" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 font-sans">Mana: {stats.mana}/{stats.maxMana}</span>
              <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden inline-block relative">
                <div className="bg-cyan-400 h-full duration-300" style={{ width: `${(stats.mana / stats.maxMana) * 100}%` }} />
              </div>
            </div>

            {/* Quest Progress */}
            <div className="hidden md:flex backdrop-blur-xl bg-indigo-500/10 border border-indigo-500/20 rounded-full px-5 py-2 items-center gap-2 text-xs">
              <Trophy className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 font-sans">Completed: {stats.questsCompleted}/4</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Difficulty select */}
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="bg-white/5 border border-white/10 text-slate-200 px-3.5 py-1.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500 text-xs font-mono font-bold backdrop-blur-md outline-none cursor-pointer"
            >
              <option value="Apprentice">Apprentice Mode</option>
              <option value="Warmaster">Warmaster AI</option>
              <option value="Mythic">Mythic Difficulty</option>
            </select>

            <button
              onClick={() => resetLiveMatch(activeQuest)}
              className="backdrop-blur-md bg-white/10 text-white font-black rounded-xl border border-white/20 hover:bg-white/20 transition-all uppercase text-[10px] px-4 py-2 tracking-widest"
            >
              Restart game
            </button>
          </div>

        </div>
      </header>

      {/* Main Single-View Bento Screen Workspace */}
      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">

        {/* Outer Grid Left Column: Gemma the Advisor and Voice Logs */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Active Player / AI Personality Hub Card */}
          <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-3xl p-6 relative overflow-hidden flex flex-col gap-5 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            
            {/* Visual Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center border-2 border-purple-500 bg-slate-950 shadow-[0_0_15px_rgba(168,85,247,0.4)] ${aiIsThinking ? 'animate-pulse ring-4 ring-purple-600/30' : ''}`}>
                    <span className="font-serif font-extrabold text-[#a855f7] text-lg select-none">G</span>
                  </div>
                  {aiIsThinking && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-purple-500 border-2 border-slate-900 rounded-full animate-ping" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-200 text-sm flex items-center gap-1.5 font-serif uppercase tracking-wider">
                    Gemma, Obsidian Mind
                    <BrainCircuit className="w-3.5 h-3.5 text-purple-400" />
                  </h3>
                  <span className="text-[10px] text-purple-400 font-mono tracking-widest uppercase font-semibold">Opponent Wizard</span>
                </div>
              </div>
              <span className="text-[10px] bg-purple-500/10 text-purple-300 border border-purple-500/25 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider font-bold">
                {difficulty}
              </span>
            </div>

            {/* Speaking Dialogue Area */}
            <div className="backdrop-blur-2xl bg-[#0c0e12]/80 rounded-2xl p-4 border border-white/5 min-h-[110px] relative flex flex-col justify-between shadow-inner">
              <div className="absolute top-3 left-3 text-slate-500 pointer-events-none">
                <MessageSquare className="w-4 h-4 opacity-15" />
              </div>
              <p className="text-slate-300 text-sm italic leading-relaxed pl-5 font-serif pt-1.5">
                "{gemmaDialogue}"
              </p>
              
              <div className="flex justify-between items-center mt-3 border-t border-white/5 pt-2 text-[10px] font-mono text-slate-400">
                <span>Active Turn: <span className={turn === 'w' ? 'text-emerald-400 font-bold' : 'text-purple-400 font-bold animate-pulse'}>{turn === 'w' ? 'YOURS (WHITE)' : 'GEMMA (BLACK)'}</span></span>
                <span>Moves Cast: {totalMovesCount}</span>
              </div>
            </div>

            {/* Active Quest Advisor widget */}
            <div className="backdrop-blur-md bg-white/5 border border-white/5 p-4 rounded-2xl">
              <div className="flex items-center gap-2 mb-2 pb-1 border-b border-white/5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest font-sans">Current Objective</span>
              </div>
              
              {activeQuest ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-serif font-bold text-amber-500">{activeQuest.name}</span>
                    <button
                      onClick={() => resetLiveMatch(null)}
                      className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-0.5"
                      title="Abandon active quest parameters"
                    >
                      [Abandon]
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 font-serif italic leading-relaxed">"{activeQuest.description}"</p>
                  
                  {/* Real-time progression constraints checkers */}
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/5 text-[9px] font-mono tracking-tighter uppercase font-semibold">
                    <div className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${kingEverChecked ? 'bg-red-500 shadow-[0_0_6px_red]' : 'bg-emerald-500 shadow-[0_0_6px_#10b981]'}`} />
                      <span className={kingEverChecked ? 'text-red-400/80 line-through' : 'text-emerald-400'}>King Unchecked</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${queenCaptured ? 'bg-red-500 shadow-[0_0_6px_red]' : 'bg-emerald-500 shadow-[0_0_6px_#10b981]'}`} />
                      <span className={queenCaptured ? 'text-red-400/80 line-through' : 'text-emerald-400'}>Queen Guarded</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2">
                  <p className="text-xs text-slate-500 italic font-serif">No Quest active. Choose one from the "Quests" scroll to claim royal loot!</p>
                </div>
              )}
            </div>

          </div>

          {/* Voice Play Control Panel (Voice Chess moves) */}
          <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4 relative shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2 font-serif uppercase tracking-wider">
                <Mic className="w-4 h-4 text-emerald-400" />
                Vocal Play Control
              </h3>
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                Voice cmds count: {stats.voiceCommandsCount}
              </span>
            </div>

            {/* Dictation Action Orb */}
            <div className="flex flex-col items-center gap-4 py-5 bg-white/5 border border-white/5 rounded-2xl">
              <button
                onClick={toggleVoiceMode}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ring-4 ${
                  isVoiceActive
                    ? "bg-emerald-500/80 hover:bg-emerald-600/80 ring-emerald-500/30 animate-pulse scale-105"
                    : "bg-gradient-to-br from-amber-400 to-amber-600 hover:shadow-amber-500/20 hover:shadow-lg hover:scale-[1.02] ring-white/10"
                }`}
                title={isVoiceActive ? "Listening... click to end dictation" : "Click to speak commands"}
              >
                {isVoiceActive ? (
                  <Activity className="w-8 h-8 text-white animate-spin" />
                ) : (
                  <Mic className="w-8 h-8 text-white" />
                )}
              </button>

              <div className="text-center px-4 w-full">
                <p className="text-xs text-slate-400 leading-normal font-medium">
                  {isVoiceActive ? (
                    <span className="text-emerald-400 font-bold animate-pulse uppercase tracking-widest text-[10px]">Capturing voice... Speak now</span>
                  ) : (
                    <span>Speak to execute plays instantly on board!</span>
                  )}
                </p>
                
                {voiceTooltip && (
                  <div className="mt-3 text-[11px] bg-[#0c0e12]/80 border border-white/10 text-amber-300 py-2 px-3 rounded-xl overflow-x-auto inline-block text-left font-mono w-full max-w-[280px]">
                    <span className="text-slate-500 block font-sans text-[9px] uppercase tracking-wider font-bold mb-0.5">Real-time feedback:</span>
                    {voiceTooltip}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive guidelines help box */}
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-xs text-slate-450 flex flex-col gap-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5 font-serif uppercase tracking-wider text-[11px]">
                <Info className="w-4 h-4 text-amber-500" />
                How to Dictate Plays:
              </span>
              <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] text-slate-400 leading-relaxed font-serif italic">
                <li>Say <span className="text-amber-400 font-mono not-italic font-bold">"move e2 to e4"</span> or <span className="text-amber-400 font-mono not-italic font-bold">"e2 e4"</span></li>
                <li>Pieces: <span className="text-amber-400 font-mono not-italic font-bold">"Knight to c3"</span>, <span className="text-amber-400 font-mono not-italic font-bold">"Bishop d2"</span></li>
                <li>Spells: <span className="text-amber-400 font-mono not-italic font-bold">"cast tempest"</span>, <span className="text-amber-400 font-mono not-italic font-bold">"cast Aegis"</span></li>
                <li>System: <span className="text-slate-300 font-mono not-italic font-bold">"reset board"</span>, <span className="text-slate-300 font-mono not-italic font-bold">"show lore"</span></li>
              </ul>
            </div>

            {/* Voice Command logs */}
            {voiceLog.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-white/10 pt-3">
                <span className="text-[10px] uppercase font-bold text-slate-450 tracking-widest">Speech Log (Last 3)</span>
                <div className="flex flex-col gap-1.5">
                  {voiceLog.slice(0, 3).map((log, i) => (
                    <div key={i} className="flex justify-between items-center text-xs font-mono py-1.5 px-3 rounded-xl bg-[#0c0e12]/60 border border-white/5">
                      <span className="text-slate-300 truncate max-w-[180px]">"{log.text}"</span>
                      <span className={log.success ? 'text-emerald-400 font-bold' : 'text-red-400 font-semibold'}>
                        {log.success ? '✓ Ok' : '✗ Failed'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </section>

        {/* Outer Grid Center Column: The Magical Chess Board workspace */}
        <section className="lg:col-span-5 flex flex-col items-center gap-6">
          
          {/* Main Board Container */}
          <div className="w-full flex flex-col gap-3.5 backdrop-blur-md bg-white/5 border border-white/10 rounded-3xl p-5 shadow-2xl relative shadow-[0_15px_35px_rgba(0,0,0,0.6)]">
            
            {/* Visual indicators */}
            <div className="flex justify-between items-center border-b border-white/10 pb-3 text-xs">
              <div className="flex items-center gap-1.5 font-mono text-slate-300">
                <Activity className="w-3.5 h-3.5 text-slate-400" />
                <span>ACTIVE THEME: <span className="text-amber-400 font-bold uppercase">{activeSkin.name}</span></span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-slate-400">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span className="uppercase font-semibold text-[10px] tracking-wide">Move turn: <span className="text-amber-400 font-bold">{turn.toUpperCase()}</span></span>
              </div>
            </div>

            {/* Check overlay / King alert warning */}
            {kingCheckedMessage && (
              <div className="bg-red-500/10 border border-red-500/20 p-2.5 text-center text-xs text-red-450 uppercase font-bold tracking-widest rounded-xl flex items-center justify-center gap-1.5 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                <ShieldAlert className="w-4 h-4 text-red-450" />
                {kingCheckedMessage}
              </div>
            )}

            {/* The Actual Chessboard render */}
            <div className={`aspect-square w-full rounded-2xl border-4 ${activeSkin.boardTheme.border} grid grid-cols-8 relative overflow-hidden shadow-2xl`}>
              
              {board.map((rowArr, rowIndex) =>
                rowArr.map((piece, colIndex) => {
                  const currentPos: Position = { row: rowIndex, col: colIndex };
                  const notationStr = posToNotation(currentPos);
                  
                  // Grid cell styling calculations
                  const isLightSquare = (rowIndex + colIndex) % 2 === 0;
                  const bgClass = isLightSquare ? activeSkin.boardTheme.lightSquare : activeSkin.boardTheme.darkSquare;
                  
                  // Check selection and highlight targets
                  const isSelected = selectedSquare && selectedSquare.row === rowIndex && selectedSquare.col === colIndex;
                  const isLegalTarget = legalTargetPos.some((pos) => pos.row === rowIndex && pos.col === colIndex);
                  
                  // Spell target highlight states
                  let isSpellTarget = false;
                  if (spellCastActive) {
                    const activeSpell = spells.find((s) => s.id === spellCastActive);
                    if (activeSpell?.id === "spell_tempest") {
                      if (!spellSourcePiece) {
                        // Phase 1: Highlight friendly pieces to select for swap
                        isSpellTarget = piece !== null && piece.color === "w";
                      } else {
                        // Phase 2: Highlight adjacent empty cells allowed
                        const rDiff = Math.abs(spellSourcePiece.row - rowIndex);
                        const cDiff = Math.abs(spellSourcePiece.col - colIndex);
                        isSpellTarget = piece === null && rDiff <= 1 && cDiff <= 1;
                      }
                    } else if (activeSpell?.id === "spell_aegis") {
                      isSpellTarget = piece !== null && piece.color === "w";
                    } else if (activeSpell?.id === "spell_transmute") {
                      isSpellTarget = piece !== null && piece.color === "w" && piece.type === "p";
                    }
                  }

                  return (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      id={`cell-${rowIndex}-${colIndex}`}
                      onClick={() => handleCellClick(rowIndex, colIndex)}
                      className={`relative aspect-square w-full flex items-center justify-center select-none cursor-pointer duration-150 group ${bgClass} 
                        ${isSelected ? activeSkin.boardTheme.selected : ""} 
                        ${isLegalTarget ? (piece ? activeSkin.boardTheme.highlightTarget : activeSkin.boardTheme.activeSquare) : ""}
                        ${isSpellTarget ? "ring-2 ring-cyan-400 ring-inset bg-cyan-950/40" : ""}
                      `}
                    >
                      {/* Interactive dot highlight for legal empty moves */}
                      {isLegalTarget && !piece && (
                        <div className={activeSkin.boardTheme.highlight} />
                      )}

                      {/* Render Piece Token */}
                      {piece && (
                        <motion.div
                          layoutId={`piece-${piece.id}`}
                          transition={{ type: "spring", stiffness: 220, damping: 25 }}
                          className={`w-[84%] h-[84%] rounded-full shadow-lg border flex items-center justify-center text-2xl font-serif font-extrabold relative transition-all duration-300 hover:scale-105 active:scale-95
                            ${
                              piece.color === "w"
                                ? "bg-gradient-to-b from-amber-50 to-amber-200 text-slate-800 border-amber-300 ring-1 ring-amber-100/30"
                                : "bg-gradient-to-b from-slate-900 to-stone-950 text-slate-100 border-slate-800 ring-1 ring-purple-500/20"
                            }
                            ${piece.isAegisProtected ? "ring-4 ring-yellow-400 animate-pulse border-yellow-500 shadow-[0_0_12px_rgba(234,179,8,0.6)]" : ""}
                            ${piece.isStunned ? "opacity-60 ring-2 ring-cyan-500 border-cyan-400 grayscale" : ""}
                          `}
                        >
                          {/* Symbolic chess glyph icon representation */}
                          {piece.type === "k" && (piece.color === "w" ? "♔" : "♚")}
                          {piece.type === "q" && (piece.color === "w" ? "♕" : "♛")}
                          {piece.type === "r" && (piece.color === "w" ? "♖" : "♜")}
                          {piece.type === "b" && (piece.color === "w" ? "♗" : "♝")}
                          {piece.type === "n" && (piece.color === "w" ? "♘" : "♞")}
                          {piece.type === "p" && (piece.color === "w" ? "♙" : "♟")}

                          {/* Mini shield marker if Aegis Protected */}
                          {piece.isAegisProtected && (
                            <span className="absolute -top-1 -right-1 bg-yellow-500 p-0.5 rounded-full border border-slate-950">
                              <Shield className="w-3.5 h-3.5 text-slate-950 fill-white" />
                            </span>
                          )}

                          {/* Mini visual indicator of piece color type labels */}
                          <span className="absolute bottom-0 text-[8px] opacity-45 uppercase font-mono tracking-tighter scale-75 select-none font-bold">
                            {piece.type}
                          </span>
                        </motion.div>
                      )}

                      {/* Display small row/col algebraic coordinates label in corners of borders cells */}
                      {colIndex === 0 && (
                        <span className="absolute top-0.5 left-0.5 text-[8px] font-mono text-slate-400 select-none opacity-40">
                          {8 - rowIndex}
                        </span>
                      )}
                      {rowIndex === 7 && (
                        <span className="absolute bottom-0.5 right-0.5 text-[8px] font-mono text-slate-400 select-none opacity-40">
                          {["a", "b", "c", "d", "e", "f", "g", "h"][colIndex]}
                        </span>
                      )}

                    </div>
                  );
                })
              )}

              {/* Loader overlay during Gemma calculations */}
              <AnimatePresence>
                {aiIsThinking && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-[#0c0e12]/85 backdrop-blur-md flex flex-col items-center justify-center gap-3.5 z-20 text-center px-4"
                  >
                    <div className="relative flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full border-4 border-purple-500/30 border-t-purple-500 animate-spin" />
                      <Flame className="w-6 h-6 text-purple-400 absolute animate-pulse" />
                    </div>
                    <div>
                      <p className="font-serif italic text-sm text-purple-200">"Gemma is weaving an obsidian response..."</p>
                      <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase font-semibold">Consulting AI Engine</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

            {/* Captured Pieces Graveyard Graverocks wrapper */}
            <div className="flex flex-col gap-3 mt-1.5 bg-white/5 rounded-2xl p-4 border border-white/5">
              
              <div className="flex justify-between items-center text-[9px] uppercase font-bold tracking-widest text-slate-400 font-sans">
                <span>Plundered obsidian (Gemma):</span>
                <span>Captured {graveyard.b.length} units</span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px] border-b border-white/5 pb-2.5">
                {graveyard.b.length === 0 ? (
                  <span className="text-xs text-slate-500 italic font-serif">No assets plundered yet.</span>
                ) : (
                  graveyard.b.map((p, i) => (
                    <span key={i} className="text-xl bg-[#0c0e12]/80 px-2 py-0.5 rounded-lg border border-white/5 text-amber-50">
                      {p.type === 'q' ? '♛' : p.type === 'r' ? '♜' : p.type === 'b' ? '♝' : p.type === 'n' ? '♞' : '♟'}
                    </span>
                  ))
                )}
              </div>

              <div className="flex justify-between items-center text-[9px] uppercase font-bold tracking-widest text-slate-400 font-sans mt-0.5">
                <span>Slain Alabaster (Player Losses):</span>
                <span>Shattered {graveyard.w.length} units</span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                {graveyard.w.length === 0 ? (
                  <span className="text-xs text-slate-500 italic font-serif">No friendly soldiers fallen. Excellent Command!</span>
                ) : (
                  graveyard.w.map((p, i) => (
                    <span key={i} className="text-xl bg-[#0c0e12]/80 px-2 py-0.5 rounded-lg border border-white/5 text-slate-500 line-through">
                      {p.type === 'q' ? '♕' : p.type === 'r' ? '♖' : p.type === 'b' ? '♗' : p.type === 'n' ? '♘' : '♙'}
                    </span>
                  ))
                )}
              </div>

            </div>

          </div>

          {/* Spell Cancel / Active target selection warning banner */}
          {spellCastActive && (
            <div className="w-full bg-cyan-500/10 border border-cyan-500/20 p-4 rounded-2xl flex items-center justify-between text-xs text-cyan-200">
              <span className="flex items-center gap-1.5 font-semibold animate-pulse">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Active Spell: {spells.find(s => s.id === spellCastActive)?.name}. Selecting game targets...
              </span>
              <button
                onClick={cancelSpellCasting}
                className="bg-cyan-500/20 text-cyan-150 hover:bg-cyan-500/30 hover:text-white px-3 py-1 rounded-xl border border-cyan-500/25 text-[10px] uppercase tracking-widest font-bold"
              >
                Cancel Cast
              </button>
            </div>
          )}

          {/* Game Over Modal Window display inside grid flow to fit iFrame constraints nicely */}
          <AnimatePresence>
            {gameResult.status && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full bg-white/5 border border-amber-500/40 p-6 rounded-3xl shadow-3xl text-center relative overflow-hidden backdrop-blur-xl"
              >
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl" />
                <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-3 animate-bounce" />
                
                <h3 className="text-2xl font-black font-serif bg-gradient-to-r from-amber-200 to-amber-550 bg-clip-text text-transparent uppercase tracking-wider">
                  {gameResult.status === "victory" ? "✨ Royal Victory! ✨" : "💀 Tactical defeat 💀"}
                </h3>
                
                <p className="text-sm mt-1 text-slate-350 leading-relaxed font-serif max-w-sm mx-auto italic">
                  "{gameResult.reason}"
                </p>

                {activeQuest && (
                  <div className="mt-4 bg-[#0c0e12]/80 border border-white/10 rounded-2xl p-4 text-xs max-w-md mx-auto">
                    <span className="text-slate-500 block font-sans text-[9px] uppercase tracking-widest font-bold">Active Quest Assessment:</span>
                    <span className="text-amber-400 font-serif font-black block mt-1 text-sm">{activeQuest.name}</span>
                    <span className="text-slate-300 block text-[11px] mt-1 leading-relaxed font-serif italic text-slate-400">
                      Objective: {activeQuest.objective}
                    </span>
                    <span className="text-indigo-400 block font-bold mt-2 text-[10px] uppercase tracking-wider">
                      {gameResult.status === "victory"
                        ? "Checking completed parameters... Claim your loot below!"
                        : "Unfortunately, quest completed rewards cannot be issued on defeat."}
                    </span>
                  </div>
                )}

                <div className="flex gap-3 justify-center mt-5">
                  <button
                    onClick={() => resetLiveMatch(activeQuest)}
                    className="bg-gradient-to-br from-amber-500 to-amber-700 text-slate-100 font-bold text-xs py-2 px-5 rounded-lg border border-amber-400 shadow-md transition hover:scale-105 active:scale-95"
                  >
                    Play Same Quest Again
                  </button>
                  <button
                    onClick={() => resetLiveMatch(null)}
                    className="bg-slate-800 text-slate-300 font-semibold text-xs py-2 px-4 rounded-lg border border-slate-700/85 transition hover:bg-slate-700"
                  >
                    Return to Map
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </section>

        {/* Outer Grid Right Column: Quests, Spells, Lore, Skins Tabs */}
        <section className="lg:col-span-3 backdrop-blur-md bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl flex flex-col gap-5 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
          
          {/* Navigation Tab list */}
          <div className="grid grid-cols-4 bg-[#0c0e12]/80 p-1.5 rounded-2xl border border-white/5">
            <button
              onClick={() => setActiveTab("quests")}
              className={`py-1.5 text-[10px] uppercase tracking-wider font-bold rounded-xl transition text-center ${
                activeTab === "quests" ? "bg-amber-500/10 text-amber-400 border border-amber-500/25" : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
              title="Adventure Quest parameters"
            >
              Quests
            </button>
            <button
              onClick={() => setActiveTab("spells")}
              className={`py-1.5 text-[10px] uppercase tracking-wider font-bold rounded-xl transition text-center ${
                activeTab === "spells" ? "bg-amber-500/10 text-amber-400 border border-amber-500/25" : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
              title="Magic spellbook grimoire"
            >
              Spells
            </button>
            <button
              onClick={() => setActiveTab("skins")}
              className={`py-1.5 text-[10px] uppercase tracking-wider font-bold rounded-xl transition text-center ${
                activeTab === "skins" ? "bg-amber-500/10 text-amber-400 border border-amber-500/25" : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
              title="Piece cosmetics and styles"
            >
              Skins
            </button>
            <button
              onClick={() => setActiveTab("lore")}
              className={`py-1.5 text-[10px] uppercase tracking-wider font-bold rounded-xl transition text-center ${
                activeTab === "lore" ? "bg-amber-500/10 text-amber-400 border border-amber-500/25" : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
              title="Fantasy chess history lore"
            >
              Lore
            </button>
          </div>

          {/* Active Tab Panel details container */}
          <div className="flex-1 overflow-y-auto max-h-[500px] scrollbar-thin">

            {/* TAB: QUESTS */}
            {activeTab === "quests" && (
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-800 pb-2">
                  <h4 className="text-sm font-bold text-slate-200">The Grand Map of Quests</h4>
                  <p className="text-xs text-slate-400">Complete challenges to plunders spells, skins, and lore entries.</p>
                </div>

                {quests.map((q) => (
                  <div
                    key={q.id}
                    className={`border rounded-xl p-3.5 flex flex-col gap-2 relative transition duration-150 ${
                      activeQuest?.id === q.id
                        ? "border-amber-500 bg-amber-950/20"
                        : "border-slate-800 hover:border-slate-700 bg-slate-950/40"
                    }`}
                  >
                    {/* Badge Completed */}
                    {q.completed ? (
                      <span className="absolute top-2 right-2 text-emerald-400 flex items-center gap-0.5 text-[10px] font-mono uppercase bg-emerald-950/40 border border-emerald-800/80 px-1.5 py-0.5 rounded">
                        <CheckCircle className="w-2.5 h-2.5" /> Checked
                      </span>
                    ) : (
                      <span className="absolute top-2 right-2 text-slate-500 text-[9px] font-mono uppercase">Unfinished</span>
                    )}

                    <div>
                      <h5 className="font-bold text-sm text-slate-200 pr-16">{q.name}</h5>
                      <span className="text-[10px] text-slate-400 font-serif leading-tight mt-0.5 block italic truncate">
                        "{q.storyIntro}"
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-snug bg-slate-950 p-2 rounded border border-slate-900/60 mt-1">
                      <strong className="text-slate-200">Objective:</strong> {q.description}
                    </p>

                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-900/80">
                      <span className="text-[10px] text-indigo-300 font-mono">
                        Loot: {q.rewardDesc}
                      </span>
                      
                      {!q.completed && activeQuest?.id !== q.id ? (
                        <button
                          onClick={() => resetLiveMatch(q)}
                          className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-2.5 py-1.5 rounded transition"
                        >
                          Forge Play
                        </button>
                      ) : activeQuest?.id === q.id ? (
                        <span className="text-xs text-amber-400 font-bold font-mono animate-pulse">Running...</span>
                      ) : (
                        <button
                          onClick={() => resetLiveMatch(q)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded transition"
                        >
                          Replay Match
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: SPELLS GRIMOIRE */}
            {activeTab === "spells" && (
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Arcane Spell grimoire</h4>
                    <p className="text-xs text-slate-400">Unlock spell strategies to override standard board rules.</p>
                  </div>
                  <button
                    onClick={() => setShowSpellsHelp(!showSpellsHelp)}
                    className="p-1 bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-700"
                    title="Spell guidance information"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>

                {/* Spell help guidelines explanation list */}
                {showSpellsHelp && (
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-300 flex flex-col gap-1.5">
                    <strong>Spells deployment rules:</strong>
                    <p className="text-slate-400 text-[11px] leading-tight">
                      To cast a spell, make sure you have unlocked it and possess sufficient mana points (which regenerate each turn by +1). Select a spell, then click target variables on the board. Spells take effect instantly but end your player turn.
                    </p>
                  </div>
                )}

                {spells.map((s) => (
                  <div
                    key={s.id}
                    className={`border rounded-xl p-3.5 flex flex-col gap-2 bg-slate-950/40 relative ${
                      s.unlocked ? "border-slate-800" : "border-slate-900 opacity-65"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-indigo-950 rounded border border-indigo-800 text-indigo-400">
                          {s.id === "spell_tempest" && <Wind className="w-4 h-4" />}
                          {s.id === "spell_aegis" && <ShieldAlert className="w-4 h-4" />}
                          {s.id === "spell_transmute" && <Zap className="w-4 h-4" />}
                          {s.id === "spell_chrono" && <RotateCcw className="w-4 h-4" />}
                        </div>
                        <h5 className="font-bold text-sm text-slate-200">{s.name}</h5>
                      </div>
                      <span className="text-xs bg-cyan-950 text-cyan-300 border border-cyan-800/80 px-2 py-0.5 rounded-full font-mono flex items-center gap-0.5">
                        <Zap className="w-3 h-3 fill-cyan-400 text-cyan-400" /> {s.cost} Mana
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-tight">{s.description}</p>

                    <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-900">
                      <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                        Target: {s.targetType.replace("_", " ")}
                      </span>

                      {s.unlocked ? (
                        s.id === "spell_chrono" ? (
                          <button
                            onClick={castChronoShift}
                            disabled={gameResult.status !== null || stats.mana < s.cost}
                            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs px-2.5 py-1 rounded transition"
                          >
                            Revert Time
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              if (stats.mana < s.cost) return;
                              setSpellCastActive(s.id);
                              setGemmaDialogue(`Aha! Readying ${s.name}. Click matching parameters on the chessboard grid.`);
                            }}
                            disabled={gameResult.status !== null || stats.mana < s.cost || spellCastActive === s.id}
                            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs px-2.5 py-1 rounded transition"
                          >
                            Cast Spell
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() => buySkinsOrSpells("spell", s.id, 100)}
                          className="bg-slate-850 hover:bg-slate-800 hover:text-amber-400 border border-slate-800 text-slate-300 font-bold text-xs px-2 py-1 rounded transition"
                        >
                          Locked: Buy 100g
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: COSMETIC SKINS */}
            {activeTab === "skins" && (
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-800 pb-2">
                  <h4 className="text-sm font-bold text-slate-200">The Royal Workshop</h4>
                  <p className="text-xs text-slate-400">Unlock realistic cosmetic themes for your chess files.</p>
                </div>

                {skins.map((sk) => (
                  <div
                    key={sk.id}
                    className={`border rounded-xl p-3.5 flex flex-col gap-2 bg-slate-950/40 relative ${
                      activeSkin.id === sk.id
                        ? "border-amber-500 bg-amber-950/30"
                        : "border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {/* Interactive circle showing theme colors */}
                        <div
                          className="w-4 h-4 rounded-full border border-slate-700"
                          style={{ backgroundColor: sk.previewColor }}
                        />
                        <h5 className="font-bold text-sm text-slate-200">{sk.name}</h5>
                      </div>

                      {activeSkin.id === sk.id && (
                        <span className="text-[10px] text-amber-400 font-mono font-bold uppercase bg-amber-950 border border-amber-800 px-1.5 py-0.5 rounded">
                          Active Layout
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-tight">{sk.description}</p>

                    <div className="flex justify-end mt-2 pt-2 border-t border-slate-900">
                      {sk.unlocked ? (
                        activeSkin.id !== sk.id ? (
                          <button
                            onClick={() => {
                              setActiveSkin(sk);
                              localStorage.setItem("chess_adventure_skin_id", sk.id);
                            }}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-amber-300 font-bold text-xs px-2.5 py-1 rounded transition"
                          >
                            Equip Layout
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500 italic">Equipped</span>
                        )
                      ) : (
                        <button
                          onClick={() => buySkinsOrSpells("skin", sk.id, 120)}
                          className="bg-amber-600/20 hover:bg-amber-650/40 text-amber-300 border border-amber-800/80 font-bold text-xs px-3 py-1 rounded transition"
                        >
                          Claim with 120g
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: LORE */}
            {activeTab === "lore" && (
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-800 pb-2">
                  <h4 className="text-sm font-bold text-slate-200">The Archives of Alabaster</h4>
                  <p className="text-xs text-slate-400">Chronicles of the ancient wars on the marble granite slate.</p>
                </div>

                {lore.map((l) => (
                  <div
                    key={l.id}
                    className={`border rounded-xl p-4 flex flex-col gap-2.5 relative bg-slate-950/40 ${
                      l.unlocked ? "border-slate-850" : "border-slate-900 border-dashed opacity-60"
                    }`}
                  >
                    {l.unlocked ? (
                      <>
                        <div className="border-b border-slate-900 pb-1.5">
                          <span className="text-[10px] text-amber-400 font-mono uppercase tracking-widest block">
                            {l.chapter}
                          </span>
                          <h5 className="font-bold text-sm text-slate-200 mt-0.5">{l.title}</h5>
                        </div>
                        
                        <p className="text-xs text-slate-300 font-serif leading-relaxed italic text-justify pl-1 bg-[#020617]/50 p-2 rounded">
                          "{l.body}"
                        </p>

                        <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono mt-1 pt-1.5 border-t border-slate-900">
                          <span>Recorded: {l.date}</span>
                          <span className="italic">Uncovered Chronicles</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-6">
                        <BookOpen className="w-7 h-7 text-slate-700 mx-auto mb-2" />
                        <h5 className="font-bold text-xs text-slate-400 font-mono">Chronicle Chapter Closed</h5>
                        <p className="text-[10px] text-slate-500 mt-1 max-w-[180px] mx-auto">
                          Unlock this section of history by winning the corresponding Adventure map quest.
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>

          {/* Quick Help Link */}
          <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-[10px] font-mono text-slate-500">
            <span>Server Build: Active v1.1</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Gemma Node Online
            </span>
          </div>

        </section>

      </main>

    </div>
  );
}
