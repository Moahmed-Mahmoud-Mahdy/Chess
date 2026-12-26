import type { PieceSymbol, Color, Square } from 'chess.js';

export type Language = 'ar' | 'en';

export type BossId = 'desert' | 'water' | 'ice' | 'time' | 'volcano' | 'shadow';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'nightmare';

export type GameMode = 'boss' | 'local2p' | 'online';

export type ShieldMode = 'pure' | 'shield';

export type BoardThemeId = 'classic' | 'walnut' | 'slate' | 'tournament';

export type ActiveNavTab = 'home' | 'bosses' | 'online' | 'local2p' | 'compendium';

export type PvpPowerId = BossId | 'lightning' | 'shield' | 'trap';

export type OnlineRulesMode = 'classic' | 'powers';

export type OnlineRole = 'host' | 'guest';

export type OnlineConnectionStatus = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'error';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface BossDifficultyConfig {
  elo: number;
  aiDepth: number;
  aiRandomness: number; // probability of picking a suboptimal move (0..0.45)
  cooldownSec: number; // seconds between cheats
  telegraphSec: number; // warning seconds before cheat strikes
  durationSec: number; // active duration for timed cheats (sandstorm, lava, etc.)
  intensity: number; // number of pieces/tiles affected or severity tier 1..4
  summary: LocalizedText;
}

export interface BossDialogue {
  intro: LocalizedText[];
  telegraph: LocalizedText[];
  cheatActivated: LocalizedText[];
  cheatBlocked: LocalizedText[];
  bossCapture: LocalizedText[];
  playerCapture: LocalizedText[];
  bossWinning: LocalizedText[];
  bossLosing: LocalizedText[];
  bossVictory: LocalizedText[];
  playerVictory: LocalizedText[];
}

export interface BossDefinition {
  id: BossId;
  name: LocalizedText;
  title: LocalizedText;
  element: LocalizedText;
  cheatName: LocalizedText;
  cheatShort: LocalizedText;
  cheatDescription: LocalizedText;
  accentColor: string;
  accentSoft: string;
  boardTint: string;
  badgeIcon: string;
  difficulties: Record<Difficulty, BossDifficultyConfig>;
  dialogue: BossDialogue;
}

export interface TelegraphState {
  bossId: BossId;
  cheatKind:
    | 'sandstorm'
    | 'water_steal'
    | 'ice_freeze'
    | 'time_rewind'
    | 'time_double'
    | 'volcano_lava'
    | 'shadow_mirage';
  secondsLeft: number;
  totalSeconds: number;
  targetSquares: Square[]; // squares highlighted during warning
  dangerSquare?: Square; // piece-threatening target (e.g., water steal or volcano eruption under piece)
  label: LocalizedText;
}

export interface FrozenPiece {
  square: Square;
  turnsLeft: number;
  ownerColor?: Color; // default 'w' in boss mode; 'w' or 'b' in online PvP
}

export interface LavaTile {
  square: Square;
  expiresAt: number; // timestamp ms
  totalMs: number;
  blockedColor?: Color; // default 'w' in boss mode; 'w' or 'b' in online PvP
}

export interface PhantomClone {
  square: Square;
  piece: PieceSymbol;
  color: Color;
  shimmerOpacity: number; // subtle visual cue on lower boss difficulties; 1 in PvP
  isPvp?: boolean; // true for Online PvP mirages (100% indistinguishable to opponent & movable by owner)
}

export interface ShieldedPiece {
  square: Square;
  turnsLeft: number; // decrements after opponent completes their move
  ownerColor: Color;
}

export interface HiddenTrap {
  square: Square;
  ownerColor: Color; // invisible to opponent; triggers when opponent lands on this square
}

