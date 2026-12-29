import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  AlertTriangle,
  ArrowUpDown,
  Clock,
  Crown,
  Download,
  Flag,
  Globe,
  ListOrdered,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ActiveCheatEffects,
  ActiveNavTab,
  AnimatedMoveFx,
  BoardThemeId,
  BossId,
  CheatLogEntry,
  Difficulty,
  GameMode,
  GameOverState,
  Language,
  LocalizedText,
  MoveRecord,
  OnlineConnectionStatus,
  OnlineLobbyState,
  OnlinePacket,
  OnlineRole,
  PhantomClone,
  PowerTargetingState,
  ProgressMap,
  PvpPowerId,
  ShieldMode,
  TelegraphState,
} from './types/game';
import { BOARD_THEMES, BOSSES, DIFFICULTY_META, pickDialogue } from './data/bosses';
import { createInitialCharges, PVP_POWER_ORDER, PVP_POWERS } from './data/pvpPowers';
import { t } from './data/i18n';
import {
  buildTelegraph,
  computeMaterialAndCaptured,
  createEmptyEffects,
  executeBossCheat,
  forceBlackTurnFen,
  getFilteredLegalMoves,
  PIECE_NAMES,
} from './engine/bossCheats';
import {
  buildTurnFlipFen,
  executePvpPower,
  getClonableOwnPieceSquares,
  getEnemyMiragePawnCaptureTargets,
  getMirageLegalTargets,
  getPvpFilteredLegalMoves,
  getValidEmptyTargetSquares,
  getValidFreezeTargets,
  getValidShieldTargets,
  getValidSlideDestinations,
  getValidSlideSources,
  getValidSwapPartners,
  getValidSwapSources,
  isLavaCheckmate,
} from './engine/pvpPowerEngine';
import { OnlineRoomTransport } from './network/onlineTransport';
import { computeBestMove, type AIRequest, type AIResponse } from './engine/chessAI';
import { soundEngine } from './utils/sound';
import { loadPrefs, loadProgress, recordBossVictory, savePrefs } from './utils/storage';
import { ChessBoard } from './components/ChessBoard';
import { PlayerBar, formatClock } from './components/PlayerBar';
import { BossAvatar } from './components/BossAvatar';
import { BossAmbientCanvas } from './components/BossAmbientCanvas';
import { BossSetupPanel } from './components/BossSetupPanel';
import { OnlineLobbyPanel } from './components/OnlineLobbyPanel';
import { PvpPowerBar } from './components/PvpPowerBar';
import { ActiveMatchPanel } from './components/ActiveMatchPanel';
import { Local2PPanel } from './components/Local2PPanel';
import { CompendiumView } from './components/CompendiumView';
import { GameOverModal } from './components/GameOverModal';
import { HomeLandingPage } from './components/HomeLandingPage';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { usePwaInstall } from './hooks/usePwaInstall';

interface RewindSnapshot {
  fen: string;
  moves: MoveRecord[];
  lastMove: { from: Square; to: Square } | null;
  phantomClones?: PhantomClone[];
}

