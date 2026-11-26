import type { AchievementId, AchievementsState } from './achievements';
import { DEFAULT_PILL_STYLE, sanitizePillStyle } from './pillStyle';
import { EDITOR_COLS, EDITOR_ROWS } from './seedGenerator';
import type {
  CustomLevel,
  CustomLevelGroup,
  GameSettings,
  LeaderboardEntry,
  SavedRunState,
} from './types';

const KEYS = {
  SETTINGS: 'prism_breaker_settings_v1',
  LEADERBOARD: 'prism_breaker_leaderboard_v1',
  SAVE_STATE: 'prism_breaker_save_v1',
  ACHIEVEMENTS: 'prism_breaker_achievements_v1',
  CUSTOM_LEVELS: 'prism_breaker_custom_levels_v1',
  CUSTOM_GROUPS: 'prism_breaker_custom_groups_v1',
} as const;

export const DEFAULT_SETTINGS: GameSettings = {
  theme: 'dark',
  soundEnabled: true,
  volume: 0.55,
  musicEnabled: true,
  musicVolume: 0.45,
  screenShake: 'full',
  paddleSpeed: 1.0,
  pillStyle: { ...DEFAULT_PILL_STYLE },
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS, pillStyle: { ...DEFAULT_PILL_STYLE } };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      volume: typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_SETTINGS.volume,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      musicVolume: typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
        ? Math.min(1, Math.max(0, parsed.musicVolume))
        : DEFAULT_SETTINGS.musicVolume,
      screenShake:
        parsed.screenShake === 'off' || parsed.screenShake === 'reduced' || parsed.screenShake === 'full'
          ? parsed.screenShake
          : DEFAULT_SETTINGS.screenShake,
      paddleSpeed: typeof parsed.paddleSpeed === 'number' && Number.isFinite(parsed.paddleSpeed)
        ? Math.min(1.4, Math.max(0.7, parsed.paddleSpeed))
        : DEFAULT_SETTINGS.paddleSpeed,
      pillStyle: sanitizePillStyle(parsed.pillStyle),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, pillStyle: { ...DEFAULT_PILL_STYLE } };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / private-browsing failures
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(KEYS.LEADERBOARD);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LeaderboardEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.callsign === 'string' &&
          typeof item.score === 'number' &&
          typeof item.stage === 'number'
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function addLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'dateIso'>
): LeaderboardEntry[] {
  const sanitizedCallsign = entry.callsign
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 8) || 'ACE';

  const next: LeaderboardEntry = {
    ...entry,
    callsign: sanitizedCallsign,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateIso: new Date().toISOString(),
  };

  const merged = [...loadLeaderboard(), next]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  try {
    window.localStorage.setItem(KEYS.LEADERBOARD, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }

  return merged;
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(KEYS.LEADERBOARD);
  } catch {
    // Ignore
  }
}

export function loadSavedRun(): SavedRunState | null {
  try {
    const raw = window.localStorage.getItem(KEYS.SAVE_STATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedRunState>;
    if (
      parsed.version !== 1 ||
      typeof parsed.stage !== 'number' ||
      typeof parsed.score !== 'number' ||
      typeof parsed.lives !== 'number' ||
      parsed.lives <= 0 ||
      !Array.isArray(parsed.bricks)
    ) {
      return null;
    }
    return parsed as SavedRunState;
  } catch {
    return null;
  }
}

export function writeSavedRun(state: SavedRunState): void {
  try {
    window.localStorage.setItem(KEYS.SAVE_STATE, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function clearSavedRun(): void {
  try {
    window.localStorage.removeItem(KEYS.SAVE_STATE);
  } catch {
    // Ignore
  }
}

export function loadAchievements(): AchievementsState {
  try {
    const raw = window.localStorage.getItem(KEYS.ACHIEVEMENTS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: AchievementsState = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (
        value &&
        typeof value === 'object' &&
        typeof (value as { unlockedAt?: unknown }).unlockedAt === 'string'
      ) {
        result[key as AchievementId] = {
          unlockedAt: (value as { unlockedAt: string }).unlockedAt,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveAchievements(state: AchievementsState): void {
  try {
    window.localStorage.setItem(KEYS.ACHIEVEMENTS, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearAchievements(): void {
  try {
    window.localStorage.removeItem(KEYS.ACHIEVEMENTS);
  } catch {
    // Ignore
  }
}

// --- Custom Levels & Custom Level Groups ---

function sanitizeRows(rows: unknown): string[] {
  const validChars = new Set(['.', '1', '2', '3', '4', '5', '6', 'A', 'H', 'E', 'X']);
  const arr = Array.isArray(rows) ? rows : [];
  return Array.from({ length: EDITOR_ROWS }, (_, r) => {
    const rawRow = typeof arr[r] === 'string' ? arr[r] : '';
    let clean = '';
    for (let c = 0; c < EDITOR_COLS; c++) {
      const ch = rawRow[c] ?? '.';
      clean += validChars.has(ch) ? ch : '.';
    }
    return clean;
  });
}

export function loadCustomLevels(): CustomLevel[] {
  try {
    const raw = window.localStorage.getItem(KEYS.CUSTOM_LEVELS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CustomLevel => item && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: item.id,
        name: item.name.trim().slice(0, 24) || 'Untitled',
        rows: sanitizeRows(item.rows),
        seed: typeof item.seed === 'string' ? item.seed : undefined,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveCustomLevels(levels: CustomLevel[]): void {
  try {
    window.localStorage.setItem(KEYS.CUSTOM_LEVELS, JSON.stringify(levels));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomGroups(): CustomLevelGroup[] {
  try {
    const raw = window.localStorage.getItem(KEYS.CUSTOM_GROUPS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomLevelGroup =>
          item && typeof item.id === 'string' && typeof item.name === 'string' && Array.isArray(item.levelIds)
      )
      .map((item) => ({
        id: item.id,
        name: item.name.trim().slice(0, 24) || 'Custom Pack',
        levelIds: item.levelIds.filter((id): id is string => typeof id === 'string'),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveCustomGroups(groups: CustomLevelGroup[]): void {
  try {
    window.localStorage.setItem(KEYS.CUSTOM_GROUPS, JSON.stringify(groups));
  } catch {
    // Ignore storage quota errors
  }
}