export interface ActiveCheatEffects {
  // Desert
  sandstormUntil: number | null; // timestamp ms
  sandstormTotalMs: number;
  sandstormRows: number; // 4 rows (ranks 5..8) or 5 rows on nightmare (ranks 4..8)
  sandstormHideLastMove: boolean;
  sandstormCaster?: Color; // default 'b' (Boss); in PvP can be 'w' or 'b'
  // Ice
  frozenPieces: FrozenPiece[];
  // Volcano
  lavaTiles: LavaTile[];
  // Shadow
  phantomClones: PhantomClone[];
  // Shield (PvP Aegis Shield)
  shieldedPieces: ShieldedPiece[];
  // Trap (PvP Hidden Stasis Trap)
  hiddenTraps: HiddenTrap[];
  // Time
  doubleTurnPending: boolean;
  // Transient visual burst FX
  lastBurst?: {
    id: number;
    kind:
      | 'sandstorm'
      | 'water_steal'
      | 'water_slide'
      | 'ice_freeze'
      | 'time_rewind'
      | 'time_double'
      | 'volcano_lava'
      | 'volcano_burn'
      | 'shadow_mirage'
      | 'shadow_swap'
      | 'illusion_poof'
      | 'shield_block'
      | 'lightning_swap'
      | 'aegis_shield'
      | 'trap_plant'
      | 'trap_trigger';
    squares: Square[];
    timestamp: number;
    ownerColor?: Color;
  };
}

export interface PowerTargetingState {
  powerId: PvpPowerId;
  step: 'pick_source' | 'pick_dest' | 'pick_squares' | 'pick_piece_and_squares';
  sourceSquare?: Square;
  selectedSquares: Square[];
  maxSquares: number;
  miragePiece: PieceSymbol;
  miragePieces?: PieceSymbol[]; // per-square piece type for Plant Mirage
}

export interface OnlineLobbyState {
  roomId: string;
  rulesMode: OnlineRulesMode;
  timeControlSec: number;
  maxPowersPerPlayer: number;
  hostColor: Color; // usually 'w'
  hostPowers: PvpPowerId[];
  guestPowers: PvpPowerId[];
  hostReady: boolean;
  guestReady: boolean;
  hostName: string;
  guestName: string;
}

export type OnlinePacket =
  | { type: 'HELLO'; name: string }
  | { type: 'LOBBY_SYNC'; lobby: OnlineLobbyState }
  | { type: 'GUEST_UPDATE'; powers: PvpPowerId[]; ready: boolean; name: string }
  | { type: 'START_MATCH'; lobby: OnlineLobbyState; startedAt: number }
  | {
      type: 'MOVE';
      from: Square;
      to: Square;
      promotion?: PieceSymbol;
      whiteClock: number;
      blackClock: number;
    }
  | {
      type: 'POWER_CAST';
      caster: Color;
      powerId: PvpPowerId;
      sourceSquare?: Square;
      targetSquares: Square[];
      miragePiece?: PieceSymbol;
      miragePieces?: PieceSymbol[];
      whiteClock: number;
      blackClock: number;
    }
  | {
      type: 'MIRAGE_MOVE';
      from: Square;
      to: Square;
      whiteClock: number;
      blackClock: number;
    }
  | {
      type: 'MIRAGE_POOF';
      square: Square;
    }
  | {
      type: 'LAVA_CHECKMATE';
      winner: Color;
    }
  | { type: 'RESIGN'; loser: Color }
  | { type: 'REMATCH_REQUEST' }
  | { type: 'BACK_TO_LOBBY' };

export interface CheatLogEntry {
  id: string;
  moveNumber: number;
  type: 'cheat' | 'shield' | 'illusion' | 'burn';
  text: LocalizedText;
  accentColor: string;
}

export interface MoveRecord {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  captured?: PieceSymbol;
  fenAfter: string;
}

export interface AnimatedMoveFx {
  id: number;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: { piece: PieceSymbol; color: Color; square: Square };
  castleRook?: { from: Square; to: Square };
  skipSlide?: boolean;
}

export interface GameOverState {
  winner: 'w' | 'b' | 'draw';
  reason:
    | 'checkmate'
    | 'lava_checkmate'
    | 'stalemate'
    | 'timeout'
    | 'resign'
    | 'repetition'
    | 'insufficient'
    | 'fifty_move';
}

export interface BossVictoryRecord {
  pureCleared: boolean;
  shieldCleared: boolean;
  bestTimeSec?: number;
}

export type ProgressMap = Partial<Record<BossId, Partial<Record<Difficulty, BossVictoryRecord>>>>;

export interface MatchSettings {
  mode: GameMode;
  bossId: BossId;
  difficulty: Difficulty;
  shieldMode: ShieldMode;
  timeControlSec: number; // e.g., 600 (10 min), 300 (5 min), 900 (15 min)
  local2pHazardBoss: BossId | null; // optional boss hazard in 2P mode
}

export interface BoardTheme {
  id: BoardThemeId;
  name: LocalizedText;
  light: string;
  dark: string;
  highlightLight: string;
  highlightDark: string;
  selected: string;
}