export function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const pwa = usePwaInstall();

  // Read optional PWA home-screen shortcut (?tab=bosses or ?tab=online)
  const initialShortcutTab = useMemo((): ActiveNavTab => {
    if (typeof window === 'undefined') return 'home';
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'bosses' || tab === 'online' || tab === 'local2p' || tab === 'compendium') {
      return tab;
    }
    return 'home';
  }, []);

  // User preferences
  const [lang, setLang] = useState<Language>(initialPrefs.lang);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialPrefs.sound);
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(initialPrefs.boardTheme);
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());

  // Navigation & Setup State (starts on the Landing Home Page unless opened via PWA shortcut!)
  const [activeNav, setActiveNav] = useState<ActiveNavTab>(initialShortcutTab);
  const [matchLive, setMatchLive] = useState<boolean>(false);
  const [mode, setMode] = useState<GameMode>(
    initialShortcutTab === 'online'
      ? 'online'
      : initialShortcutTab === 'local2p'
      ? 'local2p'
      : 'boss',
  );
  const [bossId, setBossId] = useState<BossId>('desert');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [shieldMode, setShieldMode] = useState<ShieldMode>('shield');
  const [timeControlSec, setTimeControlSec] = useState<number>(600);

  // Board-Only Focus Mode, Mobile Match Sheet & Free Zoom State
  const [boardOnly, setBoardOnly] = useState<boolean>(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [showBarsInBoardOnly, setShowBarsInBoardOnly] = useState<boolean>(false);
  const [boardZoom, setBoardZoom] = useState<number>(1);
  const boardWheelRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Live Match Chess State
  const chessRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(() => chessRef.current.fen());
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [animatedMove, setAnimatedMove] = useState<AnimatedMoveFx | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);
  const [gameOver, setGameOver] = useState<GameOverState | null>(null);

  // Clocks & Real-time Tick
  const [whiteClock, setWhiteClock] = useState<number>(600);
  const [blackClock, setBlackClock] = useState<number>(600);
  const [now, setNow] = useState<number>(() => Date.now());
  const [hasFirstMovePlayed, setHasFirstMovePlayed] = useState<boolean>(false);
  const matchStartTimeRef = useRef<number>(Date.now());

  // Boss Cheat State
  const [effects, setEffects] = useState<ActiveCheatEffects>(() => createEmptyEffects());
  const [telegraph, setTelegraph] = useState<TelegraphState | null>(null);
  const [cheatCooldownSec, setCheatCooldownSec] = useState<number>(25);
  const [cheatMaxCooldownSec, setCheatMaxCooldownSec] = useState<number>(45);
  const [shieldsLeft, setShieldsLeft] = useState<number>(2);
  const [cheatLogs, setCheatLogs] = useState<CheatLogEntry[]>([]);
  const [bossMood, setBossMood] = useState<'neutral' | 'cheating' | 'angry' | 'winning'>('neutral');
  const [bossMessage, setBossMessage] = useState<LocalizedText>(() =>
    pickDialogue(BOSSES.desert, 'intro'),
  );
  const [isBossThinking, setIsBossThinking] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: LocalizedText; color?: string } | null>(null);

  // Online Multiplayer & PvP Targeted Powers State
  const [localName, setLocalName] = useState<string>(() => (initialPrefs.lang === 'ar' ? 'لاعب 1' : 'Player'));
  const [onlineStatus, setOnlineStatus] = useState<OnlineConnectionStatus>('idle');
  const [onlineRole, setOnlineRole] = useState<OnlineRole | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineLobby, setOnlineLobby] = useState<OnlineLobbyState>({
    roomId: '',
    rulesMode: 'powers',
    timeControlSec: 600,
    maxPowersPerPlayer: 1,
    hostColor: 'w',
    hostPowers: ['water'],
    guestPowers: ['ice'],
    hostReady: true,
    guestReady: false,
    hostName: initialPrefs.lang === 'ar' ? 'لاعب 1' : 'Host',
    guestName: initialPrefs.lang === 'ar' ? 'صاحبك' : 'Friend',
  });
  const [myPowerCharges, setMyPowerCharges] = useState<Partial<Record<PvpPowerId, number>>>({});
  const [usedPowerThisTurn, setUsedPowerThisTurn] = useState<boolean>(false);
  const [powerTargeting, setPowerTargeting] = useState<PowerTargetingState | null>(null);

  const transportRef = useRef<OnlineRoomTransport | null>(null);
  const onlineRoleRef = useRef<OnlineRole | null>(onlineRole);
  const onlineLobbyRef = useRef<OnlineLobbyState>(onlineLobby);
  const localNameRef = useRef<string>(localName);
  const whiteClockRef = useRef<number>(whiteClock);
  const blackClockRef = useRef<number>(blackClock);
  const onlineRewindRef = useRef<Record<Color, RewindSnapshot | null>>({ w: null, b: null });

  onlineRoleRef.current = onlineRole;
  onlineLobbyRef.current = onlineLobby;
  localNameRef.current = localName;
  whiteClockRef.current = whiteClock;
  blackClockRef.current = blackClock;

  const myOnlineColor: Color = useMemo(() => {
    if (onlineRole === 'guest') {
      return onlineLobby.hostColor === 'w' ? 'b' : 'w';
    }
    return onlineLobby.hostColor;
  }, [onlineLobby.hostColor, onlineRole]);

  const myOnlineColorRef = useRef<Color>(myOnlineColor);
  myOnlineColorRef.current = myOnlineColor;

  const myPvpPowers = useMemo(
    () => (onlineRole === 'guest' ? onlineLobby.guestPowers : onlineLobby.hostPowers),
    [onlineLobby.guestPowers, onlineLobby.hostPowers, onlineRole],
  );

  // Refs synced for 100ms loop & async AI callbacks
  const sessionRef = useRef<number>(0);
  const workerRef = useRef<Worker | null>(null);
  const aiReqIdRef = useRef<number>(0);
  const cheatCounterRef = useRef<number>(0);
  const rewindSnapshotRef = useRef<RewindSnapshot | null>(null);
  const effectsRef = useRef<ActiveCheatEffects>(effects);
  const telegraphRef = useRef<TelegraphState | null>(telegraph);
  const cooldownRef = useRef<number>(cheatCooldownSec);
  const movesRef = useRef<MoveRecord[]>(moves);
  const gameOverRef = useRef<GameOverState | null>(gameOver);
  const matchLiveRef = useRef<boolean>(matchLive);
  const hasFirstMoveRef = useRef<boolean>(hasFirstMovePlayed);
  const modeRef = useRef<GameMode>(mode);
  const bossIdRef = useRef<BossId>(bossId);
  const difficultyRef = useRef<Difficulty>(difficulty);
  const shieldModeRef = useRef<ShieldMode>(shieldMode);

  effectsRef.current = effects;
  telegraphRef.current = telegraph;
  cooldownRef.current = cheatCooldownSec;
  movesRef.current = moves;
  gameOverRef.current = gameOver;
  matchLiveRef.current = matchLive;
  hasFirstMoveRef.current = hasFirstMovePlayed;
  modeRef.current = mode;
  bossIdRef.current = bossId;
  difficultyRef.current = difficulty;
  shieldModeRef.current = shieldMode;

  const boss = BOSSES[bossId];
  const boardTheme = useMemo(
    () => BOARD_THEMES.find((bt) => bt.id === boardThemeId) ?? BOARD_THEMES[0],
    [boardThemeId],
  );

  // Track viewport size for pixel-exact board zoom scaling
  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const clampZoom = useCallback((val: number) => Math.min(2.2, Math.max(0.55, Number(val.toFixed(2)))), []);

  const adjustZoom = useCallback(
    (delta: number) => {
      setBoardZoom((prev) => clampZoom(prev + delta));
    },
    [clampZoom],
  );

  // Keyboard shortcuts: Esc cancels power targeting or exits Board-Only; +/-/0 control zoom
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (powerTargeting) {
          setPowerTargeting(null);
        } else if (boardOnly) {
          setBoardOnly(false);
        }
      } else if ((e.key === '+' || e.key === '=') && (boardOnly || e.ctrlKey)) {
        e.preventDefault();
        adjustZoom(0.1);
      } else if (e.key === '-' && (boardOnly || e.ctrlKey)) {
        e.preventDefault();
        adjustZoom(-0.1);
      } else if (e.key === '0' && (boardOnly || e.ctrlKey)) {
        e.preventDefault();
        setBoardZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjustZoom, boardOnly, powerTargeting]);

  // Base board pixel size (100% zoom) adapts cleanly across phones, tablets, laptops & desktops
  const baseBoardPx = useMemo(() => {
    const w = viewportSize.w;
    const h = viewportSize.h;
    const isPhone = w <= 600;
    const isStacked = w <= 980;
    const isCompactDesktop = w > 980 && w < 1200;
    const gaugeReserve = !boardOnly && mode === 'boss' ? (isPhone ? 22 : 30) : 0;

    if (boardOnly) {
      const verticalReserve = showBarsInBoardOnly
        ? isPhone
          ? 164
          : 174
        : isPhone
        ? 82
        : 74;
      const sideReserve = isPhone ? 16 : 48;
      return Math.max(248, Math.min(h - verticalReserve, w - sideReserve));
    }

    if (isPhone) {
      if (matchLive && h > 500) {
        // Zero-scroll native phone match screen:
        // top bar (44) + 2 player bars (92) + live tactical strip (56/82/30) + fixed bottom dock (58) + gaps (28)
        const maxW = w - 12 - gaugeReserve;
        const verticalChrome = mode === 'local2p' ? 250 : powerTargeting ? 306 : 276;
        const maxH = h - verticalChrome;
        return Math.max(224, Math.min(maxW, maxH, 540));
      }
      const maxW = w - 16 - gaugeReserve;
      const maxH = h < 540 ? h - 130 : Math.max(260, h - 224);
      return Math.max(244, Math.min(maxW, maxH, 540));
    }

    if (isStacked) {
      const maxW = Math.min(w - 32, 580) - gaugeReserve;
      const maxH = h < 540 ? h - 118 : h - 200;
      return Math.max(248, Math.min(maxW, maxH, 560));
    }

    const railW = isCompactDesktop ? 156 : 186;
    const panelW = isCompactDesktop
      ? Math.min(336, Math.max(296, w * 0.3))
      : Math.min(384, Math.max(326, w * 0.31));
    const maxW = w - railW - panelW - 64 - gaugeReserve;
    const maxH = h - 184;
    return Math.max(300, Math.min(maxW, maxH, 620));
  }, [boardOnly, matchLive, mode, powerTargeting, showBarsInBoardOnly, viewportSize]);

  const zoomedBoardPx = Math.round(baseBoardPx * boardZoom);

  const handleResizeByPx = useCallback(
    (deltaPx: number) => {
      if (baseBoardPx <= 0) return;
      setBoardZoom((prev) => clampZoom((prev * baseBoardPx + deltaPx) / baseBoardPx));
    },
    [baseBoardPx, clampZoom],
  );

  // Attach non-passive wheel listener on board container for smooth, warning-free wheel zoom
  useEffect(() => {
    const el = boardWheelRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (boardOnly ? !e.shiftKey : e.ctrlKey) {
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.08 : -0.08;
        adjustZoom(step);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [adjustZoom, boardOnly, activeNav]);

  // Sync HTML dir/lang, title, and preferences
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'شطرنج الزعماء — تحدّي الغشاشين'
        : 'BossChess — Cheating Bosses Chess';
    soundEngine.enabled = soundEnabled;
    savePrefs({ lang, sound: soundEnabled, boardTheme: boardThemeId });
  }, [lang, soundEnabled, boardThemeId]);

  // Spawn Web Worker for non-blocking AI search
  useEffect(() => {
    try {
      const worker = new Worker(new URL('./engine/aiWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
    }
  }, []);

  const showToast = useCallback((text: LocalizedText, color?: string) => {
    setToast({ text, color });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const finishGame = useCallback(
    (result: GameOverState) => {
      if (gameOverRef.current) return;
      gameOverRef.current = result;
      setGameOver(result);
      setIsBossThinking(false);
      setTelegraph(null);
      telegraphRef.current = null;

      if (modeRef.current === 'boss') {
        const curBoss = BOSSES[bossIdRef.current];
        if (result.winner === 'w') {
          soundEngine.playVictory();
          setBossMood('angry');
          setBossMessage(pickDialogue(curBoss, 'playerVictory'));
          const elapsed = Math.max(1, Math.round((Date.now() - matchStartTimeRef.current) / 1000));
          const updated = recordBossVictory(
            bossIdRef.current,
            difficultyRef.current,
            shieldModeRef.current,
            elapsed,
          );
          setProgress(updated);
        } else if (result.winner === 'b') {
          soundEngine.playDefeat();
          setBossMood('winning');
          setBossMessage(pickDialogue(curBoss, 'bossVictory'));
        } else {
          soundEngine.playCheck();
        }
      } else {
        soundEngine.playVictory();
      }
    },
    [],
  );

  const checkChessGameOver = useCallback(
    (
      chess: Chess,
      fxOverride?: ActiveCheatEffects,
      timestamp?: number,
      broadcastLavaMate = false,
    ): boolean => {
      if (chess.isCheckmate()) {
        const winner: Color = chess.turn() === 'w' ? 'b' : 'w';
        finishGame({ winner, reason: 'checkmate' });
        return true;
      }
      const fx = fxOverride ?? effectsRef.current;
      const ts = timestamp ?? Date.now();
      if (isLavaCheckmate(chess, fx, ts)) {
        const winner: Color = chess.turn() === 'w' ? 'b' : 'w';
        const lavaMateMsg: LocalizedText = {
          ar: '🔥 كش مات في بيت النار! الملك اتحاصر بالحمم بدون أي مهرب أو تضحية!',
          en: '🔥 Lava Ring Checkmate! The King is trapped in fire with no escape or block!',
        };
        soundEngine.playVolcano();
        showToast(lavaMateMsg, '#e85d2a');
        setCheatLogs((prev) => [
          ...prev,
          {
            id: `${ts}-lavamate`,
            moveNumber: Math.max(1, Math.ceil(movesRef.current.length / 2)),
            type: 'burn',
            text: lavaMateMsg,
            accentColor: '#e85d2a',
          },
        ]);
        if (broadcastLavaMate && modeRef.current === 'online') {
          transportRef.current?.send({ type: 'LAVA_CHECKMATE', winner });
        }
        finishGame({ winner, reason: 'lava_checkmate' });
        return true;
      }
      if (chess.isStalemate()) {
        finishGame({ winner: 'draw', reason: 'stalemate' });
        return true;
      }
      if (chess.isThreefoldRepetition()) {
        finishGame({ winner: 'draw', reason: 'repetition' });
        return true;
      }
      if (chess.isInsufficientMaterial()) {
        finishGame({ winner: 'draw', reason: 'insufficient' });
        return true;
      }
      if (chess.isDraw()) {
        finishGame({ winner: 'draw', reason: 'fifty_move' });
        return true;
      }
      return false;
    },
    [finishGame, showToast],
  );

  // Ensure Freeze or Lava never causes an illegal soft-lock for the side to move
  // (while preserving genuine Lava Checkmate when the King is in check with no non-lava escape or sacrifice!)
  const preventSoftLock = useCallback(
    (chess: Chess, curEffects: ActiveCheatEffects, timestamp: number): ActiveCheatEffects => {
      if (chess.isGameOver()) return curEffects;
      const turn = chess.turn();
      if (modeRef.current === 'boss' && turn !== 'w') return curEffects;
      const allMoves = chess.moves();
      if (allMoves.length === 0) return curEffects;

      // If the King is in check and EVERY chess defense lands on active lava -> Lava Checkmate!
      // Never extinguish the lava in this case.
      if (isLavaCheckmate(chess, curEffects, timestamp)) {
        return curEffects;
      }

      const checkFiltered = (fx: ActiveCheatEffects) =>
        modeRef.current === 'online'
          ? getPvpFilteredLegalMoves(chess, fx, timestamp).moves
          : getFilteredLegalMoves(chess, fx, timestamp).moves;

      if (checkFiltered(curEffects).length > 0) return curEffects;

      const patched: ActiveCheatEffects = {
        ...curEffects,
        frozenPieces: [...curEffects.frozenPieces],
        lavaTiles: [...curEffects.lavaTiles],
        shieldedPieces: [...(curEffects.shieldedPieces ?? [])],
        hiddenTraps: [...(curEffects.hiddenTraps ?? [])],
      };

      if (patched.frozenPieces.some((f) => (f.ownerColor ?? 'w') === turn)) {
        patched.frozenPieces = patched.frozenPieces.filter((f) => (f.ownerColor ?? 'w') !== turn);
        showToast(
          { ar: 'الضغط الشديد كسر الجليد عن القطع!', en: 'Emergency pressure shattered the ice!' },
          '#69b8f5',
        );
      }
      if (checkFiltered(patched).length === 0 && patched.lavaTiles.some((l) => (l.blockedColor ?? 'w') === turn)) {
        patched.lavaTiles = patched.lavaTiles.filter((l) => (l.blockedColor ?? 'w') !== turn);
        showToast(
          { ar: 'خمدت الحمم لفتح طريق للملك!', en: 'Lava cooled down to clear a legal path!' },
          '#e85d2a',
        );
      }
      if (checkFiltered(patched).length === 0 && patched.shieldedPieces.some((s) => s.ownerColor !== turn)) {
        patched.shieldedPieces = patched.shieldedPieces.filter((s) => s.ownerColor === turn);
        showToast(
          { ar: 'الكش الشديد كسر درع الحصن!', en: 'Check pressure shattered the Aegis Shield!' },
          '#2dd4bf',
        );
      }
      return patched;
    },
    [showToast],
  );

  // Request Boss AI move via Web Worker (or fallback)
  const triggerBossMove = useCallback(
    (sessionToken: number, avoidCheck = false) => {
      if (sessionToken !== sessionRef.current) return;
      if (gameOverRef.current || !matchLiveRef.current || modeRef.current !== 'boss') return;
      const chess = chessRef.current;
      if (chess.turn() !== 'b') return;

      setIsBossThinking(true);
      const curBoss = BOSSES[bossIdRef.current];
      const cfg = curBoss.difficulties[difficultyRef.current];
      const req: AIRequest = {
        fen: chess.fen(),
        depth: cfg.aiDepth,
        randomness: cfg.aiRandomness,
        avoidCheck,
      };

      const applyAIMove = (moveResp: AIResponse | null) => {
        if (sessionToken !== sessionRef.current || gameOverRef.current) {
          setIsBossThinking(false);
          return;
        }
        setIsBossThinking(false);
        if (!moveResp) {
          checkChessGameOver(chessRef.current);
          return;
        }

        const c = chessRef.current;
        if (c.turn() !== 'b') return;

        let executed: Move | null = null;
        try {
          executed = c.move({
            from: moveResp.from as Square,
            to: moveResp.to as Square,
            promotion: moveResp.promotion ?? 'q',
          });
        } catch {
          // Fallback to first legal move if FEN changed mid-search (e.g. cheat fired)
          const legal = c.moves({ verbose: true });
          if (legal.length > 0) {
            executed = c.move(legal[0]);
          }
        }

        if (!executed) return;

        const nowTs = Date.now();
        // If Black landed on one of its own phantom clones or a lava tile, clear that tile
        let updatedEffects: ActiveCheatEffects = {
          ...effectsRef.current,
          phantomClones: effectsRef.current.phantomClones.filter((cl) => cl.square !== executed!.to),
          lavaTiles: effectsRef.current.lavaTiles.filter((l) => l.square !== executed!.to),
          // If Black captured a frozen White piece, remove its frozen badge
          frozenPieces: effectsRef.current.frozenPieces.filter((fp) => fp.square !== executed!.to),
        };

        const moveNumber = Math.ceil((movesRef.current.length + 1) / 2);
        const rec: MoveRecord = {
          ply: movesRef.current.length + 1,
          moveNumber,
          color: 'b',
          san: executed.san,
          from: executed.from,
          to: executed.to,
          captured: executed.captured,
          fenAfter: c.fen(),
        };

        const nextMoves = [...movesRef.current, rec];
        movesRef.current = nextMoves;
        setMoves(nextMoves);
        setLastMove({ from: executed.from, to: executed.to });

        // Build smooth glide + castling + capture FX for Boss move
        let castleRook: { from: Square; to: Square } | undefined;
        if (executed.flags.includes('k')) {
          castleRook = { from: 'h8', to: 'f8' };
        } else if (executed.flags.includes('q')) {
          castleRook = { from: 'a8', to: 'd8' };
        }
        const capturedSquare: Square = executed.flags.includes('e')
          ? (`${executed.to[0]}${executed.from[1]}` as Square)
          : executed.to;
        setAnimatedMove({
          id: nowTs,
          from: executed.from,
          to: executed.to,
          color: 'b',
          piece: executed.piece,
          captured: executed.captured
            ? { piece: executed.captured, color: 'w', square: capturedSquare }
            : undefined,
          castleRook,
          skipSlide: false,
        });

        if (c.inCheck()) {
          soundEngine.playCheck();
        } else if (executed.captured) {
          soundEngine.playCapture();
          if (Math.random() < 0.55) {
            setBossMessage(pickDialogue(curBoss, 'bossCapture'));
          }
        } else {
          soundEngine.playMove();
        }

        // Check Chronos Double Turn!
        if (updatedEffects.doubleTurnPending && !c.isGameOver() && !c.inCheck()) {
          const forcedFen = forceBlackTurnFen(c);
          if (forcedFen) {
            c.load(forcedFen);
            updatedEffects = { ...updatedEffects, doubleTurnPending: false };
            effectsRef.current = updatedEffects;
            setEffects(updatedEffects);
            setFen(c.fen());
            setBossMood('cheating');
            soundEngine.playTimeWarp();
            window.setTimeout(() => {
              triggerBossMove(sessionToken, false);
            }, 950);
            return;
          } else {
            updatedEffects = { ...updatedEffects, doubleTurnPending: false };
          }
        }

        updatedEffects = preventSoftLock(c, updatedEffects, nowTs);
        effectsRef.current = updatedEffects;
        setEffects(updatedEffects);
        setFen(c.fen());

        if (!checkChessGameOver(c)) {
          // Subtle mood update based on material
          const mat = computeMaterialAndCaptured(c, []);
          if (mat.whiteAdvantage >= 4) {
            setBossMood('angry');
          } else if (mat.whiteAdvantage <= -4) {
            setBossMood('winning');
          } else {
            setBossMood('neutral');
          }
        }
      };

      // Realistic Chess.com bot thinking time (0.95s - 2.15s scaled naturally by difficulty)
      const baseThinkByDiff: Record<Difficulty, [number, number]> = {
        easy: [850, 1450],
        medium: [1000, 1750],
        hard: [1150, 2000],
        nightmare: [1250, 2200],
      };
      const [minThink, maxThink] = baseThinkByDiff[difficultyRef.current];
      const thinkingDelay = Math.round(minThink + Math.random() * (maxThink - minThink));
      const startTs = Date.now();

      if (workerRef.current) {
        const reqId = ++aiReqIdRef.current;
        const handleMsg = (ev: MessageEvent<{ id: number; move: AIResponse | null }>) => {
          if (ev.data.id !== reqId) return;
          workerRef.current?.removeEventListener('message', handleMsg);
          const elapsed = Date.now() - startTs;
          const remaining = Math.max(0, thinkingDelay - elapsed);
          window.setTimeout(() => applyAIMove(ev.data.move), remaining);
        };
        workerRef.current.addEventListener('message', handleMsg);
        workerRef.current.postMessage({ id: reqId, req });
      } else {
        window.setTimeout(() => {
          const mv = computeBestMove(req);
          applyAIMove(mv);
        }, thinkingDelay);
      }
    },
    [checkChessGameOver, preventSoftLock],
  );

  const resetToLobby = useCallback(
    (targetMode: GameMode) => {
      sessionRef.current += 1;
      cheatCounterRef.current = 0;
      rewindSnapshotRef.current = null;

      const fresh = new Chess();
      chessRef.current = fresh;
      setFen(fresh.fen());
      setMoves([]);
      movesRef.current = [];
      setLastMove(null);
      setAnimatedMove(null);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setGameOver(null);
      gameOverRef.current = null;
      setIsBossThinking(false);
      setFlipped(false);

      setWhiteClock(timeControlSec);
      setBlackClock(timeControlSec);
      setHasFirstMovePlayed(false);
      hasFirstMoveRef.current = false;

      const clean = createEmptyEffects();
      setEffects(clean);
      effectsRef.current = clean;
      setTelegraph(null);
      telegraphRef.current = null;
      setCheatLogs([]);

      setMode(targetMode);
      modeRef.current = targetMode;
      setMatchLive(false);
      matchLiveRef.current = false;
    },
    [timeControlSec],
  );

  // Start a new Boss or Local 2P match
  const startMatch = useCallback(
    (
      targetMode: GameMode,
      targetBossId: BossId = bossId,
      targetDifficulty: Difficulty = difficulty,
      targetShieldMode: ShieldMode = shieldMode,
      targetTimeSec: number = timeControlSec,
    ) => {
      sessionRef.current += 1;
      cheatCounterRef.current = 0;
      rewindSnapshotRef.current = null;

      const fresh = new Chess();
      chessRef.current = fresh;
      setFen(fresh.fen());
      setMoves([]);
      movesRef.current = [];
      setLastMove(null);
      setAnimatedMove(null);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setGameOver(null);
      gameOverRef.current = null;
      setIsBossThinking(false);
      setFlipped(false);

      setMode(targetMode);
      modeRef.current = targetMode;
      setBossId(targetBossId);
      bossIdRef.current = targetBossId;
      setDifficulty(targetDifficulty);
      difficultyRef.current = targetDifficulty;
      setShieldMode(targetShieldMode);
      shieldModeRef.current = targetShieldMode;
      setTimeControlSec(targetTimeSec);

      setWhiteClock(targetTimeSec);
      setBlackClock(targetTimeSec);
      setHasFirstMovePlayed(false);
      hasFirstMoveRef.current = false;
      matchStartTimeRef.current = Date.now();

      const emptyFx = createEmptyEffects();
      setEffects(emptyFx);
      effectsRef.current = emptyFx;
      setTelegraph(null);
      telegraphRef.current = null;
      setCheatLogs([]);

      if (targetMode === 'boss') {
        const b = BOSSES[targetBossId];
        const cfg = b.difficulties[targetDifficulty];
        // First cheat charges slightly faster (~45% of full cooldown, min 16s) so player feels the twist early!
        const openingCooldown = Math.max(16, Math.round(cfg.cooldownSec * 0.45));
        setCheatCooldownSec(openingCooldown);
        cooldownRef.current = openingCooldown;
        setCheatMaxCooldownSec(cfg.cooldownSec);
        setShieldsLeft(targetShieldMode === 'shield' ? (targetDifficulty === 'easy' ? 3 : 2) : 0);
        setBossMood('neutral');
        setBossMessage(pickDialogue(b, 'intro'));
      } else {
        setShieldsLeft(0);
      }

      setMatchLive(true);
      matchLiveRef.current = true;
      soundEngine.playMove();
    },
    [bossId, difficulty, shieldMode, timeControlSec],
  );

  // Master 100ms real-time engine tick (Clocks, Boss Cheat Cooldown, 3s Telegraph, Hazard expiry)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentTs = Date.now();
      setNow(currentTs);

      if (!matchLiveRef.current || gameOverRef.current || !hasFirstMoveRef.current) return;

      const chess = chessRef.current;

      // 1. Tick active player's chess clock
      if (chess.turn() === 'w') {
        setWhiteClock((prev) => {
          const next = Math.max(0, prev - 0.1);
          if (next <= 0) {
            finishGame({ winner: 'b', reason: 'timeout' });
          }
          return next;
        });
      } else {
        setBlackClock((prev) => {
          const next = Math.max(0, prev - 0.1);
          if (next <= 0) {
            finishGame({ winner: 'w', reason: 'timeout' });
          }
          return next;
        });
      }

      // 2. Expire Lava tiles / Sandstorm cleanly
      const fx = effectsRef.current;
      let fxChanged = false;
      let nextLava = fx.lavaTiles;
      if (fx.lavaTiles.some((l) => l.expiresAt <= currentTs)) {
        nextLava = fx.lavaTiles.filter((l) => l.expiresAt > currentTs);
        fxChanged = true;
      }
      let nextSandUntil = fx.sandstormUntil;
      if (fx.sandstormUntil && currentTs >= fx.sandstormUntil) {
        nextSandUntil = null;
        fxChanged = true;
      }
      if (fxChanged) {
        const cleaned = { ...fx, lavaTiles: nextLava, sandstormUntil: nextSandUntil };
        effectsRef.current = cleaned;
        setEffects(cleaned);
      }

      // 3. Boss Cheat System (only in Boss mode!)
      if (modeRef.current !== 'boss') return;

      const curBossId = bossIdRef.current;
      const curDiff = difficultyRef.current;
      const curBoss = BOSSES[curBossId];
      const cfg = curBoss.difficulties[curDiff];

      // Active Telegraph countdown (3 seconds before strike)
      if (telegraphRef.current) {
        const nextSec = telegraphRef.current.secondsLeft - 0.1;
        if (nextSec <= 0) {
          // FIRE THE CHEAT!
          const activeTelegraph = telegraphRef.current;
          telegraphRef.current = null;
          setTelegraph(null);

          const result = executeBossCheat(
            activeTelegraph,
            curDiff,
            chess,
            effectsRef.current,
            rewindSnapshotRef.current?.fen ?? null,
            currentTs,
          );

          // Play bespoke cheat SFX
          switch (activeTelegraph.cheatKind) {
            case 'sandstorm':
              soundEngine.playSandstorm();
              break;
            case 'water_steal':
              soundEngine.playWaterSteal();
              break;
            case 'ice_freeze':
              soundEngine.playIceFreeze();
              break;
            case 'time_rewind':
            case 'time_double':
              soundEngine.playTimeWarp();
              break;
            case 'volcano_lava':
              soundEngine.playVolcano();
              break;
            case 'shadow_mirage':
              soundEngine.playShadowMirage();
              break;
          }

          // Apply FEN mutation if cheat modified pieces or rewound time
          if (result.newFen) {
            try {
              chess.load(result.newFen);
              if (result.rewindHistory && rewindSnapshotRef.current) {
                movesRef.current = rewindSnapshotRef.current.moves;
                setMoves(rewindSnapshotRef.current.moves);
                setLastMove(rewindSnapshotRef.current.lastMove);
                rewindSnapshotRef.current = null;
                setSelectedSquare(null);
                // Cancel any pending AI move cleanly since we rewound to White's turn
                sessionRef.current += 1;
                setIsBossThinking(false);
              }
              setFen(chess.fen());
            } catch {
              // keep safe existing board
            }
          }

          // Clock theft (Chronos)
          if (result.clockDeltaWhiteSec) {
            setWhiteClock((prev) => Math.max(10, prev + result.clockDeltaWhiteSec!));
          }
          if (result.clockDeltaBlackSec) {
            setBlackClock((prev) => prev + result.clockDeltaBlackSec!);
          }

          // Update effects + soft-lock protection
          const safeEffects = preventSoftLock(chess, result.effects, currentTs);
          effectsRef.current = safeEffects;
          setEffects(safeEffects);

          // Reset cheat cooldown to full tier value
          cheatCounterRef.current += 1;
          cooldownRef.current = cfg.cooldownSec;
          setCheatCooldownSec(cfg.cooldownSec);
          setCheatMaxCooldownSec(cfg.cooldownSec);

          // Update Boss banter & Cheat Log
          setBossMood('cheating');
          setBossMessage(pickDialogue(curBoss, 'cheatActivated'));
          setCheatLogs((prev) => [
            ...prev,
            {
              id: `${currentTs}-${Math.random()}`,
              moveNumber: Math.max(1, Math.ceil(movesRef.current.length / 2)),
              type: result.logType,
              text: result.logText,
              accentColor: curBoss.accentColor,
            },
          ]);

          showToast(result.logText, curBoss.accentColor);
          checkChessGameOver(chess);
        } else {
          const updatedTelegraph = { ...telegraphRef.current, secondsLeft: nextSec };
          telegraphRef.current = updatedTelegraph;
          setTelegraph(updatedTelegraph);
        }
        return;
      }

      // Tick cooldown toward next Telegraph
      const nextCd = cooldownRef.current - 0.1;
      if (nextCd <= 0) {
        const nextTelegraph = buildTelegraph(
          curBossId,
          curDiff,
          chess,
          effectsRef.current,
          cheatCounterRef.current,
        );
        telegraphRef.current = nextTelegraph;
        setTelegraph(nextTelegraph);
        cooldownRef.current = 0;
        setCheatCooldownSec(0);
        setBossMood('cheating');
        setBossMessage(pickDialogue(curBoss, 'telegraph'));
        soundEngine.playTelegraph();
      } else {
        cooldownRef.current = nextCd;
        setCheatCooldownSec(nextCd);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [checkChessGameOver, finishGame, preventSoftLock, showToast]);

  // Execute a human move (White in Boss mode, either side in Local 2P, or own color in Online PvP)
  const commitHumanMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol, viaDrag = false) => {
      const chess = chessRef.current;
      const curTurn = chess.turn();
      const curTs = Date.now();

      // Save rewind snapshot right before move
      if (modeRef.current === 'boss' && curTurn === 'w') {
        rewindSnapshotRef.current = {
          fen: chess.fen(),
          moves: [...movesRef.current],
          lastMove,
        };
      }
      if (modeRef.current === 'online') {
        onlineRewindRef.current[curTurn] = {
          fen: chess.fen(),
          moves: [...movesRef.current],
          lastMove,
          phantomClones: [...effectsRef.current.phantomClones],
        };
      }

      // Check if player moved onto an enemy Phantom Mirage decoy or Enemy Hidden Trap!
      const hitEnemyDecoy = effectsRef.current.phantomClones.find(
        (c) => c.square === to && c.color !== curTurn,
      );
      const hitTrap = (effectsRef.current.hiddenTraps ?? []).find(
        (tr) => tr.square === to && tr.ownerColor !== curTurn,
      );

      let executed: Move | null = null;
      try {
        executed = chess.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        soundEngine.playIllegal();
        return;
      }
      if (!executed) {
        soundEngine.playIllegal();
        return;
      }

      if (!hasFirstMoveRef.current) {
        hasFirstMoveRef.current = true;
        setHasFirstMovePlayed(true);
        matchStartTimeRef.current = curTs;
      }

      const moveNumber = Math.ceil((movesRef.current.length + 1) / 2);
      const rec: MoveRecord = {
        ply: movesRef.current.length + 1,
        moveNumber,
        color: executed.color,
        san: executed.san,
        from: executed.from,
        to: executed.to,
        captured: executed.captured,
        fenAfter: chess.fen(),
      };
      const nextMoves = [...movesRef.current, rec];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setLastMove({ from: executed.from, to: executed.to });

      // Smooth piece glide + castling rook slide + capture ghost FX
      let castleRook: { from: Square; to: Square } | undefined;
      if (executed.flags.includes('k')) {
        castleRook = executed.color === 'w' ? { from: 'h1', to: 'f1' } : { from: 'h8', to: 'f8' };
      } else if (executed.flags.includes('q')) {
        castleRook = executed.color === 'w' ? { from: 'a1', to: 'd1' } : { from: 'a8', to: 'd8' };
      }
      const capturedSq: Square = executed.flags.includes('e')
        ? (`${executed.to[0]}${executed.from[1]}` as Square)
        : executed.to;
      setAnimatedMove({
        id: curTs,
        from: executed.from,
        to: executed.to,
        color: executed.color,
        piece: executed.piece,
        captured: executed.captured
          ? {
              piece: executed.captured,
              color: executed.color === 'w' ? 'b' : 'w',
              square: capturedSq,
            }
          : undefined,
        castleRook,
        skipSlide: viaDrag,
      });

      setSelectedSquare(null);
      setPendingPromotion(null);
      setPowerTargeting(null);
      if (modeRef.current === 'online') {
        setUsedPowerThisTurn(false);
      }

      // Update active cheat effects on mover's turn (thaw countdown, Aegis Shield carry/expiry, Hidden Trap)
      let nextEffects: ActiveCheatEffects = {
        ...effectsRef.current,
        phantomClones: effectsRef.current.phantomClones.filter((c) => c.square !== to),
        lavaTiles: effectsRef.current.lavaTiles.filter((l) => l.square !== to),
        shieldedPieces: [...(effectsRef.current.shieldedPieces ?? [])],
        hiddenTraps: [...(effectsRef.current.hiddenTraps ?? [])],
      };
      if (nextEffects.frozenPieces.length > 0) {
        nextEffects.frozenPieces = nextEffects.frozenPieces
          .filter((fp) => fp.square !== to)
          .map((fp) =>
            (fp.ownerColor ?? 'w') === curTurn ? { ...fp, turnsLeft: fp.turnsLeft - 1 } : fp,
          )
          .filter((fp) => fp.turnsLeft > 0);
      }
      if (nextEffects.shieldedPieces.length > 0) {
        nextEffects.shieldedPieces = nextEffects.shieldedPieces
          .filter((sp) => sp.square !== to)
          .map((sp) => {
            if (sp.ownerColor === curTurn && sp.square === from) {
              return { ...sp, square: to };
            }
            if (sp.ownerColor !== curTurn) {
              return { ...sp, turnsLeft: sp.turnsLeft - 1 };
            }
            return sp;
          })
          .filter((sp) => sp.turnsLeft > 0);
      }

      let syncWClock = whiteClockRef.current;
      let syncBClock = blackClockRef.current;

      if (hitTrap) {
        nextEffects.hiddenTraps = nextEffects.hiddenTraps.filter(
          (tr) => !(tr.square === to && tr.ownerColor !== curTurn),
        );
        if (executed.piece !== 'k') {
          nextEffects.frozenPieces = nextEffects.frozenPieces.filter((fp) => fp.square !== to);
          nextEffects.frozenPieces.push({ square: to, turnsLeft: 2, ownerColor: curTurn });
        }
        nextEffects.lastBurst = {
          id: curTs,
          kind: 'trap_trigger',
          squares: [to],
          timestamp: curTs,
        };
        if (curTurn === 'w') {
          syncWClock = Math.max(10, syncWClock - 8);
          syncBClock = syncBClock + 8;
        } else {
          syncBClock = Math.max(10, syncBClock - 8);
          syncWClock = syncWClock + 8;
        }
        setWhiteClock(syncWClock);
        setBlackClock(syncBClock);
        soundEngine.playTrapTrigger();
        const trapMsg = {
          ar:
            executed.piece === 'k'
              ? `💥 فخ مخفي انفجر على ${to}! تم سرقة 8 ثواني من وقتك!`
              : `💥 فخ مخفي انفجر على ${to}! القطعة اتجمّدت دورين وخصمك سرق 8 ثواني!`,
          en:
            executed.piece === 'k'
              ? `💥 Hidden Trap sprung on ${to}! 8 seconds stolen!`
              : `💥 Hidden Trap sprung on ${to}! Piece frozen 2 turns & 8s stolen!`,
        };
        showToast(trapMsg, '#f43f5e');
        setCheatLogs((prev) => [
          ...prev,
          {
            id: `${curTs}-trap`,
            moveNumber,
            type: 'cheat',
            text: trapMsg,
            accentColor: '#f43f5e',
          },
        ]);
      } else if (hitEnemyDecoy) {
        nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => c.square !== to);
        nextEffects.lastBurst = {
          id: curTs,
          kind: 'illusion_poof',
          squares: [to],
          timestamp: curTs,
        };
        soundEngine.playShadowMirage();
        showToast(
          { ar: 'خدعة سراب! القطعة دي كانت وهمية وتلاشت في الدخان!', en: 'Mirage decoy! That piece vanished into smoke!' },
          '#b57edc',
        );
        setCheatLogs((prev) => [
          ...prev,
          {
            id: `${curTs}-poof`,
            moveNumber,
            type: 'illusion',
            text: {
              ar: `انكشفت نسخة وهمية على المربع ${to}!`,
              en: `Revealed a decoy illusion on ${to}!`,
            },
            accentColor: '#b57edc',
          },
        ]);
      } else if (chess.inCheck()) {
        soundEngine.playCheck();
      } else if (executed.captured) {
        soundEngine.playCapture();
        if (modeRef.current === 'boss' && Math.random() < 0.55) {
          setBossMessage(pickDialogue(BOSSES[bossIdRef.current], 'playerCapture'));
        }
      } else {
        soundEngine.playMove();
      }

      nextEffects = preventSoftLock(chess, nextEffects, curTs);
      effectsRef.current = nextEffects;
      setEffects(nextEffects);
      setFen(chess.fen());

      // Broadcast move over P2P in Online mode!
      if (modeRef.current === 'online') {
        transportRef.current?.send({
          type: 'MOVE',
          from: executed.from,
          to: executed.to,
          promotion: executed.promotion,
          whiteClock: syncWClock,
          blackClock: syncBClock,
        });
      }

      if (checkChessGameOver(chess, nextEffects, curTs, true)) return;

      // Trigger Boss AI response
      if (modeRef.current === 'boss' && chess.turn() === 'b') {
        const avoidCheck = nextEffects.doubleTurnPending;
        triggerBossMove(sessionRef.current, avoidCheck);
      }
    },
    [checkChessGameOver, lastMove, preventSoftLock, showToast, triggerBossMove],
  );

  // Execute a Mirage Bluff Move in Online PvP (100% indistinguishable from a real move to opponent!)
  const commitMirageMove = useCallback(
    (from: Square, to: Square, viaDrag = false) => {
      if (modeRef.current !== 'online') return;
      const chess = chessRef.current;
      const curTurn = chess.turn();
      const curTs = Date.now();

      const clone = effectsRef.current.phantomClones.find(
        (c) => c.square === from && c.color === curTurn && c.isPvp,
      );
      if (!clone) {
        soundEngine.playIllegal();
        return;
      }

      const validTargets = getMirageLegalTargets(chess, clone, effectsRef.current, curTs);
      if (!validTargets.includes(to)) {
        soundEngine.playIllegal();
        setSelectedSquare(null);
        return;
      }

      const flippedFen = buildTurnFlipFen(chess);
      if (!flippedFen) {
        soundEngine.playIllegal();
        setSelectedSquare(null);
        return;
      }

      onlineRewindRef.current[curTurn] = {
        fen: chess.fen(),
        moves: [...movesRef.current],
        lastMove,
        phantomClones: [...effectsRef.current.phantomClones],
      };

      try {
        chess.load(flippedFen);
      } catch {
        soundEngine.playIllegal();
        return;
      }

      if (!hasFirstMoveRef.current) {
        hasFirstMoveRef.current = true;
        setHasFirstMovePlayed(true);
        matchStartTimeRef.current = curTs;
      }

      const promoted = clone.piece === 'p' && (to[1] === '8' || to[1] === '1');
      const nextPiece: PieceSymbol = promoted ? 'q' : clone.piece;
      const bluffSan =
        clone.piece === 'p' ? (promoted ? `${to}=Q` : to) : `${clone.piece.toUpperCase()}${to}`;

      const moveNumber = Math.ceil((movesRef.current.length + 1) / 2);
      const rec: MoveRecord = {
        ply: movesRef.current.length + 1,
        moveNumber,
        color: curTurn,
        san: bluffSan,
        from,
        to,
        fenAfter: chess.fen(),
      };
      const nextMoves = [...movesRef.current, rec];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setLastMove({ from, to });

      setAnimatedMove({
        id: curTs,
        from,
        to,
        color: curTurn,
        piece: nextPiece,
        skipSlide: viaDrag,
      });

      setSelectedSquare(null);
      setPendingPromotion(null);
      setPowerTargeting(null);
      setUsedPowerThisTurn(false);

      let nextEffects: ActiveCheatEffects = {
        ...effectsRef.current,
        phantomClones: effectsRef.current.phantomClones.map((c) =>
          c.square === from && c.color === curTurn
            ? { ...c, square: to, piece: nextPiece }
            : c,
        ),
        shieldedPieces: [...(effectsRef.current.shieldedPieces ?? [])],
        hiddenTraps: [...(effectsRef.current.hiddenTraps ?? [])],
      };
      if (nextEffects.frozenPieces.length > 0) {
        nextEffects.frozenPieces = nextEffects.frozenPieces
          .map((fp) =>
            (fp.ownerColor ?? 'w') === curTurn ? { ...fp, turnsLeft: fp.turnsLeft - 1 } : fp,
          )
          .filter((fp) => fp.turnsLeft > 0);
      }
      if (nextEffects.shieldedPieces.length > 0) {
        nextEffects.shieldedPieces = nextEffects.shieldedPieces
          .map((sp) =>
            sp.ownerColor !== curTurn ? { ...sp, turnsLeft: sp.turnsLeft - 1 } : sp,
          )
          .filter((sp) => sp.turnsLeft > 0);
      }

      soundEngine.playMove();
      nextEffects = preventSoftLock(chess, nextEffects, curTs);
      effectsRef.current = nextEffects;
      setEffects(nextEffects);
      setFen(chess.fen());

      transportRef.current?.send({
        type: 'MIRAGE_MOVE',
        from,
        to,
        whiteClock: whiteClockRef.current,
        blackClock: blackClockRef.current,
      });
    },
    [lastMove, preventSoftLock],
  );

  // ==================== ONLINE MULTIPLAYER & PVP POWERS ====================

  const launchOnlineMatch = useCallback((lobby: OnlineLobbyState, role: OnlineRole) => {
    sessionRef.current += 1;
    const fresh = new Chess();
    chessRef.current = fresh;
    setFen(fresh.fen());
    setMoves([]);
    movesRef.current = [];
    setLastMove(null);
    setAnimatedMove(null);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setPowerTargeting(null);
    setGameOver(null);
    gameOverRef.current = null;
    setIsBossThinking(false);

    const myColor: Color = role === 'host' ? lobby.hostColor : lobby.hostColor === 'w' ? 'b' : 'w';
    setFlipped(myColor === 'b');

    setMode('online');
    modeRef.current = 'online';
    setTimeControlSec(lobby.timeControlSec);
    setWhiteClock(lobby.timeControlSec);
    setBlackClock(lobby.timeControlSec);
    setHasFirstMovePlayed(false);
    hasFirstMoveRef.current = false;
    onlineRewindRef.current = { w: null, b: null };

    const clean = createEmptyEffects();
    setEffects(clean);
    effectsRef.current = clean;
    setTelegraph(null);
    telegraphRef.current = null;
    setCheatLogs([]);

    const myList = role === 'host' ? lobby.hostPowers : lobby.guestPowers;
    setMyPowerCharges(lobby.rulesMode === 'powers' ? createInitialCharges(myList) : {});
    setUsedPowerThisTurn(false);

    setMatchLive(true);
    matchLiveRef.current = true;
    soundEngine.playMove();
  }, []);

  const applyPvpPowerCast = useCallback(
    (
      caster: Color,
      powerId: PvpPowerId,
      sourceSquare: Square | undefined,
      targetSquares: Square[],
      miragePiece: PieceSymbol | undefined,
      broadcast: boolean,
      miragePieces?: PieceSymbol[],
    ) => {
      const chess = chessRef.current;
      const curTs = Date.now();
      const rewindSnap = onlineRewindRef.current[caster];

      const res = executePvpPower({
        powerId,
        caster,
        chess,
        prevEffects: effectsRef.current,
        sourceSquare,
        targetSquares,
        miragePiece,
        miragePieces,
        rewindTargetFen: rewindSnap?.fen ?? null,
        now: curTs,
      });

      // Play sound FX
      switch (powerId) {
        case 'water':
          soundEngine.playWaterSteal();
          break;
        case 'ice':
          soundEngine.playIceFreeze();
          break;
        case 'shadow':
          soundEngine.playShadowMirage();
          break;
        case 'volcano':
          soundEngine.playVolcano();
          break;
        case 'desert':
          soundEngine.playSandstorm();
          break;
        case 'time':
          soundEngine.playTimeWarp();
          break;
        case 'lightning':
          soundEngine.playLightningSwap();
          break;
        case 'shield':
          soundEngine.playShieldBlock();
          break;
        case 'trap':
          soundEngine.playTrapPlant();
          break;
      }

      if (res.newFen) {
        try {
          chess.load(res.newFen);
          if (res.rewindHistory && rewindSnap) {
            movesRef.current = rewindSnap.moves;
            setMoves(rewindSnap.moves);
            setLastMove(rewindSnap.lastMove);
            if (rewindSnap.phantomClones) {
              res.effects.phantomClones = [...rewindSnap.phantomClones];
            }
            onlineRewindRef.current[caster] = null;
          }
          setFen(chess.fen());
        } catch {
          // keep safe state
        }
      }

      if (res.animatedSlide) {
        setAnimatedMove(res.animatedSlide);
      }

      let nextWClock = whiteClockRef.current;
      let nextBClock = blackClockRef.current;
      if (res.clockDeltaCasterSec || res.clockDeltaOpponentSec) {
        if (caster === 'w') {
          nextWClock = Math.max(10, nextWClock + (res.clockDeltaCasterSec ?? 0));
          nextBClock = Math.max(10, nextBClock + (res.clockDeltaOpponentSec ?? 0));
        } else {
          nextBClock = Math.max(10, nextBClock + (res.clockDeltaCasterSec ?? 0));
          nextWClock = Math.max(10, nextWClock + (res.clockDeltaOpponentSec ?? 0));
        }
        setWhiteClock(nextWClock);
        setBlackClock(nextBClock);
      }

      const safeFx = preventSoftLock(chess, res.effects, curTs);
      effectsRef.current = safeFx;
      setEffects(safeFx);

      const accent = PVP_POWERS[powerId].accentColor;
      setCheatLogs((prev) => [
        ...prev,
        {
          id: `${curTs}-${Math.random()}`,
          moveNumber: Math.max(1, Math.ceil(movesRef.current.length / 2)),
          type: 'cheat',
          text: res.logText,
          accentColor: accent,
        },
      ]);
      showToast(res.logText, accent);

      if (caster === myOnlineColorRef.current) {
        setMyPowerCharges((prev) => ({
          ...prev,
          [powerId]: Math.max(0, (prev[powerId] ?? 1) - 1),
        }));
        setUsedPowerThisTurn(true);
        setPowerTargeting(null);
        setSelectedSquare(null);
      }

      if (broadcast) {
        transportRef.current?.send({
          type: 'POWER_CAST',
          caster,
          powerId,
          sourceSquare,
          targetSquares,
          miragePiece,
          miragePieces,
          whiteClock: nextWClock,
          blackClock: nextBClock,
        });
      }

      checkChessGameOver(chess, safeFx, curTs, broadcast);
    },
    [checkChessGameOver, preventSoftLock, showToast],
  );

  const applyRemoteOnlineMove = useCallback(
    (from: Square, to: Square, promotion: PieceSymbol | undefined, wClock: number, bClock: number) => {
      const chess = chessRef.current;
      const curTurn = chess.turn();
      const curTs = Date.now();

      onlineRewindRef.current[curTurn] = {
        fen: chess.fen(),
        moves: [...movesRef.current],
        lastMove,
        phantomClones: [...effectsRef.current.phantomClones],
      };

      const hitEnemyDecoy = effectsRef.current.phantomClones.find(
        (c) => c.square === to && c.color !== curTurn,
      );
      const hitTrap = (effectsRef.current.hiddenTraps ?? []).find(
        (tr) => tr.square === to && tr.ownerColor !== curTurn,
      );
      let executed: Move | null = null;
      try {
        executed = chess.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        return;
      }
      if (!executed) return;

      if (!hasFirstMoveRef.current) {
        hasFirstMoveRef.current = true;
        setHasFirstMovePlayed(true);
      }

      setWhiteClock(wClock);
      setBlackClock(bClock);

      const moveNumber = Math.ceil((movesRef.current.length + 1) / 2);
      const rec: MoveRecord = {
        ply: movesRef.current.length + 1,
        moveNumber,
        color: executed.color,
        san: executed.san,
        from: executed.from,
        to: executed.to,
        captured: executed.captured,
        fenAfter: chess.fen(),
      };
      const nextMoves = [...movesRef.current, rec];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setLastMove({ from: executed.from, to: executed.to });

      let castleRook: { from: Square; to: Square } | undefined;
      if (executed.flags.includes('k')) {
        castleRook = executed.color === 'w' ? { from: 'h1', to: 'f1' } : { from: 'h8', to: 'f8' };
      } else if (executed.flags.includes('q')) {
        castleRook = executed.color === 'w' ? { from: 'a1', to: 'd1' } : { from: 'a8', to: 'd8' };
      }
      const capturedSq: Square = executed.flags.includes('e')
        ? (`${executed.to[0]}${executed.from[1]}` as Square)
        : executed.to;
      setAnimatedMove({
        id: curTs,
        from: executed.from,
        to: executed.to,
        color: executed.color,
        piece: executed.piece,
        captured: executed.captured
          ? {
              piece: executed.captured,
              color: executed.color === 'w' ? 'b' : 'w',
              square: capturedSq,
            }
          : undefined,
        castleRook,
        skipSlide: false,
      });

      let nextEffects: ActiveCheatEffects = {
        ...effectsRef.current,
        phantomClones: effectsRef.current.phantomClones.filter((c) => c.square !== to),
        lavaTiles: effectsRef.current.lavaTiles.filter((l) => l.square !== to),
        shieldedPieces: [...(effectsRef.current.shieldedPieces ?? [])],
        hiddenTraps: [...(effectsRef.current.hiddenTraps ?? [])],
      };
      if (nextEffects.frozenPieces.length > 0) {
        nextEffects.frozenPieces = nextEffects.frozenPieces
          .filter((fp) => fp.square !== to)
          .map((fp) =>
            (fp.ownerColor ?? 'w') === curTurn ? { ...fp, turnsLeft: fp.turnsLeft - 1 } : fp,
          )
          .filter((fp) => fp.turnsLeft > 0);
      }
      if (nextEffects.shieldedPieces.length > 0) {
        nextEffects.shieldedPieces = nextEffects.shieldedPieces
          .filter((sp) => sp.square !== to)
          .map((sp) => {
            if (sp.ownerColor === curTurn && sp.square === from) {
              return { ...sp, square: to };
            }
            if (sp.ownerColor !== curTurn) {
              return { ...sp, turnsLeft: sp.turnsLeft - 1 };
            }
            return sp;
          })
          .filter((sp) => sp.turnsLeft > 0);
      }

      if (hitTrap) {
        nextEffects.hiddenTraps = nextEffects.hiddenTraps.filter(
          (tr) => !(tr.square === to && tr.ownerColor !== curTurn),
        );
        if (executed.piece !== 'k') {
          nextEffects.frozenPieces = nextEffects.frozenPieces.filter((fp) => fp.square !== to);
          nextEffects.frozenPieces.push({ square: to, turnsLeft: 2, ownerColor: curTurn });
        }
        nextEffects.lastBurst = {
          id: curTs,
          kind: 'trap_trigger',
          squares: [to],
          timestamp: curTs,
        };
        soundEngine.playTrapTrigger();
        const trapMsg = {
          ar:
            executed.piece === 'k'
              ? `💥 خصمك وقع في الفخ المخفي على ${to}! كسبت 8 ثواني!`
              : `💥 خصمك وقع في الفخ المخفي على ${to}! قطعته اتجمّدت دورين وكسبت 8 ثواني!`,
          en:
            executed.piece === 'k'
              ? `💥 Rival triggered your Hidden Trap on ${to}! +8s gained!`
              : `💥 Rival hit your Hidden Trap on ${to}! Piece frozen 2 turns & +8s gained!`,
        };
        showToast(trapMsg, '#f43f5e');
        setCheatLogs((prev) => [
          ...prev,
          {
            id: `${curTs}-trap`,
            moveNumber,
            type: 'cheat',
            text: trapMsg,
            accentColor: '#f43f5e',
          },
        ]);
      } else if (hitEnemyDecoy) {
        nextEffects.phantomClones = nextEffects.phantomClones.filter((c) => c.square !== to);
        nextEffects.lastBurst = {
          id: curTs,
          kind: 'illusion_poof',
          squares: [to],
          timestamp: curTs,
        };
        soundEngine.playShadowMirage();
        showToast(
          { ar: 'انكشفت نسخة سراب على الرقعة!', en: 'A mirage decoy was revealed!' },
          '#b57edc',
        );
      } else if (chess.inCheck()) {
        soundEngine.playCheck();
      } else if (executed.captured) {
        soundEngine.playCapture();
      } else {
        soundEngine.playMove();
      }

      nextEffects = preventSoftLock(chess, nextEffects, curTs);
      effectsRef.current = nextEffects;
      setEffects(nextEffects);
      setFen(chess.fen());
      checkChessGameOver(chess);
    },
    [checkChessGameOver, lastMove, preventSoftLock, showToast],
  );

  const applyRemoteMirageMove = useCallback(
    (from: Square, to: Square, wClock: number, bClock: number) => {
      const chess = chessRef.current;
      const curTurn = chess.turn();
      const curTs = Date.now();

      const clone = effectsRef.current.phantomClones.find(
        (c) => c.square === from && c.color === curTurn,
      );
      if (!clone) return;

      const flippedFen = buildTurnFlipFen(chess);
      if (!flippedFen) return;

      onlineRewindRef.current[curTurn] = {
        fen: chess.fen(),
        moves: [...movesRef.current],
        lastMove,
        phantomClones: [...effectsRef.current.phantomClones],
      };

      try {
        chess.load(flippedFen);
      } catch {
        return;
      }

      if (!hasFirstMoveRef.current) {
        hasFirstMoveRef.current = true;
        setHasFirstMovePlayed(true);
      }

      setWhiteClock(wClock);
      setBlackClock(bClock);

      const promoted = clone.piece === 'p' && (to[1] === '8' || to[1] === '1');
      const nextPiece: PieceSymbol = promoted ? 'q' : clone.piece;
      const bluffSan =
        clone.piece === 'p' ? (promoted ? `${to}=Q` : to) : `${clone.piece.toUpperCase()}${to}`;

      const moveNumber = Math.ceil((movesRef.current.length + 1) / 2);
      const rec: MoveRecord = {
        ply: movesRef.current.length + 1,
        moveNumber,
        color: curTurn,
        san: bluffSan,
        from,
        to,
        fenAfter: chess.fen(),
      };
      const nextMoves = [...movesRef.current, rec];
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setLastMove({ from, to });

      setAnimatedMove({
        id: curTs,
        from,
        to,
        color: curTurn,
        piece: nextPiece,
        skipSlide: false,
      });

      let nextEffects: ActiveCheatEffects = {
        ...effectsRef.current,
        phantomClones: effectsRef.current.phantomClones.map((c) =>
          c.square === from && c.color === curTurn
            ? { ...c, square: to, piece: nextPiece }
            : c,
        ),
        shieldedPieces: [...(effectsRef.current.shieldedPieces ?? [])],
        hiddenTraps: [...(effectsRef.current.hiddenTraps ?? [])],
      };
      if (nextEffects.frozenPieces.length > 0) {
        nextEffects.frozenPieces = nextEffects.frozenPieces
          .map((fp) =>
            (fp.ownerColor ?? 'w') === curTurn ? { ...fp, turnsLeft: fp.turnsLeft - 1 } : fp,
          )
          .filter((fp) => fp.turnsLeft > 0);
      }
      if (nextEffects.shieldedPieces.length > 0) {
        nextEffects.shieldedPieces = nextEffects.shieldedPieces
          .map((sp) =>
            sp.ownerColor !== curTurn ? { ...sp, turnsLeft: sp.turnsLeft - 1 } : sp,
          )
          .filter((sp) => sp.turnsLeft > 0);
      }

      // Identical audio & animation to a real move — zero giveaway!
      soundEngine.playMove();
      nextEffects = preventSoftLock(chess, nextEffects, curTs);
      effectsRef.current = nextEffects;
      setEffects(nextEffects);
      setFen(chess.fen());
    },
    [lastMove, preventSoftLock],
  );

  const applyRemoteMiragePoof = useCallback(
    (square: Square) => {
      const curTs = Date.now();
      const updated: ActiveCheatEffects = {
        ...effectsRef.current,
        phantomClones: effectsRef.current.phantomClones.filter((c) => c.square !== square),
        lastBurst: { id: curTs, kind: 'illusion_poof', squares: [square], timestamp: curTs },
      };
      effectsRef.current = updated;
      setEffects(updated);
      soundEngine.playShadowMirage();
      showToast(
        { ar: 'انكشفت نسخة سراب على الرقعة!', en: 'A mirage decoy was revealed!' },
        '#b57edc',
      );
    },
    [showToast],
  );

  const handleIncomingPacket = useCallback(
    (packet: OnlinePacket) => {
      if (packet.type === 'HELLO') {
        if (onlineRoleRef.current === 'host') {
          const updated: OnlineLobbyState = {
            ...onlineLobbyRef.current,
            guestName: packet.name || (lang === 'ar' ? 'صاحبك' : 'Friend'),
          };
          setOnlineLobby(updated);
          onlineLobbyRef.current = updated;
          transportRef.current?.send({ type: 'LOBBY_SYNC', lobby: updated });
        }
        return;
      }

      if (packet.type === 'LOBBY_SYNC') {
        setOnlineLobby(packet.lobby);
        onlineLobbyRef.current = packet.lobby;
        return;
      }

      if (packet.type === 'GUEST_UPDATE') {
        if (onlineRoleRef.current === 'host') {
          const updated: OnlineLobbyState = {
            ...onlineLobbyRef.current,
            guestPowers: packet.powers.slice(0, onlineLobbyRef.current.maxPowersPerPlayer),
            guestReady: packet.ready,
            guestName: packet.name || onlineLobbyRef.current.guestName,
          };
          setOnlineLobby(updated);
          onlineLobbyRef.current = updated;
          transportRef.current?.send({ type: 'LOBBY_SYNC', lobby: updated });
        }
        return;
      }

      if (packet.type === 'START_MATCH') {
        setOnlineLobby(packet.lobby);
        onlineLobbyRef.current = packet.lobby;
        launchOnlineMatch(packet.lobby, onlineRoleRef.current ?? 'guest');
        return;
      }

      if (packet.type === 'MOVE') {
        applyRemoteOnlineMove(
          packet.from,
          packet.to,
          packet.promotion,
          packet.whiteClock,
          packet.blackClock,
        );
        return;
      }

      if (packet.type === 'MIRAGE_MOVE') {
        applyRemoteMirageMove(packet.from, packet.to, packet.whiteClock, packet.blackClock);
        return;
      }

      if (packet.type === 'MIRAGE_POOF') {
        applyRemoteMiragePoof(packet.square);
        return;
      }

      if (packet.type === 'LAVA_CHECKMATE') {
        if (!gameOverRef.current) {
          soundEngine.playVolcano();
          finishGame({ winner: packet.winner, reason: 'lava_checkmate' });
        }
        return;
      }

      if (packet.type === 'POWER_CAST') {
        setWhiteClock(packet.whiteClock);
        setBlackClock(packet.blackClock);
        applyPvpPowerCast(
          packet.caster,
          packet.powerId,
          packet.sourceSquare,
          packet.targetSquares,
          packet.miragePiece,
          false,
          packet.miragePieces,
        );
        return;
      }

      if (packet.type === 'RESIGN') {
        finishGame({ winner: packet.loser === 'w' ? 'b' : 'w', reason: 'resign' });
        return;
      }

      if (packet.type === 'BACK_TO_LOBBY') {
        setMatchLive(false);
        matchLiveRef.current = false;
        setGameOver(null);
        gameOverRef.current = null;
        setPowerTargeting(null);
        if (onlineRoleRef.current === 'host') {
          const updated = { ...onlineLobbyRef.current, guestReady: false };
          setOnlineLobby(updated);
          onlineLobbyRef.current = updated;
          transportRef.current?.send({ type: 'LOBBY_SYNC', lobby: updated });
        }
        return;
      }

      if (packet.type === 'REMATCH_REQUEST') {
        if (onlineRoleRef.current === 'host') {
          transportRef.current?.send({
            type: 'START_MATCH',
            lobby: onlineLobbyRef.current,
            startedAt: Date.now(),
          });
          launchOnlineMatch(onlineLobbyRef.current, 'host');
        }
      }
    },
    [
      applyPvpPowerCast,
      applyRemoteMirageMove,
      applyRemoteMiragePoof,
      applyRemoteOnlineMove,
      finishGame,
      lang,
      launchOnlineMatch,
    ],
  );

  const handleIncomingPacketRef = useRef(handleIncomingPacket);
  handleIncomingPacketRef.current = handleIncomingPacket;

  const ensureTransport = useCallback(() => {
    if (transportRef.current) {
      transportRef.current.disconnect();
    }
    const transport = new OnlineRoomTransport({
      onWaiting: (roomId) => {
        setOnlineStatus('waiting');
        setOnlineError(null);
        setOnlineLobby((prev) => ({ ...prev, roomId }));
      },
      onConnected: () => {
        setOnlineStatus('connected');
        setOnlineError(null);
        soundEngine.playCheck();
        showToast(
          {
            ar: 'تم الاتصال بالروم! اختاروا عدد القدرات وابدأوا!',
            en: 'Connected to room! Choose power count and play!',
          },
          '#81b64c',
        );
        if (onlineRoleRef.current === 'host') {
          transport.send({ type: 'LOBBY_SYNC', lobby: onlineLobbyRef.current });
        } else {
          transport.send({ type: 'HELLO', name: localNameRef.current });
          transport.send({
            type: 'GUEST_UPDATE',
            powers: onlineLobbyRef.current.guestPowers,
            ready: false,
            name: localNameRef.current,
          });
        }
      },
      onDisconnected: () => {
        setOnlineStatus('idle');
        setOnlineRole(null);
        setMatchLive(false);
        matchLiveRef.current = false;
        setPowerTargeting(null);
        showToast(
          { ar: 'انقطع اتصال صاحبك من الروم.', en: 'Your friend disconnected from the room.' },
          '#d94848',
        );
      },
      onError: (reason) => {
        setOnlineStatus('error');
        setOnlineRole(null);
        if (reason === 'ROOM_ID_TAKEN') {
          setOnlineError(t('roomTakenErr', lang));
        } else {
          setOnlineError(t('roomNotFoundErr', lang));
        }
      },
      onPacket: (packet) => handleIncomingPacketRef.current(packet),
    });
    transportRef.current = transport;
    return transport;
  }, [lang, showToast]);

  useEffect(() => {
    return () => {
      transportRef.current?.disconnect();
    };
  }, []);

  const handleCreateOnlineRoom = useCallback(
    (roomId: string) => {
      setOnlineRole('host');
      onlineRoleRef.current = 'host';
      setOnlineError(null);
      setOnlineStatus('creating');
      const initLobby: OnlineLobbyState = {
        ...onlineLobbyRef.current,
        roomId,
        hostName: localNameRef.current || (lang === 'ar' ? 'لاعب 1' : 'Host'),
        guestName: lang === 'ar' ? 'صاحبك' : 'Friend',
        hostReady: true,
        guestReady: false,
      };
      setOnlineLobby(initLobby);
      onlineLobbyRef.current = initLobby;
      const transport = ensureTransport();
      const normalized = transport.createRoom(roomId);
      setOnlineLobby((prev) => ({ ...prev, roomId: normalized }));
      onlineLobbyRef.current = { ...initLobby, roomId: normalized };
    },
    [ensureTransport, lang],
  );

  const handleJoinOnlineRoom = useCallback(
    (roomId: string) => {
      setOnlineRole('guest');
      onlineRoleRef.current = 'guest';
      setOnlineError(null);
      setOnlineStatus('joining');
      setOnlineLobby((prev) => ({ ...prev, roomId }));
      const transport = ensureTransport();
      transport.joinRoom(roomId);
    },
    [ensureTransport],
  );

  const handleLeaveOnlineRoom = useCallback(() => {
    transportRef.current?.disconnect();
    transportRef.current = null;
    setOnlineStatus('idle');
    setOnlineRole(null);
    setOnlineError(null);
    setPowerTargeting(null);
    resetToLobby('online');
  }, [resetToLobby]);

  const updateHostLobby = useCallback((patch: Partial<OnlineLobbyState>) => {
    if (onlineRoleRef.current !== 'host') return;
    const next: OnlineLobbyState = { ...onlineLobbyRef.current, ...patch };
    setOnlineLobby(next);
    onlineLobbyRef.current = next;
    transportRef.current?.send({ type: 'LOBBY_SYNC', lobby: next });
  }, []);

  const handleChangeMaxPowers = useCallback(
    (count: number) => {
      if (onlineRoleRef.current !== 'host') return;
      const clamped = Math.min(PVP_POWER_ORDER.length, Math.max(1, count));
      const cur = onlineLobbyRef.current;
      // If Host picks all 6 powers, auto-select all 6 for convenience (players can still toggle any off);
      // if lowering the cap, trim both rosters cleanly to stay within the new limit.
      const nextHostPowers =
        clamped === PVP_POWER_ORDER.length
          ? [...PVP_POWER_ORDER]
          : cur.hostPowers.slice(0, clamped);
      const nextGuestPowers =
        clamped === PVP_POWER_ORDER.length
          ? [...PVP_POWER_ORDER]
          : cur.guestPowers.slice(0, clamped);

      updateHostLobby({
        maxPowersPerPlayer: clamped,
        hostPowers: nextHostPowers.length > 0 ? nextHostPowers : ['water'],
        guestPowers: nextGuestPowers.length > 0 ? nextGuestPowers : ['ice'],
        guestReady: false,
      });
    },
    [updateHostLobby],
  );

  const handleSelectAllOnlinePowers = useCallback(() => {
    const cur = onlineLobbyRef.current;
    const all = PVP_POWER_ORDER.slice(0, cur.maxPowersPerPlayer);
    if (onlineRoleRef.current === 'host') {
      updateHostLobby({ hostPowers: all });
    } else {
      const nextLobby = { ...cur, guestPowers: all, guestReady: false };
      setOnlineLobby(nextLobby);
      onlineLobbyRef.current = nextLobby;
      transportRef.current?.send({
        type: 'GUEST_UPDATE',
        powers: all,
        ready: false,
        name: localNameRef.current,
      });
    }
  }, [updateHostLobby]);

  const handleToggleOnlinePower = useCallback(
    (powerId: PvpPowerId) => {
      const cur = onlineLobbyRef.current;
      const isHost = onlineRoleRef.current === 'host';
      const list = isHost ? cur.hostPowers : cur.guestPowers;
      const exists = list.includes(powerId);
      let nextList: PvpPowerId[];

      // When capped to 1 power per player, clicking any power instantly switches to it
      if (cur.maxPowersPerPlayer === 1) {
        nextList = [powerId];
      } else if (exists) {
        nextList = list.filter((p) => p !== powerId);
      } else {
        if (list.length >= cur.maxPowersPerPlayer) return;
        nextList = [...list, powerId];
      }

      if (isHost) {
        updateHostLobby({ hostPowers: nextList });
      } else {
        const nextLobby = { ...cur, guestPowers: nextList, guestReady: false };
        setOnlineLobby(nextLobby);
        onlineLobbyRef.current = nextLobby;
        transportRef.current?.send({
          type: 'GUEST_UPDATE',
          powers: nextList,
          ready: false,
          name: localNameRef.current,
        });
      }
    },
    [updateHostLobby],
  );

  const handleToggleGuestReady = useCallback(() => {
    if (onlineRoleRef.current !== 'guest') return;
    const nextReady = !onlineLobbyRef.current.guestReady;
    const nextLobby = { ...onlineLobbyRef.current, guestReady: nextReady };
    setOnlineLobby(nextLobby);
    onlineLobbyRef.current = nextLobby;
    transportRef.current?.send({
      type: 'GUEST_UPDATE',
      powers: nextLobby.guestPowers,
      ready: nextReady,
      name: localNameRef.current,
    });
  }, []);

  const handleStartOnlineMatch = useCallback(() => {
    if (onlineRoleRef.current !== 'host') return;
    const cur = onlineLobbyRef.current;
    transportRef.current?.send({ type: 'START_MATCH', lobby: cur, startedAt: Date.now() });
    launchOnlineMatch(cur, 'host');
  }, [launchOnlineMatch]);

  // Manual Power Targeting Logic
  const handleStartPvpPower = useCallback(
    (powerId: PvpPowerId) => {
      if (modeRef.current !== 'online' || !matchLiveRef.current || gameOverRef.current) return;
      const chess = chessRef.current;
      if (chess.turn() !== myOnlineColorRef.current || usedPowerThisTurn) return;
      if ((myPowerCharges[powerId] ?? 0) <= 0) return;

      setSelectedSquare(null);

      // Instant-cast powers (Desert Sandstorm & Chronos Time Rewind)
      if (powerId === 'desert') {
        applyPvpPowerCast(myOnlineColorRef.current, 'desert', undefined, [], undefined, true);
        return;
      }
      if (powerId === 'time') {
        applyPvpPowerCast(myOnlineColorRef.current, 'time', undefined, [], undefined, true);
        return;
      }

      // Manually-targeted powers
      if (powerId === 'water') {
        const sources = getValidSlideSources(
          chess,
          myOnlineColorRef.current === 'w' ? 'b' : 'w',
          effectsRef.current,
        );
        if (sources.length === 0) {
          soundEngine.playIllegal();
          showToast({ ar: 'مفيش قطعة للخصم متاحة للزحلقة دلوقتي!', en: 'No enemy piece can be slid right now!' });
          return;
        }
        setPowerTargeting({
          powerId: 'water',
          step: 'pick_source',
          selectedSquares: [],
          maxSquares: 1,
          miragePiece: 'q',
        });
        return;
      }

      if (powerId === 'ice') {
        const targets = getValidFreezeTargets(chess, myOnlineColorRef.current === 'w' ? 'b' : 'w', effectsRef.current);
        if (targets.length === 0) {
          soundEngine.playIllegal();
          showToast({ ar: 'مفيش قطعة متاحة للتجميد!', en: 'No enemy piece available to freeze!' });
          return;
        }
        setPowerTargeting({
          powerId: 'ice',
          step: 'pick_squares',
          selectedSquares: [],
          maxSquares: 1,
          miragePiece: 'q',
        });
        return;
      }

      if (powerId === 'volcano') {
        setPowerTargeting({
          powerId: 'volcano',
          step: 'pick_squares',
          selectedSquares: [],
          maxSquares: 3,
          miragePiece: 'q',
        });
        return;
      }

      if (powerId === 'lightning') {
        const sources = getValidSwapSources(
          chess,
          myOnlineColorRef.current,
          effectsRef.current,
          Date.now(),
        );
        if (sources.length === 0) {
          soundEngine.playIllegal();
          showToast(
            { ar: 'مفيش قطعتين (غير الملك) متاحين للتبديل دلوقتي!', en: 'No 2 swappable non-king pieces available right now!' },
            '#ffd43b',
          );
          return;
        }
        setPowerTargeting({
          powerId: 'lightning',
          step: 'pick_source',
          selectedSquares: [],
          maxSquares: 1,
          miragePiece: 'q',
        });
        return;
      }

      if (powerId === 'shield') {
        const targets = getValidShieldTargets(chess, myOnlineColorRef.current, effectsRef.current);
        if (targets.length === 0) {
          soundEngine.playIllegal();
          showToast(
            { ar: 'مفيش قطعة متاحة لتحصينها بدرع الحصن دلوقتي!', en: 'No own piece available to shield right now!' },
            '#2dd4bf',
          );
          return;
        }
        setPowerTargeting({
          powerId: 'shield',
          step: 'pick_squares',
          selectedSquares: [],
          maxSquares: 1,
          miragePiece: 'q',
        });
        return;
      }

      if (powerId === 'trap') {
        setPowerTargeting({
          powerId: 'trap',
          step: 'pick_squares',
          selectedSquares: [],
          maxSquares: 4,
          miragePiece: 'q',
        });
        return;
      }

      // shadow (Plant Mirage — pick any piece type or click own piece to clone, per square!)
      setPowerTargeting({
        powerId: 'shadow',
        step: 'pick_piece_and_squares',
        selectedSquares: [],
        maxSquares: 2,
        miragePiece: 'q',
        miragePieces: [],
      });
    },
    [applyPvpPowerCast, myPowerCharges, showToast, usedPowerThisTurn],
  );

  // Compute valid highlighted target squares on the board during manual targeting
  const powerValidTargets = useMemo((): Square[] => {
    void fen;
    if (!powerTargeting || mode !== 'online') return [];
    const chess = chessRef.current;
    const opp: Color = myOnlineColor === 'w' ? 'b' : 'w';

    if (powerTargeting.powerId === 'ice') {
      return getValidFreezeTargets(chess, opp, effects);
    }
    if (powerTargeting.powerId === 'shield') {
      return getValidShieldTargets(chess, myOnlineColor, effects);
    }
    if (powerTargeting.powerId === 'water') {
      if (powerTargeting.step === 'pick_source') {
        return getValidSlideSources(chess, opp, effects);
      }
      if (powerTargeting.step === 'pick_dest' && powerTargeting.sourceSquare) {
        return getValidSlideDestinations(chess, powerTargeting.sourceSquare, effects);
      }
      return [];
    }
    if (powerTargeting.powerId === 'lightning') {
      if (powerTargeting.step === 'pick_source') {
        return getValidSwapSources(chess, myOnlineColor, effects, now);
      }
      if (powerTargeting.step === 'pick_dest' && powerTargeting.sourceSquare) {
        return getValidSwapPartners(chess, myOnlineColor, powerTargeting.sourceSquare, effects, now);
      }
      return [];
    }
    return getValidEmptyTargetSquares(
      chess,
      effects,
      now,
      powerTargeting.selectedSquares,
      powerTargeting.powerId === 'trap' ? myOnlineColor : undefined,
      powerTargeting.powerId === 'shadow' && powerTargeting.miragePiece === 'p',
    );
  }, [effects, fen, mode, myOnlineColor, now, powerTargeting]);

  const powerCloneableSquares = useMemo((): Square[] => {
    void fen;
    if (!powerTargeting || mode !== 'online' || powerTargeting.powerId !== 'shadow') return [];
    return getClonableOwnPieceSquares(chessRef.current, myOnlineColor);
  }, [fen, mode, myOnlineColor, powerTargeting]);

  const powerPickedMirages = useMemo(
    (): Array<{ square: Square; piece: PieceSymbol; color: Color }> => {
      if (!powerTargeting || mode !== 'online' || powerTargeting.powerId !== 'shadow') return [];
      return powerTargeting.selectedSquares.map((sq, idx) => ({
        square: sq,
        piece: powerTargeting.miragePieces?.[idx] ?? powerTargeting.miragePiece,
        color: myOnlineColor,
      }));
    },
    [mode, myOnlineColor, powerTargeting],
  );

  const handleBoardPowerTargetClick = useCallback(
    (sq: Square) => {
      if (!powerTargeting) return;
      const validSet = new Set(powerValidTargets);

      // 1. Single-click targeted powers (Targeted Freeze / Aegis Shield)
      if (powerTargeting.powerId === 'ice' || powerTargeting.powerId === 'shield') {
        if (!validSet.has(sq)) {
          soundEngine.playIllegal();
          return;
        }
        applyPvpPowerCast(myOnlineColor, powerTargeting.powerId, undefined, [sq], undefined, true);
        return;
      }

      // 2. Two-step powers (Tidal Slide & Lightning Swap)
      if (powerTargeting.powerId === 'water' || powerTargeting.powerId === 'lightning') {
        if (powerTargeting.step === 'pick_source') {
          if (!validSet.has(sq)) {
            soundEngine.playIllegal();
            return;
          }
          soundEngine.playMove();
          setPowerTargeting({
            ...powerTargeting,
            step: 'pick_dest',
            sourceSquare: sq,
            selectedSquares: [sq],
          });
          return;
        }
        if (powerTargeting.step === 'pick_dest') {
          if (sq === powerTargeting.sourceSquare) {
            setPowerTargeting({
              ...powerTargeting,
              step: 'pick_source',
              sourceSquare: undefined,
              selectedSquares: [],
            });
            return;
          }
          if (!validSet.has(sq)) {
            soundEngine.playIllegal();
            return;
          }
          applyPvpPowerCast(
            myOnlineColor,
            powerTargeting.powerId,
            powerTargeting.sourceSquare,
            [sq],
            undefined,
            true,
          );
          return;
        }
      }

      // 3. Multi-square powers (Volcano 3 tiles / Shadow Mirage 2 tiles / Hidden Trap 4 tiles)
      if (powerTargeting.powerId === 'shadow') {
        // Clicking one of your own real non-King pieces copies its piece type immediately for cloning!
        const clickedOwn = chessRef.current.get(sq);
        if (clickedOwn && clickedOwn.color === myOnlineColor && clickedOwn.type !== 'k') {
          soundEngine.playMove();
          setPowerTargeting({ ...powerTargeting, miragePiece: clickedOwn.type });
          showToast(
            {
              ar: `🔮 تم اختيار ${PIECE_NAMES[clickedOwn.type].ar} للاستنساخ — اضغط على مربع فاضي!`,
              en: `🔮 Cloned ${PIECE_NAMES[clickedOwn.type].en} — click an empty square to place!`,
            },
            '#b57edc',
          );
          return;
        }
      }

      const existingIdx = powerTargeting.selectedSquares.indexOf(sq);
      if (existingIdx !== -1) {
        setPowerTargeting({
          ...powerTargeting,
          selectedSquares: powerTargeting.selectedSquares.filter((_, i) => i !== existingIdx),
          miragePieces: powerTargeting.miragePieces?.filter((_, i) => i !== existingIdx),
        });
        return;
      }
      if (!validSet.has(sq)) {
        soundEngine.playIllegal();
        return;
      }
      const nextPicked = [...powerTargeting.selectedSquares, sq];
      const nextMiragePieces =
        powerTargeting.powerId === 'shadow'
          ? [...(powerTargeting.miragePieces ?? []), powerTargeting.miragePiece]
          : undefined;
      if (nextPicked.length >= powerTargeting.maxSquares) {
        applyPvpPowerCast(
          myOnlineColor,
          powerTargeting.powerId,
          undefined,
          nextPicked,
          powerTargeting.miragePiece,
          true,
          nextMiragePieces,
        );
      } else {
        soundEngine.playMove();
        setPowerTargeting({
          ...powerTargeting,
          selectedSquares: nextPicked,
          miragePieces: nextMiragePieces,
        });
      }
    },
    [applyPvpPowerCast, myOnlineColor, powerTargeting, powerValidTargets, showToast],
  );

  const handleConfirmMultiTarget = useCallback(() => {
    if (!powerTargeting || powerTargeting.selectedSquares.length === 0) return;
    applyPvpPowerCast(
      myOnlineColor,
      powerTargeting.powerId,
      undefined,
      powerTargeting.selectedSquares,
      powerTargeting.miragePiece,
      true,
      powerTargeting.miragePieces,
    );
  }, [applyPvpPowerCast, myOnlineColor, powerTargeting]);

  // Legal moves for currently selected square
  const legalMovesForSelected = useMemo(() => {
    void fen;
    if (!selectedSquare || !matchLive || gameOver || powerTargeting) return [];
    const chess = chessRef.current;
    if (mode === 'boss' && chess.turn() !== 'w') return [];
    if (mode === 'online' && chess.turn() !== myOnlineColor) return [];
    return mode === 'online'
      ? getPvpFilteredLegalMoves(chess, effects, now, selectedSquare).moves
      : getFilteredLegalMoves(chess, effects, now, selectedSquare).moves;
  }, [selectedSquare, matchLive, gameOver, powerTargeting, fen, mode, myOnlineColor, effects, now]);

  // Legal bluff moves when the player selects one of their own PvP Mirage pieces!
  const mirageLegalTargets = useMemo((): Square[] => {
    void fen;
    if (!selectedSquare || !matchLive || gameOver || powerTargeting || mode !== 'online') return [];
    const chess = chessRef.current;
    if (chess.turn() !== myOnlineColor) return [];
    if (chess.get(selectedSquare)) return [];
    const ownMirage = effects.phantomClones.find(
      (c) => c.square === selectedSquare && c.color === myOnlineColor && c.isPvp,
    );
    if (!ownMirage) return [];
    return getMirageLegalTargets(chess, ownMirage, effects, now);
  }, [selectedSquare, matchLive, gameOver, powerTargeting, mode, fen, myOnlineColor, effects, now]);

  // Authentic diagonal capture rings when a real Pawn can attack an enemy mirage!
  const miragePawnCaptureTargets = useMemo((): Square[] => {
    void fen;
    if (!selectedSquare || !matchLive || gameOver || powerTargeting) return [];
    if (mode !== 'boss' && mode !== 'online') return [];
    const chess = chessRef.current;
    if (mode === 'boss' && chess.turn() !== 'w') return [];
    if (mode === 'online' && chess.turn() !== myOnlineColor) return [];
    return getEnemyMiragePawnCaptureTargets(chess, selectedSquare, effects);
  }, [selectedSquare, matchLive, gameOver, powerTargeting, mode, fen, myOnlineColor, effects]);

  const handleSelectSquare = useCallback(
    (sq: Square) => {
      if (!matchLive || gameOver || powerTargeting) return;
      const chess = chessRef.current;
      const turn = chess.turn();
      if (mode === 'boss' && turn !== 'w') return;
      if (mode === 'online' && turn !== myOnlineColor) return;

      // Special Mirage Pawn Bait: clicking a diagonal enemy Phantom Clone with a selected Pawn poofs the decoy!
      if (selectedSquare && (mode === 'boss' || mode === 'online')) {
        const selPiece = chess.get(selectedSquare);
        const decoy = effects.phantomClones.find((c) => c.square === sq && c.color !== turn);
        if (selPiece?.type === 'p' && selPiece.color === turn && decoy) {
          const df = Math.abs(sq.charCodeAt(0) - selectedSquare.charCodeAt(0));
          const dr = parseInt(sq[1], 10) - parseInt(selectedSquare[1], 10);
          const forwardDir = turn === 'w' ? 1 : -1;
          if (df === 1 && dr === forwardDir) {
            const curTs = Date.now();
            const updated: ActiveCheatEffects = {
              ...effectsRef.current,
              phantomClones: effectsRef.current.phantomClones.filter((c) => c.square !== sq),
              lastBurst: { id: curTs, kind: 'illusion_poof', squares: [sq], timestamp: curTs },
            };
            effectsRef.current = updated;
            setEffects(updated);
            soundEngine.playShadowMirage();
            if (mode === 'online') {
              transportRef.current?.send({ type: 'MIRAGE_POOF', square: sq });
            }
            showToast(
              { ar: 'خدعة سراب! البيدق كشف النسخة الوهمية وتلاشت!', en: 'Mirage exposed! Your pawn poked straight through smoke!' },
              '#b57edc',
            );
            setSelectedSquare(null);
            return;
          }
        }
      }

      // Clicking an enemy piece protected by Aegis Shield while a piece is selected -> feedback toast
      if (
        selectedSquare &&
        (effects.shieldedPieces ?? []).some(
          (s) => s.square === sq && s.ownerColor !== turn && s.turnsLeft > 0,
        )
      ) {
        soundEngine.playIllegal();
        showToast(
          { ar: '🛡️ القطعة دي محمية بدرع الحصن — لا يمكن أكلها في الدور ده!', en: '🛡️ That piece is protected by Aegis Shield!' },
          '#2dd4bf',
        );
        return;
      }

      // Clicking a lava square blocking current player while a piece is selected -> feedback toast
      if (
        selectedSquare &&
        effects.lavaTiles.some(
          (l) => l.square === sq && l.expiresAt > now && (l.blockedColor ?? 'w') === turn,
        )
      ) {
        soundEngine.playIllegal();
        showToast(
          { ar: 'مربع مشتعل بالحمم — ممنوع الدخول!', en: 'Molten lava tile — blocked!' },
          '#e85d2a',
        );
        return;
      }

      const piece = chess.get(sq);
      if (piece && piece.color === turn) {
        // Check if frozen!
        if (
          (mode === 'boss' || mode === 'online') &&
          effects.frozenPieces.some((f) => f.square === sq && (f.ownerColor ?? 'w') === turn)
        ) {
          soundEngine.playIllegal();
          showToast(
            { ar: 'القطعة دي متجمدة بالجليد!', en: 'This piece is frozen in ice!' },
            '#69b8f5',
          );
          setSelectedSquare(null);
          return;
        }
        setSelectedSquare((prev) => (prev === sq ? null : sq));
      } else if (
        mode === 'online' &&
        !piece &&
        effects.phantomClones.some((c) => c.square === sq && c.color === turn && c.isPvp)
      ) {
        // Selecting one of your own movable PvP Mirage pieces!
        if (effects.frozenPieces.some((f) => f.square === sq && (f.ownerColor ?? 'w') === turn)) {
          soundEngine.playIllegal();
          showToast(
            { ar: 'القطعة دي متجمدة بالجليد!', en: 'This piece is frozen in ice!' },
            '#69b8f5',
          );
          setSelectedSquare(null);
          return;
        }
        if (chess.inCheck()) {
          soundEngine.playIllegal();
          showToast(
            {
              ar: 'ملكك في كش! لازم تحمي الملك بنقلة حقيقية الأول.',
              en: 'Your King is in check! Resolve check with a real move first.',
            },
            '#e85d2a',
          );
          setSelectedSquare(null);
          return;
        }
        setSelectedSquare((prev) => (prev === sq ? null : sq));
      } else {
        setSelectedSquare(null);
      }
    },
    [effects.frozenPieces, effects.lavaTiles, effects.phantomClones, effects.shieldedPieces, gameOver, matchLive, mode, myOnlineColor, now, powerTargeting, selectedSquare, showToast],
  );

  const handleAttemptMove = useCallback(
    (from: Square, to: Square, viaDrag = false) => {
      if (!matchLive || gameOver || powerTargeting) return;
      const chess = chessRef.current;
      const turn = chess.turn();
      if (mode === 'boss' && turn !== 'w') return;
      if (mode === 'online' && turn !== myOnlineColor) return;

      // Check Aegis Shield capture protection
      if (
        mode === 'online' &&
        (effects.shieldedPieces ?? []).some(
          (s) => s.square === to && s.ownerColor !== turn && s.turnsLeft > 0,
        )
      ) {
        soundEngine.playIllegal();
        showToast(
          { ar: '🛡️ القطعة دي محمية بدرع الحصن — لا يمكن أكلها في الدور ده!', en: '🛡️ That piece is protected by Aegis Shield!' },
          '#2dd4bf',
        );
        return;
      }

      // Check Lava block for active player
      if (
        (mode === 'boss' || mode === 'online') &&
        effects.lavaTiles.some(
          (l) => l.square === to && l.expiresAt > now && (l.blockedColor ?? 'w') === turn,
        )
      ) {
        soundEngine.playIllegal();
        showToast(
          { ar: 'مربع مشتعل بالحمم — ممنوع الدخول!', en: 'Molten lava tile — blocked!' },
          '#e85d2a',
        );
        return;
      }

      // Check if moving one of your own PvP Mirage pieces (Bluff Move!)
      if (mode === 'online' && !chess.get(from)) {
        const ownMirage = effects.phantomClones.find(
          (c) => c.square === from && c.color === turn && c.isPvp,
        );
        if (ownMirage) {
          if (chess.inCheck()) {
            soundEngine.playIllegal();
            showToast(
              {
                ar: 'ملكك في كش! لازم تحمي الملك بنقلة حقيقية الأول.',
                en: 'Your King is in check! Resolve check with a real move first.',
              },
              '#e85d2a',
            );
            setSelectedSquare(null);
            return;
          }
          commitMirageMove(from, to, viaDrag);
          return;
        }
      }

      const { moves: allowed } =
        mode === 'online'
          ? getPvpFilteredLegalMoves(chess, effects, now, from)
          : getFilteredLegalMoves(chess, effects, now, from);
      const matching = allowed.filter((m) => m.to === to);
      if (matching.length === 0) {
        // Check if dragging pawn onto an enemy Phantom Clone diagonally
        const selPiece = chess.get(from);
        const decoy = effects.phantomClones.find((c) => c.square === to && c.color !== turn);
        if (selPiece?.type === 'p' && selPiece.color === turn && decoy) {
          const df = Math.abs(to.charCodeAt(0) - from.charCodeAt(0));
          const dr = parseInt(to[1], 10) - parseInt(from[1], 10);
          const forwardDir = turn === 'w' ? 1 : -1;
          if (df === 1 && dr === forwardDir) {
            const curTs = Date.now();
            const updated: ActiveCheatEffects = {
              ...effectsRef.current,
              phantomClones: effectsRef.current.phantomClones.filter((c) => c.square !== to),
              lastBurst: { id: curTs, kind: 'illusion_poof', squares: [to], timestamp: curTs },
            };
            effectsRef.current = updated;
            setEffects(updated);
            soundEngine.playShadowMirage();
            if (mode === 'online') {
              transportRef.current?.send({ type: 'MIRAGE_POOF', square: to });
            }
            showToast(
              { ar: 'خدعة سراب! القطعة دي كانت وهمية وتلاشت!', en: 'Mirage decoy vanished into smoke!' },
              '#b57edc',
            );
            setSelectedSquare(null);
            return;
          }
        }
        soundEngine.playIllegal();
        setSelectedSquare(null);
        return;
      }

      // Check pawn promotion
      if (matching.some((m) => m.promotion)) {
        setPendingPromotion({ from, to, color: turn });
        return;
      }

      commitHumanMove(from, to, undefined, viaDrag);
    },
    [commitHumanMove, commitMirageMove, effects, gameOver, matchLive, mode, myOnlineColor, now, powerTargeting, showToast],
  );

  // Deploy Anti-Cheat Shield (blocks active Telegraph OR dispels active persistent cheat!)
  const hasActiveDispellableCheat = useMemo(() => {
    const sandActive = Boolean(effects.sandstormUntil && now < effects.sandstormUntil);
    const lavaActive = effects.lavaTiles.some((l) => l.expiresAt > now);
    return (
      Boolean(telegraph) ||
      sandActive ||
      effects.frozenPieces.length > 0 ||
      lavaActive ||
      effects.phantomClones.length > 0 ||
      effects.doubleTurnPending
    );
  }, [effects, now, telegraph]);

  const canUseShield =
    mode === 'boss' &&
    matchLive &&
    !gameOver &&
    shieldMode === 'shield' &&
    shieldsLeft > 0 &&
    hasActiveDispellableCheat;

  const handleDeployShield = useCallback(() => {
    if (!canUseShield) return;
    const curTs = Date.now();
    const curBoss = BOSSES[bossIdRef.current];
    const cfg = curBoss.difficulties[difficultyRef.current];

    setShieldsLeft((prev) => Math.max(0, prev - 1));
    soundEngine.playShieldBlock();

    const blockedIncoming = Boolean(telegraphRef.current);
    if (blockedIncoming) {
      telegraphRef.current = null;
      setTelegraph(null);
      cooldownRef.current = cfg.cooldownSec;
      setCheatCooldownSec(cfg.cooldownSec);
    }

    const cleared: ActiveCheatEffects = {
      ...createEmptyEffects(),
      lastBurst: {
        id: curTs,
        kind: 'shield_block',
        squares: [],
        timestamp: curTs,
      },
    };
    effectsRef.current = cleared;
    setEffects(cleared);

    setBossMood('angry');
    setBossMessage(pickDialogue(curBoss, 'cheatBlocked'));

    const msg: LocalizedText = blockedIncoming
      ? { ar: 'صدّيت غشّة الزعيم بالدرع المضاد!', en: 'Anti-Cheat Shield blocked the boss cheat!' }
      : { ar: 'ألغيت تأثير الغش بالدرع المضاد!', en: 'Anti-Cheat Shield dispelled all active cheats!' };

    showToast(msg, '#81b64c');
    setCheatLogs((prev) => [
      ...prev,
      {
        id: `${curTs}-shield`,
        moveNumber: Math.max(1, Math.ceil(movesRef.current.length / 2)),
        type: 'shield',
        text: msg,
        accentColor: '#81b64c',
      },
    ]);
  }, [canUseShield, showToast]);

  const handleUndo2P = useCallback(() => {
    if (mode !== 'local2p' || !matchLive || gameOver || moves.length === 0) return;
    const chess = chessRef.current;
    chess.undo();
    const nextMoves = moves.slice(0, -1);
    movesRef.current = nextMoves;
    setMoves(nextMoves);
    const prev = nextMoves[nextMoves.length - 1];
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
    setSelectedSquare(null);
    setFen(chess.fen());
    soundEngine.playMove();
  }, [gameOver, matchLive, mode, moves]);

  const handleResign = useCallback(() => {
    if (!matchLive || gameOver) return;
    if (mode === 'online') {
      transportRef.current?.send({ type: 'RESIGN', loser: myOnlineColor });
      finishGame({ winner: myOnlineColor === 'w' ? 'b' : 'w', reason: 'resign' });
      return;
    }
    const loser = mode === 'boss' ? 'w' : chessRef.current.turn();
    finishGame({ winner: loser === 'w' ? 'b' : 'w', reason: 'resign' });
  }, [finishGame, gameOver, matchLive, mode, myOnlineColor]);

  const material = useMemo(() => {
    void fen;
    return computeMaterialAndCaptured(chessRef.current, []);
  }, [fen]);

  const currentTurn = useMemo(() => {
    void fen;
    return chessRef.current.turn();
  }, [fen]);

  // Progress bar for Boss PlayerBar
  const bossBarCheatProgress =
    mode === 'boss' && matchLive
      ? telegraph
        ? 1
        : cheatMaxCooldownSec > 0
        ? (cheatMaxCooldownSec - cheatCooldownSec) / cheatMaxCooldownSec
        : 0
      : undefined;

  const topIsBlack = !flipped;

  const renderPlayerStrip = (color: Color) => {
    const isBossStrip = mode === 'boss' && color === 'b';
    const onlineHostColor = onlineLobby.hostColor;
    const onlineNameForColor =
      color === onlineHostColor ? onlineLobby.hostName : onlineLobby.guestName;

    return (
      <PlayerBar
        isBoss={isBossStrip}
        bossId={isBossStrip ? bossId : undefined}
        bossMood={isBossStrip ? bossMood : 'neutral'}
        difficulty={isBossStrip ? difficulty : undefined}
        playerName={
          mode === 'boss'
            ? color === 'b'
              ? boss.name[lang]
              : t('playerYou', lang)
            : mode === 'online'
            ? `${onlineNameForColor}${color === myOnlineColor ? ` (${t('youTag', lang)})` : ''}`
            : color === 'b'
            ? t('blackPlayer', lang)
            : t('whitePlayer', lang)
        }
        elo={isBossStrip ? boss.difficulties[difficulty].elo : undefined}
        capturedPieces={color === 'w' ? material.capturedByWhite : material.capturedByBlack}
        capturedColor={color === 'w' ? 'b' : 'w'}
        materialAdvantage={color === 'w' ? material.whiteAdvantage : -material.whiteAdvantage}
        clockSec={color === 'w' ? whiteClock : blackClock}
        isActiveTurn={matchLive && !gameOver && currentTurn === color}
        cheatProgress={isBossStrip ? bossBarCheatProgress : undefined}
        cheatTelegraphing={isBossStrip && Boolean(telegraph)}
        isThinking={isBossStrip && isBossThinking}
        shieldsLeft={mode === 'boss' && color === 'w' && shieldMode === 'shield' ? shieldsLeft : undefined}
        lang={lang}
      />
    );
  };

  const handleReturnHome = useCallback(() => {
    if (modeRef.current === 'online') {
      handleLeaveOnlineRoom();
    } else {
      resetToLobby('boss');
    }
    setBoardOnly(false);
    setMobileSheetOpen(false);
    setActiveNav('home');
  }, [handleLeaveOnlineRoom, resetToLobby]);

  useEffect(() => {
    if (!matchLive) {
      setMobileSheetOpen(false);
    }
  }, [matchLive]);

  const isHomePage = activeNav === 'home' && !boardOnly;

  return (
    <div
      className={`app-shell ${boardOnly ? 'is-board-only' : ''} ${
        isHomePage ? 'is-home-page' : ''
      } ${matchLive && !boardOnly ? 'is-mobile-live' : ''}`}
    >
      {/* Full Landing Home Page (first screen before entering the game arena) */}
      {isHomePage ? (
        <HomeLandingPage
          lang={lang}
          soundEnabled={soundEnabled}
          boardTheme={boardTheme}
          boardThemeId={boardThemeId}
          progress={progress}
          canInstallPwa={pwa.canPromptInstall}
          onInstallPwa={pwa.triggerInstall}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onSelectBoardTheme={setBoardThemeId}
          onEnterBossArena={(chosenBoss) => {
            if (chosenBoss) {
              setBossId(chosenBoss);
              setBossMessage(pickDialogue(BOSSES[chosenBoss], 'intro'));
            }
            resetToLobby('boss');
            setActiveNav('bosses');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onEnterOnline={() => {
            resetToLobby('online');
            setActiveNav('online');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onEnterLocal2P={() => {
            resetToLobby('local2p');
            setActiveNav('local2p');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onEnterCompendium={() => {
            setActiveNav('compendium');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
        />
      ) : (
        <>
      {/* Left Chess.com-style Dark Navigation Sidebar (hidden in Board-Only Focus Mode) */}
      {!boardOnly && (
        <aside className="left-rail">
          <button
            type="button"
            className="rail-brand rail-brand-btn"
            onClick={handleReturnHome}
            title={t('navHome', lang)}
          >
            <div className="brand-mark">
              <Crown size={22} />
            </div>
            <div className="brand-text">
              <span className="brand-name">{t('brandTitle', lang)}</span>
              <span className="brand-sub">{t('brandSub', lang)}</span>
            </div>
          </button>

          <nav className="rail-nav">
            <button
              type="button"
              className={`rail-nav-btn ${activeNav === 'bosses' ? 'is-active' : ''}`}
              onClick={() => {
                setActiveNav('bosses');
                if (mode !== 'boss') {
                  if (mode === 'online') handleLeaveOnlineRoom();
                  resetToLobby('boss');
                }
              }}
            >
              <Swords size={19} />
              <span>{t('navBosses', lang)}</span>
            </button>

            <button
              type="button"
              className={`rail-nav-btn ${activeNav === 'online' ? 'is-active' : ''}`}
              onClick={() => {
                setActiveNav('online');
                if (mode !== 'online') {
                  resetToLobby('online');
                }
              }}
            >
              <Wifi size={19} />
              <span>{t('navOnline', lang)}</span>
            </button>

            <button
              type="button"
              className={`rail-nav-btn ${activeNav === 'local2p' ? 'is-active' : ''}`}
              onClick={() => {
                setActiveNav('local2p');
                if (mode !== 'local2p') {
                  if (mode === 'online') handleLeaveOnlineRoom();
                  resetToLobby('local2p');
                }
              }}
            >
              <Users size={19} />
              <span>{t('navLocal2p', lang)}</span>
            </button>

            <button
              type="button"
              className={`rail-nav-btn ${activeNav === 'compendium' ? 'is-active' : ''}`}
              onClick={() => setActiveNav('compendium')}
            >
              <Trophy size={19} />
              <span>{t('navCompendium', lang)}</span>
            </button>
          </nav>

          <div className="rail-footer">
            {/* Board Theme Swatches */}
            <div className="rail-theme-picker">
              <div className="rail-mini-label">
                <Palette size={14} />
                <span>{t('boardTheme', lang)}</span>
              </div>
              <div className="theme-swatch-row">
                {BOARD_THEMES.map((bt) => (
                  <button
                    key={bt.id}
                    type="button"
                    title={bt.name[lang]}
                    className={`theme-swatch ${boardThemeId === bt.id ? 'is-active' : ''}`}
                    onClick={() => setBoardThemeId(bt.id)}
                    style={{
                      background: `linear-gradient(135deg, ${bt.light} 50%, ${bt.dark} 50%)`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Compact Board-Only Focus Button for Mobile Live Header */}
            {matchLive && (
              <button
                type="button"
                className="rail-util-btn rail-mobile-focus-btn"
                title={t('boardOnlyMode', lang)}
                onClick={() => {
                  setBoardOnly(true);
                  setBoardZoom(1);
                }}
              >
                <Maximize2 size={15} />
              </button>
            )}

            {/* One-tap Install PWA button when browser supports install */}
            {pwa.canPromptInstall && (
              <button
                type="button"
                className="rail-util-btn rail-install-btn"
                title={t('pwaInstallShort', lang)}
                onClick={pwa.triggerInstall}
              >
                <Download size={16} />
                <span className="util-label">{t('pwaInstallShort', lang)}</span>
              </button>
            )}

            {/* Compact Theme Cycle Button for Mobile & Tablet header */}
            <button
              type="button"
              className="rail-util-btn rail-theme-cycle-btn"
              title={`${t('boardTheme', lang)}: ${boardTheme.name[lang]}`}
              onClick={() => {
                const idx = BOARD_THEMES.findIndex((bt) => bt.id === boardThemeId);
                const next = BOARD_THEMES[(idx + 1) % BOARD_THEMES.length];
                setBoardThemeId(next.id);
              }}
            >
              <span
                className="theme-mini-dot"
                style={{
                  background: `linear-gradient(135deg, ${boardTheme.light} 50%, ${boardTheme.dark} 50%)`,
                }}
              />
              <span className="util-label">{boardTheme.name[lang]}</span>
            </button>

            <button
              type="button"
              className="rail-util-btn"
              title={soundEnabled ? t('soundOn', lang) : t('soundOff', lang)}
              onClick={() => setSoundEnabled((prev) => !prev)}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span className="util-label">{soundEnabled ? t('soundOn', lang) : t('soundOff', lang)}</span>
            </button>

            <button
              type="button"
              className="rail-util-btn"
              title={lang === 'ar' ? 'English' : 'العربية'}
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
            >
              <Globe size={16} />
              <span className="util-label">{lang === 'ar' ? 'English' : 'العربية'}</span>
            </button>
          </div>
        </aside>
      )}

      {/* Full-Screen Elemental Ambient Canvas Animation in the empty spaces beside the board */}
      {boardOnly && (
        <BossAmbientCanvas
          bossId={mode === 'boss' ? bossId : 'desert'}
          active={boardOnly}
          intensify={
            Boolean(telegraph) ||
            Boolean(effects.sandstormUntil && now < effects.sandstormUntil) ||
            effects.lavaTiles.some((l) => l.expiresAt > now)
          }
        />
      )}

      {/* Full-Screen Flanking Boss Character Portrait & Speech Stage (visible when space permits) */}
      {boardOnly && mode === 'boss' && (
        <>
          <aside
            className={`fs-flank fs-boss-flank ${boardZoom > 1.28 ? 'is-compact' : ''} ${
              telegraph ? 'is-telegraph' : ''
            }`}
            style={
              {
                '--boss-accent': boss.accentColor,
                '--boss-soft': boss.accentSoft,
              } as React.CSSProperties
            }
          >
            <div className="fs-boss-stage">
              <div className={`fs-boss-portrait-ring ${bossMood === 'cheating' ? 'is-cheating' : ''}`}>
                <BossAvatar bossId={bossId} size={108} mood={bossMood} rounded={18} />
                <span className="fs-boss-elo" dir="ltr">
                  {boss.difficulties[difficulty].elo}
                </span>
              </div>

              <div className="fs-boss-identity">
                <h3 className="fs-boss-name">{boss.name[lang]}</h3>
                <div className="fs-boss-tags">
                  <span
                    className="fs-tag-elem"
                    style={{ background: boss.accentSoft, color: boss.accentColor }}
                  >
                    {boss.element[lang]}
                  </span>
                  <span
                    className="fs-tag-diff"
                    style={{ color: DIFFICULTY_META[difficulty].color }}
                  >
                    {DIFFICULTY_META[difficulty].label[lang]}
                  </span>
                </div>
              </div>

              {/* Boss Live Speech Bubble with directional pointer & smooth pop animation */}
              <div
                key={`${bossId}-${bossMessage.en}`}
                className="fs-speech-bubble"
              >
                <div className="fs-speech-header">
                  <span>{boss.name[lang]}</span>
                  {isBossThinking && (
                    <span className="fs-thinking-dots" aria-label="thinking">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
                <p className="fs-speech-text">{bossMessage[lang]}</p>
              </div>
            </div>
          </aside>

          {/* Opposite Flank: Live Cheat Radar, Clocks & Quick Shield */}
          <aside
            className={`fs-flank fs-status-flank ${boardZoom > 1.28 ? 'is-compact' : ''}`}
            style={
              {
                '--boss-accent': boss.accentColor,
                '--boss-soft': boss.accentSoft,
              } as React.CSSProperties
            }
          >
            <div className="fs-status-card">
              <div className="fs-cheat-head">
                {telegraph ? (
                  <AlertTriangle size={16} color="#ff5d52" />
                ) : (
                  <Sparkles size={15} color={boss.accentColor} />
                )}
                <span className="fs-cheat-name">
                  {telegraph ? t('cheatIncoming', lang) : boss.cheatName[lang]}
                </span>
              </div>

              <div className={`fs-countdown-big ${telegraph ? 'is-danger' : ''}`} dir="ltr">
                {matchLive
                  ? telegraph
                    ? `${Math.max(0, telegraph.secondsLeft).toFixed(1)}s`
                    : `${Math.max(0, Math.ceil(cheatCooldownSec))}s`
                  : 'READY'}
              </div>

              <div className="fs-meter-track">
                <div
                  className="fs-meter-fill"
                  style={{
                    width: `${
                      matchLive
                        ? Math.min(100, Math.max(4, (bossBarCheatProgress ?? 0) * 100))
                        : 30
                    }%`,
                    backgroundColor: telegraph ? '#ff5d52' : boss.accentColor,
                  }}
                />
              </div>

              {telegraph && (
                <p className="fs-telegraph-note">{telegraph.label[lang]}</p>
              )}

              {/* Compact Side Clocks */}
              <div className="fs-clocks-pair" dir="ltr">
                <div className={`fs-mini-clock ${matchLive && currentTurn === 'b' ? 'is-running' : ''}`}>
                  <span className="fs-clock-lbl">{boss.element[lang]}</span>
                  <strong>{formatClock(blackClock)}</strong>
                </div>
                <div className={`fs-mini-clock ${matchLive && currentTurn === 'w' ? 'is-running' : ''}`}>
                  <span className="fs-clock-lbl">{lang === 'ar' ? 'أنت' : 'You'}</span>
                  <strong>{formatClock(whiteClock)}</strong>
                </div>
              </div>

              {shieldMode === 'shield' && matchLive && (
                <button
                  type="button"
                  className={`shield-deploy-btn ${canUseShield ? 'is-ready' : ''}`}
                  disabled={!canUseShield || Boolean(gameOver)}
                  onClick={handleDeployShield}
                >
                  <Shield size={15} />
                  <span className="shield-btn-text">
                    {canUseShield ? t('activateShield', lang) : t('shieldsLeft', lang)}
                  </span>
                  <span className="shield-count-badge" dir="ltr">
                    {shieldsLeft}
                  </span>
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {/* Full-Screen Online PvP Powers Dock on the flank during Board-Only mode */}
      {boardOnly && mode === 'online' && matchLive && onlineLobby.rulesMode === 'powers' && (
        <aside className={`fs-flank fs-status-flank ${boardZoom > 1.28 ? 'is-compact' : ''}`}>
          <div className="fs-status-card">
            <PvpPowerBar
              myPowers={myPvpPowers}
              charges={myPowerCharges}
              myColor={myOnlineColor}
              isMyTurn={currentTurn === myOnlineColor && !gameOver}
              usedPowerThisTurn={usedPowerThisTurn}
              canRewind={Boolean(onlineRewindRef.current[myOnlineColor])}
              targeting={powerTargeting}
              lang={lang}
              onStartPower={handleStartPvpPower}
              onSelectMiragePiece={(piece) =>
                setPowerTargeting((prev) => (prev ? { ...prev, miragePiece: piece } : null))
              }
              onConfirmMultiTarget={handleConfirmMultiTarget}
              onCancelTargeting={() => setPowerTargeting(null)}
            />
          </div>
        </aside>
      )}

      {/* Floating Minimalist Zoom & Focus HUD when in Board-Only Mode */}
      {boardOnly && (
        <div className="board-only-hud">
          <button
            type="button"
            className="hud-btn hud-exit"
            onClick={() => setBoardOnly(false)}
            title={t('exitBoardOnly', lang)}
          >
            <Minimize2 size={15} />
            <span>{t('exitBoardOnly', lang)}</span>
          </button>

          <div className="hud-divider" />

          <div className="hud-zoom-group" dir="ltr">
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => adjustZoom(-0.12)}
              title={t('zoomOut', lang)}
              aria-label={t('zoomOut', lang)}
            >
              <ZoomOut size={15} />
            </button>

            <input
              type="range"
              className="hud-zoom-slider"
              min={55}
              max={220}
              step={5}
              value={Math.round(boardZoom * 100)}
              onChange={(e) => setBoardZoom(clampZoom(Number(e.target.value) / 100))}
              aria-label="Board Zoom"
            />

            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => adjustZoom(0.12)}
              title={t('zoomIn', lang)}
              aria-label={t('zoomIn', lang)}
            >
              <ZoomIn size={15} />
            </button>

            <button
              type="button"
              className="hud-pct-btn"
              onClick={() => setBoardZoom(1)}
              title={t('resetZoom', lang)}
            >
              {Math.round(boardZoom * 100)}%
            </button>
          </div>

          <div className="hud-divider" />

          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setFlipped((f) => !f)}
            title={t('flipBoard', lang)}
          >
            <ArrowUpDown size={15} />
          </button>

          <button
            type="button"
            className={`hud-icon-btn ${showBarsInBoardOnly ? 'is-on' : ''}`}
            onClick={() => setShowBarsInBoardOnly((s) => !s)}
            title={t('toggleHudBars', lang)}
          >
            <Clock size={15} />
          </button>

          {!matchLive && (
            <button
              type="button"
              className="hud-btn hud-play"
              onClick={() =>
                startMatch(
                  activeNav === 'local2p' ? 'local2p' : 'boss',
                  bossId,
                  difficulty,
                  activeNav === 'local2p' ? 'pure' : shieldMode,
                  timeControlSec,
                )
              }
            >
              <Swords size={14} />
              <span>{t('startMatch', lang)}</span>
            </button>
          )}

          {canUseShield && (
            <button
              type="button"
              className="hud-btn hud-shield"
              onClick={handleDeployShield}
            >
              <Shield size={14} />
              <span>{t('activateShield', lang)} ({shieldsLeft})</span>
            </button>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <main className={`main-workspace ${boardOnly ? 'is-board-only' : ''}`}>
        {activeNav === 'compendium' && !boardOnly ? (
          <CompendiumView
            progress={progress}
            lang={lang}
            onChallengeBoss={(id, diff) => {
              setActiveNav('bosses');
              setBossId(id);
              setDifficulty(diff);
              startMatch('boss', id, diff, shieldMode, timeControlSec);
            }}
          />
        ) : (
          <div className={`arena-layout ${boardOnly ? 'is-board-only' : ''}`}>
            {/* Center Chessboard Column with Zoom & Board-Only Support */}
            <section
              className={`board-column ${boardOnly ? 'is-board-only' : ''}`}
              style={
                {
                  width: `${
                    zoomedBoardPx +
                    (!boardOnly && mode === 'boss' ? (viewportSize.w <= 600 ? 22 : 30) : 0)
                  }px`,
                  ...(mode === 'boss' ? { '--boss-accent': boss.accentColor } : {}),
                } as React.CSSProperties
              }
            >
              {/* Compact Zoom + Board-Only Quick Strip in Normal Mode */}
              {!boardOnly && (
                <div className="board-quick-toolbar">
                  <div className="quick-zoom-controls" dir="ltr">
                    <button
                      type="button"
                      className="quick-tool-btn"
                      onClick={() => adjustZoom(-0.1)}
                      title={t('zoomOut', lang)}
                      aria-label={t('zoomOut', lang)}
                    >
                      <ZoomOut size={14} />
                    </button>
                    <button
                      type="button"
                      className="quick-zoom-pct"
                      onClick={() => setBoardZoom(1)}
                      title={t('resetZoom', lang)}
                    >
                      {Math.round(boardZoom * 100)}%
                    </button>
                    <button
                      type="button"
                      className="quick-tool-btn"
                      onClick={() => adjustZoom(0.1)}
                      title={t('zoomIn', lang)}
                      aria-label={t('zoomIn', lang)}
                    >
                      <ZoomIn size={14} />
                    </button>
                    {boardZoom !== 1 && (
                      <button
                        type="button"
                        className="quick-tool-btn"
                        onClick={() => setBoardZoom(1)}
                        title={t('resetZoom', lang)}
                      >
                        <RotateCcw size={13} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="quick-focus-btn"
                    onClick={() => {
                      setBoardOnly(true);
                      setBoardZoom(1);
                    }}
                  >
                    <Maximize2 size={14} />
                    <span>{t('boardOnlyMode', lang)}</span>
                  </button>
                </div>
              )}

              {(!boardOnly || showBarsInBoardOnly) && renderPlayerStrip(topIsBlack ? 'b' : 'w')}

              <div
                ref={boardWheelRef}
                className="board-with-gauge"
                dir="ltr"
              >
                {/* Iconic Chess.com-style Vertical Bar — Boss Cheat Charge Gauge */}
                {mode === 'boss' && (!boardOnly || showBarsInBoardOnly) && (
                  <div
                    className={`vertical-threat-bar ${telegraph ? 'is-warning' : ''}`}
                    title={boss.cheatName[lang]}
                  >
                    <div
                      className="vertical-threat-fill"
                      style={{
                        height: `${
                          matchLive
                            ? Math.min(100, Math.max(4, (bossBarCheatProgress ?? 0) * 100))
                            : 28
                        }%`,
                        background: telegraph
                          ? 'linear-gradient(180deg, #ff5d52 0%, #c92a2a 100%)'
                          : `linear-gradient(180deg, ${boss.accentColor} 0%, ${boss.accentColor}99 100%)`,
                      }}
                    />
                    <span className="vertical-threat-val">
                      {matchLive
                        ? telegraph
                          ? '!'
                          : `${Math.max(0, Math.ceil(cheatCooldownSec))}`
                        : '⚡'}
                    </span>
                  </div>
                )}

                <div className="board-stage">
                  <ChessBoard
                    chess={chessRef.current}
                    fen={fen}
                    theme={boardTheme}
                    flipped={flipped}
                    viewerColor={mode === 'online' ? myOnlineColor : 'w'}
                    canInteract={
                      matchLive &&
                      !gameOver &&
                      (mode === 'local2p' ||
                        (mode === 'online' ? currentTurn === myOnlineColor : currentTurn === 'w'))
                    }
                    selectedSquare={selectedSquare}
                    legalMovesForSelected={legalMovesForSelected}
                    mirageLegalTargets={mirageLegalTargets}
                    miragePawnCaptureTargets={miragePawnCaptureTargets}
                    lastMove={lastMove}
                    animatedMove={animatedMove}
                    effects={effects}
                    telegraph={telegraph}
                    now={now}
                    lang={lang}
                    pendingPromotion={pendingPromotion}
                    powerTargetSquares={powerTargeting ? powerValidTargets : undefined}
                    powerSelectedSquares={powerTargeting?.selectedSquares}
                    powerCloneableSquares={powerTargeting ? powerCloneableSquares : undefined}
                    powerPickedMirages={powerTargeting ? powerPickedMirages : undefined}
                    powerAccentColor={powerTargeting ? PVP_POWERS[powerTargeting.powerId].accentColor : undefined}
                    onPowerTargetClick={powerTargeting ? handleBoardPowerTargetClick : undefined}
                    onSelectSquare={handleSelectSquare}
                    onAttemptMove={handleAttemptMove}
                    onChoosePromotion={(piece) => {
                      if (pendingPromotion) {
                        commitHumanMove(pendingPromotion.from, pendingPromotion.to, piece);
                      }
                    }}
                    onCancelPromotion={() => setPendingPromotion(null)}
                    onResizeByPx={handleResizeByPx}
                  />

                  {/* Live Toast Notification Banner */}
                  {toast && (
                    <div
                      className="board-toast"
                      style={
                        toast.color
                          ? { borderColor: toast.color, boxShadow: `0 6px 24px ${toast.color}33` }
                          : undefined
                      }
                    >
                      {toast.text[lang]}
                    </div>
                  )}

                  {/* Game Over Overlay Card */}
                  {gameOver && (
                    <GameOverModal
                      gameOver={gameOver}
                      mode={mode}
                      myOnlineColor={myOnlineColor}
                      bossId={bossId}
                      difficulty={difficulty}
                      shieldMode={shieldMode}
                      bossQuote={bossMessage}
                      movesCount={moves.length}
                      cheatsSurvived={cheatLogs.filter((c) => c.type !== 'shield').length}
                      lang={lang}
                      onRematch={() => {
                        if (mode === 'online') {
                          if (onlineRole === 'host') {
                            handleStartOnlineMatch();
                          } else {
                            transportRef.current?.send({ type: 'REMATCH_REQUEST' });
                            showToast(
                              { ar: 'تم إرسال طلب إعادة المباراة لصاحبك!', en: 'Rematch request sent to host!' },
                              '#81b64c',
                            );
                          }
                        } else {
                          startMatch(mode, bossId, difficulty, shieldMode, timeControlSec);
                        }
                      }}
                      onBackToLobby={() => {
                        if (mode === 'online') {
                          transportRef.current?.send({ type: 'BACK_TO_LOBBY' });
                          setMatchLive(false);
                          matchLiveRef.current = false;
                          setGameOver(null);
                          gameOverRef.current = null;
                          setPowerTargeting(null);
                        } else {
                          resetToLobby(mode);
                        }
                      }}
                    />
                  )}
                </div>
              </div>

              {(!boardOnly || showBarsInBoardOnly) && renderPlayerStrip(topIsBlack ? 'w' : 'b')}

              {/* Native Zero-Scroll Mobile Live Tactical Strip (<= 600px, during active match) */}
              {matchLive && !boardOnly && (
                <div className="mobile-live-tactical-strip">
                  {mode === 'boss' && (
                    <div
                      className={`mobile-boss-live-bar ${telegraph ? 'is-telegraph' : ''}`}
                      style={
                        {
                          '--boss-accent': boss.accentColor,
                          '--boss-soft': boss.accentSoft,
                        } as React.CSSProperties
                      }
                    >
                      <span className="mobile-boss-cd" dir="ltr">
                        {telegraph ? (
                          <>
                            <AlertTriangle size={12} color="#ff5d52" />
                            {Math.max(0, telegraph.secondsLeft).toFixed(1)}s
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} color={boss.accentColor} />
                            {Math.max(0, Math.ceil(cheatCooldownSec))}s
                          </>
                        )}
                      </span>
                      <span className="mobile-boss-line">
                        {telegraph ? telegraph.label[lang] : bossMessage[lang]}
                      </span>
                      {shieldMode === 'shield' && (
                        <button
                          type="button"
                          className={`mobile-shield-pill ${canUseShield ? 'is-ready' : ''}`}
                          disabled={!canUseShield || Boolean(gameOver)}
                          onClick={handleDeployShield}
                        >
                          <Shield size={13} />
                          <span dir="ltr">{shieldsLeft}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {mode === 'online' && onlineLobby.rulesMode === 'powers' && (
                    <PvpPowerBar
                      compact
                      myPowers={myPvpPowers}
                      charges={myPowerCharges}
                      myColor={myOnlineColor}
                      isMyTurn={currentTurn === myOnlineColor && !gameOver}
                      usedPowerThisTurn={usedPowerThisTurn}
                      canRewind={Boolean(onlineRewindRef.current[myOnlineColor])}
                      targeting={powerTargeting}
                      lang={lang}
                      onStartPower={handleStartPvpPower}
                      onSelectMiragePiece={(piece) =>
                        setPowerTargeting((prev) => (prev ? { ...prev, miragePiece: piece } : null))
                      }
                      onConfirmMultiTarget={handleConfirmMultiTarget}
                      onCancelTargeting={() => setPowerTargeting(null)}
                    />
                  )}

                  {(mode === 'local2p' || (mode === 'online' && onlineLobby.rulesMode === 'classic')) && (
                    <div className="mobile-turn-pill">
                      <span className={`turn-dot ${currentTurn === 'w' ? 'dot-white' : 'dot-black'}`} />
                      <span>
                        {mode === 'online'
                          ? currentTurn === myOnlineColor
                            ? t('yourTurn', lang)
                            : `${onlineRole === 'host' ? onlineLobby.guestName : onlineLobby.hostName}...`
                          : currentTurn === 'w'
                          ? t('whiteTurn', lang)
                          : t('blackTurn', lang)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Compact Mobile/Tablet Boss Speech Strip in Board-Only Full-Screen Mode (< 1120px) */}
              {boardOnly && mode === 'boss' && (
                <div
                  className={`fs-mobile-boss-strip ${telegraph ? 'is-telegraph' : ''}`}
                  style={
                    {
                      '--boss-accent': boss.accentColor,
                      '--boss-soft': boss.accentSoft,
                    } as React.CSSProperties
                  }
                >
                  <BossAvatar bossId={bossId} size={44} mood={bossMood} rounded={10} />
                  <div className="fs-mobile-boss-body">
                    <div className="fs-mobile-boss-top">
                      <span className="fs-mobile-boss-name">{boss.name[lang]}</span>
                      <span className="fs-mobile-timer" dir="ltr">
                        {matchLive
                          ? telegraph
                            ? `${Math.max(0, telegraph.secondsLeft).toFixed(1)}s`
                            : `${Math.max(0, Math.ceil(cheatCooldownSec))}s`
                          : boss.element[lang]}
                      </span>
                    </div>
                    <p className="fs-mobile-boss-msg">{bossMessage[lang]}</p>
                  </div>
                </div>
              )}

              {/* Compact Mobile/Tablet PvP Power Dock in Board-Only Full-Screen Mode (< 1120px) */}
              {boardOnly && mode === 'online' && matchLive && onlineLobby.rulesMode === 'powers' && (
                <div className="fs-mobile-pvp-strip">
                  <PvpPowerBar
                    myPowers={myPvpPowers}
                    charges={myPowerCharges}
                    myColor={myOnlineColor}
                    isMyTurn={currentTurn === myOnlineColor && !gameOver}
                    usedPowerThisTurn={usedPowerThisTurn}
                    canRewind={Boolean(onlineRewindRef.current[myOnlineColor])}
                    targeting={powerTargeting}
                    lang={lang}
                    onStartPower={handleStartPvpPower}
                    onSelectMiragePiece={(piece) =>
                      setPowerTargeting((prev) => (prev ? { ...prev, miragePiece: piece } : null))
                    }
                    onConfirmMultiTarget={handleConfirmMultiTarget}
                    onCancelTargeting={() => setPowerTargeting(null)}
                  />
                </div>
              )}
            </section>

            {/* Right Chess.com Tactical Side Panel (hidden in Board-Only Mode) */}
            {!boardOnly && (
              <aside className="right-panel-column">
                {matchLive ? (
                  <ActiveMatchPanel
                    mode={mode}
                    bossId={bossId}
                    difficulty={difficulty}
                    shieldMode={shieldMode}
                    shieldsLeft={shieldsLeft}
                    bossMood={bossMood}
                    bossMessage={bossMessage}
                    cheatCooldownSec={cheatCooldownSec}
                    cheatMaxCooldownSec={cheatMaxCooldownSec}
                    telegraph={telegraph}
                    effects={effects}
                    now={now}
                    moves={moves}
                    cheatLogs={cheatLogs}
                    turn={currentTurn}
                    isBossThinking={isBossThinking}
                    isGameOver={Boolean(gameOver)}
                    lang={lang}
                    canUseShield={canUseShield}
                    onDeployShield={handleDeployShield}
                    onFlipBoard={() => setFlipped((f) => !f)}
                    onResign={handleResign}
                    onNewGame={() => startMatch(mode, bossId, difficulty, shieldMode, timeControlSec)}
                    onChangeBoss={() => resetToLobby('boss')}
                    onUndo2P={handleUndo2P}
                    onlineRoomId={onlineLobby.roomId}
                    onlineRulesMode={onlineLobby.rulesMode}
                    myOnlineColor={myOnlineColor}
                    onlineOpponentName={
                      onlineRole === 'host' ? onlineLobby.guestName : onlineLobby.hostName
                    }
                    myPvpPowers={myPvpPowers}
                    myPowerCharges={myPowerCharges}
                    usedPowerThisTurn={usedPowerThisTurn}
                    canOnlineRewind={Boolean(onlineRewindRef.current[myOnlineColor])}
                    powerTargeting={powerTargeting}
                    onStartPvpPower={handleStartPvpPower}
                    onSelectMiragePiece={(piece) =>
                      setPowerTargeting((prev) => (prev ? { ...prev, miragePiece: piece } : null))
                    }
                    onConfirmMultiTarget={handleConfirmMultiTarget}
                    onCancelTargeting={() => setPowerTargeting(null)}
                    onBackToOnlineLobby={() => {
                      transportRef.current?.send({ type: 'BACK_TO_LOBBY' });
                      setMatchLive(false);
                      matchLiveRef.current = false;
                      setGameOver(null);
                      gameOverRef.current = null;
                      setPowerTargeting(null);
                    }}
                    onLeaveOnlineRoom={handleLeaveOnlineRoom}
                  />
                ) : activeNav === 'online' ? (
                  <OnlineLobbyPanel
                    status={onlineStatus}
                    role={onlineRole}
                    errorMsg={onlineError}
                    lobby={onlineLobby}
                    localName={localName}
                    lang={lang}
                    onChangeLocalName={setLocalName}
                    onCreateRoom={handleCreateOnlineRoom}
                    onJoinRoom={handleJoinOnlineRoom}
                    onLeaveRoom={handleLeaveOnlineRoom}
                    onChangeRulesMode={(rules) => updateHostLobby({ rulesMode: rules })}
                    onChangeMaxPowers={handleChangeMaxPowers}
                    onChangeTimeControl={(sec) => {
                      updateHostLobby({ timeControlSec: sec });
                      setTimeControlSec(sec);
                      setWhiteClock(sec);
                      setBlackClock(sec);
                    }}
                    onToggleSwapColors={() =>
                      updateHostLobby({ hostColor: onlineLobby.hostColor === 'w' ? 'b' : 'w' })
                    }
                    onTogglePower={handleToggleOnlinePower}
                    onSelectAllPowers={handleSelectAllOnlinePowers}
                    onToggleReady={handleToggleGuestReady}
                    onStartOnlineMatch={handleStartOnlineMatch}
                  />
                ) : activeNav === 'local2p' ? (
                  <Local2PPanel
                    timeControlSec={timeControlSec}
                    lang={lang}
                    onSelectTimeControl={(sec) => {
                      setTimeControlSec(sec);
                      setWhiteClock(sec);
                      setBlackClock(sec);
                    }}
                    onStart2P={() => startMatch('local2p', bossId, difficulty, 'pure', timeControlSec)}
                  />
                ) : (
                  <BossSetupPanel
                    selectedBoss={bossId}
                    difficulty={difficulty}
                    shieldMode={shieldMode}
                    timeControlSec={timeControlSec}
                    progress={progress}
                    lang={lang}
                    onSelectBoss={(id) => {
                      setBossId(id);
                      setBossMessage(pickDialogue(BOSSES[id], 'intro'));
                    }}
                    onSelectDifficulty={setDifficulty}
                    onSelectShieldMode={setShieldMode}
                    onSelectTimeControl={(sec) => {
                      setTimeControlSec(sec);
                      setWhiteClock(sec);
                      setBlackClock(sec);
                    }}
                    onStartMatch={() => startMatch('boss', bossId, difficulty, shieldMode, timeControlSec)}
                  />
                )}
              </aside>
            )}
          </div>
        )}
      </main>

      {/* Native Mobile Fixed Bottom Navigation Bar (<= 768px when not in live match) */}
      {!boardOnly && (
        <nav className="mobile-bottom-nav" aria-label="Primary Navigation">
          <button
            type="button"
            className={`mobile-nav-tab ${activeNav === 'bosses' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveNav('bosses');
              if (mode !== 'boss') {
                if (mode === 'online') handleLeaveOnlineRoom();
                resetToLobby('boss');
              }
            }}
          >
            <Swords size={19} />
            <span>{t('navBosses', lang)}</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-tab ${activeNav === 'online' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveNav('online');
              if (mode !== 'online') {
                resetToLobby('online');
              }
            }}
          >
            <Wifi size={19} />
            <span>{t('navOnline', lang)}</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-tab ${activeNav === 'local2p' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveNav('local2p');
              if (mode !== 'local2p') {
                if (mode === 'online') handleLeaveOnlineRoom();
                resetToLobby('local2p');
              }
            }}
          >
            <Users size={19} />
            <span>{t('navLocal2p', lang)}</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-tab ${activeNav === 'compendium' ? 'is-active' : ''}`}
            onClick={() => setActiveNav('compendium')}
          >
            <Trophy size={19} />
            <span>{t('navCompendium', lang)}</span>
          </button>
        </nav>
      )}

      {/* Native Mobile Fixed Bottom Match Action Bar (<= 600px during live match) */}
      {matchLive && !boardOnly && (
        <nav className="mobile-match-bottom-bar" aria-label="Match Controls">
          <button
            type="button"
            className={`mobile-dock-btn ${mobileSheetOpen ? 'is-active' : ''}`}
            onClick={() => setMobileSheetOpen((open) => !open)}
          >
            <span className="mobile-dock-icon-wrap">
              <ListOrdered size={19} />
              {moves.length > 0 && (
                <span className="mobile-dock-badge" dir="ltr">
                  {moves.length}
                </span>
              )}
            </span>
            <span>{t('movesTab', lang)}</span>
          </button>

          <button
            type="button"
            className="mobile-dock-btn"
            onClick={() => setFlipped((f) => !f)}
          >
            <ArrowUpDown size={19} />
            <span>{t('flipBoard', lang)}</span>
          </button>

          {mode === 'local2p' ? (
            <button
              type="button"
              className="mobile-dock-btn"
              disabled={moves.length === 0 || Boolean(gameOver)}
              onClick={handleUndo2P}
            >
              <Undo2 size={19} />
              <span>{t('undoMove', lang)}</span>
            </button>
          ) : mode === 'online' ? (
            <button
              type="button"
              className="mobile-dock-btn"
              onClick={() => {
                transportRef.current?.send({ type: 'BACK_TO_LOBBY' });
                setMatchLive(false);
                matchLiveRef.current = false;
                setGameOver(null);
                gameOverRef.current = null;
                setPowerTargeting(null);
              }}
            >
              <SlidersHorizontal size={19} />
              <span>{t('leaveRoom', lang)}</span>
            </button>
          ) : (
            <button
              type="button"
              className="mobile-dock-btn"
              onClick={() => startMatch(mode, bossId, difficulty, shieldMode, timeControlSec)}
            >
              <RotateCcw size={19} />
              <span>{t('newGame', lang)}</span>
            </button>
          )}

          {!gameOver ? (
            <button
              type="button"
              className="mobile-dock-btn is-danger"
              onClick={handleResign}
            >
              <Flag size={19} />
              <span>{t('resign', lang)}</span>
            </button>
          ) : (
            <button
              type="button"
              className="mobile-dock-btn"
              onClick={() => resetToLobby(mode)}
            >
              <SlidersHorizontal size={19} />
              <span>{mode === 'boss' ? t('changeBoss', lang) : t('newGame', lang)}</span>
            </button>
          )}
        </nav>
      )}

      {/* Mobile Slide-Up Bottom Sheet Drawer for Full Move History & Cheat/Power Logs */}
      {mobileSheetOpen && matchLive && !boardOnly && (
        <div
          className="mobile-sheet-backdrop"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="mobile-sheet-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-sheet-header">
              <div className="mobile-sheet-handle" />
              <div className="mobile-sheet-title-row">
                <span>
                  {t('movesTab', lang)} & {mode === 'online' ? t('powersLogTab', lang) : t('cheatsTab', lang)}
                </span>
                <button
                  type="button"
                  className="mobile-sheet-close"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="mobile-sheet-body">
              <ActiveMatchPanel
                mode={mode}
                bossId={bossId}
                difficulty={difficulty}
                shieldMode={shieldMode}
                shieldsLeft={shieldsLeft}
                bossMood={bossMood}
                bossMessage={bossMessage}
                cheatCooldownSec={cheatCooldownSec}
                cheatMaxCooldownSec={cheatMaxCooldownSec}
                telegraph={telegraph}
                effects={effects}
                now={now}
                moves={moves}
                cheatLogs={cheatLogs}
                turn={currentTurn}
                isBossThinking={isBossThinking}
                isGameOver={Boolean(gameOver)}
                lang={lang}
                canUseShield={canUseShield}
                onDeployShield={() => {
                  handleDeployShield();
                  setMobileSheetOpen(false);
                }}
                onFlipBoard={() => {
                  setFlipped((f) => !f);
                  setMobileSheetOpen(false);
                }}
                onResign={() => {
                  setMobileSheetOpen(false);
                  handleResign();
                }}
                onNewGame={() => {
                  setMobileSheetOpen(false);
                  startMatch(mode, bossId, difficulty, shieldMode, timeControlSec);
                }}
                onChangeBoss={() => {
                  setMobileSheetOpen(false);
                  resetToLobby('boss');
                }}
                onUndo2P={() => {
                  handleUndo2P();
                  setMobileSheetOpen(false);
                }}
                onlineRoomId={onlineLobby.roomId}
                onlineRulesMode={onlineLobby.rulesMode}
                myOnlineColor={myOnlineColor}
                onlineOpponentName={
                  onlineRole === 'host' ? onlineLobby.guestName : onlineLobby.hostName
                }
                myPvpPowers={myPvpPowers}
                myPowerCharges={myPowerCharges}
                usedPowerThisTurn={usedPowerThisTurn}
                canOnlineRewind={Boolean(onlineRewindRef.current[myOnlineColor])}
                powerTargeting={powerTargeting}
                onStartPvpPower={(pid) => {
                  setMobileSheetOpen(false);
                  handleStartPvpPower(pid);
                }}
                onSelectMiragePiece={(piece) =>
                  setPowerTargeting((prev) => (prev ? { ...prev, miragePiece: piece } : null))
                }
                onConfirmMultiTarget={handleConfirmMultiTarget}
                onCancelTargeting={() => setPowerTargeting(null)}
                onBackToOnlineLobby={() => {
                  setMobileSheetOpen(false);
                  transportRef.current?.send({ type: 'BACK_TO_LOBBY' });
                  setMatchLive(false);
                  matchLiveRef.current = false;
                  setGameOver(null);
                  gameOverRef.current = null;
                  setPowerTargeting(null);
                }}
                onLeaveOnlineRoom={() => {
                  setMobileSheetOpen(false);
                  handleLeaveOnlineRoom();
                }}
              />
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Mobile PWA Install Banner, iOS Add-to-Home-Screen Guide & Offline Pill */}
      <PwaInstallBanner
        lang={lang}
        showBanner={pwa.showFloatingBanner && !matchLive && !boardOnly}
        isIosSafari={pwa.isIosSafari}
        isOnline={pwa.isOnline}
        iosGuideOpen={pwa.iosGuideOpen}
        onInstall={pwa.triggerInstall}
        onDismissBanner={pwa.dismissBanner}
        onCloseIosGuide={() => pwa.setIosGuideOpen(false)}
      />
    </div>
  );
}

export default App;
