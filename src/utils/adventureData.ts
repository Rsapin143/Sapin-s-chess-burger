import { Quest, Spell, LoreEntry, CosmeticSkin, GameStats } from "../types";

export const INITIAL_STATS: GameStats = {
  gold: 150,
  mana: 5,
  maxMana: 10,
  totalGames: 0,
  questsCompleted: 0,
  voiceCommandsCount: 0,
  spellsCastCount: 0,
};

export const INITIAL_QUESTS: Quest[] = [
  {
    id: "quest_knight",
    name: "The Knight's Charge",
    description: "Defeat Gemma where a Knight delivers either the final checkmate, or coordinates a crucial capture. Max 15 moves.",
    objective: "Deliver checkmate or capture within 15 turns; finish with a Knight in a prominent active position.",
    rewardDesc: "Spell: Tempest Gale, Skin: Obsidian Star, Lore: Section I",
    rewardType: "spell",
    rewardId: "spell_tempest",
    completed: false,
    storyIntro: "Gemma's shadow vanguard has fortified the Whispering Marshes. Standard foot soldiers will sink, but the Oakhaven Cavalry can leap over their lines to strike the black monarch."
  },
  {
    id: "quest_aegis",
    name: "Shield of the Sovereign",
    description: "Defeat Gemma in a match where your King is never placed in check a single time.",
    objective: "Defeat Gemma with 0 check incidents on your King.",
    rewardDesc: "Spell: Aegis Bastion, Skin: Royal Gold, Lore: Section II",
    rewardType: "skin",
    rewardId: "skin_celestial",
    completed: false,
    storyIntro: "The Shadow Tactician Gemma has sent specialized phantom assassins to pierce our defenses. You must organize an unbreakable phalanx and keep our King's armor pure and untouched."
  },
  {
    id: "quest_pawn",
    name: "The Scout's Ascension",
    description: "Successfully promote at least one Pawn to a Queen and win the match against Gemma.",
    objective: "Promote any White Pawn on row 0 and win.",
    rewardDesc: "Spell: Alchemical Transmute, Skin: Ruby Crimson, Lore: Section III",
    rewardType: "lore",
    rewardId: "lore_scouts",
    completed: false,
    storyIntro: "From humble recruits, absolute lords of war arise. Escort a scout past Gemma's heavy Rook barriers into the golden citadel to crown a new Empress."
  },
  {
    id: "quest_empress",
    name: "Queen's Immortality",
    description: "Achieve victory against Gemma's army without your Queen ever being captured.",
    objective: "Protect your White Queen and win the game.",
    rewardDesc: "Spell: Chrono Shift, Skin: Dark Opal, Lore: Section IV",
    rewardType: "spell",
    rewardId: "spell_chrono",
    completed: false,
    storyIntro: "The Archmage Queen leads the battle-front of the Realm. She is central to our survival. Keep her pristine and safe from underhanded toxic traps while you launch a final counterattack."
  }
];

export const ALL_SPELLS: Spell[] = [
  {
    id: "spell_tempest",
    name: "Tempest Gale",
    description: "Swap any of your pieces with an adjacent empty square. Instantly reposition key offensive vectors.",
    cost: 3,
    icon: "Wind",
    targetType: "friendly",
    unlocked: true, // Default loaded
  },
  {
    id: "spell_aegis",
    name: "Aegis Bastion",
    description: "Imbue any friendly piece with a magical golden shield. It cannot be captured on the enemy's next capture attempt! (Shield absorbs the capture, enemy is stopped but your piece remains alive).",
    cost: 4,
    icon: "ShieldAlert",
    targetType: "friendly",
    unlocked: false, // Unlocked via quest_aegis or gold
  },
  {
    id: "spell_transmute",
    name: "Alchemical Transmute",
    description: "Target your active Pawn and instantly transmute it into a Knight or Bishop directly on its tile! Saves travel distance.",
    cost: 5,
    icon: "Zap",
    targetType: "any_piece",
    unlocked: false, // Unlocked via quest_pawn
  },
  {
    id: "spell_chrono",
    name: "Chrono Shift",
    description: "Bridges the temporal gap. Revert the last move of the match (undo last turn) and restore 2 mana.",
    cost: 3,
    icon: "RotateCcw",
    targetType: "any_piece",
    unlocked: false, // Unlocked via quest_empress
  }
];

