import type { BoardThemeId, BossId, Difficulty, Language, ProgressMap, ShieldMode } from '../types/game';

const PROGRESS_KEY = 'bosschess_progress_v1';
const PREFS_KEY = 'bosschess_prefs_v1';

export interface UserPrefs {
  lang: Language;
  sound: boolean;
  boardTheme: BoardThemeId;
}

const DEFAULT_PREFS: UserPrefs = {
  lang: 'ar',
  sound: true,
  boardTheme: 'classic',
};

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

export function recordBossVictory(
  bossId: BossId,
  difficulty: Difficulty,
  shieldMode: ShieldMode,
  elapsedSec: number,
): ProgressMap {
  const current = loadProgress();
  const bossMap = current[bossId] ?? {};
  const existing = bossMap[difficulty] ?? { pureCleared: false, shieldCleared: false };
  const updated = {
    pureCleared: existing.pureCleared || shieldMode === 'pure',
    shieldCleared: existing.shieldCleared || shieldMode === 'shield',
    bestTimeSec:
      existing.bestTimeSec !== undefined ? Math.min(existing.bestTimeSec, elapsedSec) : elapsedSec,
  };
  const next: ProgressMap = {
    ...current,
    [bossId]: {
      ...bossMap,
      [difficulty]: updated,
    },
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