export const ALL_LORE: LoreEntry[] = [
  {
    id: "lore_intro",
    title: "The Great Cleavage",
    chapter: "Prologue: Origin of the Slate",
    body: "Before the chess kingdoms were carved, there was only the Pristine Marble Slate. Formed from cooled starlight and bedrock granite, it represents the absolute law of battle. Gemma, an ancient architect who grew bored of absolute peace, cast a shadow upon the dark tiles, breeding the Black pieces from Obsidian Flame, while the high sovereigns forged the Light pieces of Alabaster Gold.",
    quote: "'The Board does not bleed, it only remembers.' — Ancient Architect",
    date: "First Epoch",
    unlocked: true
  },
  {
    id: "lore_knights",
    title: "Oakhaven Cavalry",
    chapter: "Chapter I: The Iron Cavalry",
    body: "The Knights of Oakhaven are the only division who trained under dense canopy forests. While standard infantry must march sequentially, these rider commanders train their warhorses to leap high above heavy structures, clearing standard shields to strike critical flanks. When Gemma's shadow wizards materialized, the Oakhaven Cavalry was the only element that did not falter.",
    quote: "'A straight path leads to an ambush. We ride in curves.' — Sir Cedric the Agile",
    date: "Secundus Epoch",
    unlocked: false
  },
  {
    id: "lore_aegis",
    title: "The Bastion Aegis",
    chapter: "Chapter II: The Sovereign Shield",
    body: "To counter the swift, long-range sniper lines of Gemma's dark snipers, the high wizards bound golden mana strings around infantry armor. The Bastion Aegis creates a protective field that completely absorbs a heavy physical blow or a shadow spear capture, shattering the barrier harmlessly while preserving the defender's breath.",
    quote: "'The greatest wall is not built of stone, but of will.' — High Guard Galahad",
    date: "Tertius Epoch",
    unlocked: false
  },
  {
    id: "lore_scouts",
    title: "Unsung Recruits",
    chapter: "Chapter III: Vanguard Consorts",
    body: "Frequently overlooked, the frontline scouts carry small swords and wicker shields. Yet, the high law of the slate declares that if a single recruit reaches the far boundary of Gemma's abyss, they shall undergo the Alchemical Crown Ascension, gaining the unlimited scope and energy of the Empress Queen herself.",
    quote: "'Do not fear the giant. Fear the eight small scouts who walk in lockstep.' — General Alaric",
    date: "Quartus Epoch",
    unlocked: false
  },
  {
    id: "lore_empress",
    title: "The Monarch's Gambit",
    chapter: "Chapter IV: Empress Crown",
    body: "The sovereign Archmage Queen wears the Crown of Amethyst, which channels gravitational mana lines. She alone is granted permission to glide any distance on file, rank, or diagonal. Her demise is usually the preamble to total royal submission. Gemma seeks to lure her into heavy fortresses, yet she remains twice as elusive.",
    quote: "'If I fall, the kingdom folds like parchment.' — Queen Vivianna the Pure",
    date: "Final Epoch",
    unlocked: false
  }
];

export const ALL_SKINS: CosmeticSkin[] = [
  {
    id: "skin_default",
    name: "Alabaster Vanguard",
    description: "The standard Royal Chess pieces crafted in smooth Alabaster Ceramic and dark Slate Obsidian.",
    previewColor: "#e2e8f0",
    boardTheme: {
      lightSquare: "bg-[#e2e8f0] text-amber-900",
      darkSquare: "bg-[#475569] text-white",
      border: "border-slate-800 bg-slate-900",
      activeSquare: "bg-amber-100 border-amber-400 border-2",
      selected: "bg-teal-700/60 ring-2 ring-teal-400",
      highlight: "bg-emerald-500/45 scale-90 rounded-full",
      highlightTarget: "bg-rose-500/60 ring-2 ring-rose-400",
    },
    unlocked: true,
  },
  {
    id: "skin_celestial",
    name: "Sunlit Citadel",
    description: "Gilded royal pieces carved out of precious Sun-opal and gold leaf borders. Truly majestic.",
    previewColor: "#f59e0b",
    boardTheme: {
      lightSquare: "bg-[#fef3c7] text-[#78350f]",
      darkSquare: "bg-[#b45309] text-[#fef3c7]",
      border: "border-amber-800 bg-[#451a03]",
      activeSquare: "bg-yellow-200 border-yellow-500 border-2",
      selected: "bg-indigo-700/60 ring-2 ring-indigo-400",
      highlight: "bg-lime-500/50 scale-90 rounded-full",
      highlightTarget: "bg-orange-500/65 ring-2 ring-orange-500",
    },
    unlocked: false,
  },
  {
    id: "skin_ruby",
    name: "Ruby Crimson",
    description: "Precious Ruby bloodstones with iron cores, forged in the depths of Mount Pyre.",
    previewColor: "#ef4444",
    boardTheme: {
      lightSquare: "bg-[#fee2e2] text-[#991b1b]",
      darkSquare: "bg-[#7f1d1d] text-[#fee2e2]",
      border: "border-rose-950 bg-stone-950",
      activeSquare: "bg-red-400/40 border-rose-600 border-2",
      selected: "bg-amber-600/70 ring-2 ring-amber-400",
      highlight: "bg-yellow-400/50 scale-90 rounded-full",
      highlightTarget: "bg-white/80 ring-2 ring-red-600",
    },
    unlocked: false,
  },
  {
    id: "skin_amethyst",
    name: "Imperial Amethyst",
    description: "Rich royal violet gemstones cut into high fantasy silhouettes, infused with gravity mana.",
    previewColor: "#a855f7",
    boardTheme: {
      lightSquare: "bg-[#f3e8ff] text-[#6b21a8]",
      darkSquare: "bg-[#581c87] text-[#f3e8ff]",
      border: "border-purple-950 bg-slate-950",
      activeSquare: "bg-purple-300 border-purple-600 border-2",
      selected: "bg-emerald-600/70 ring-2 ring-emerald-400",
      highlight: "bg-cyan-400/50 scale-90 rounded-full",
      highlightTarget: "bg-pink-500/70 ring-2 ring-pink-500",
    },
    unlocked: false,
  }
];
