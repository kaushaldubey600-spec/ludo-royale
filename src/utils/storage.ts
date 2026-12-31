import { AppSettings, MatchRecord, PlayerProfile } from '../game/types';

const PROFILE_KEY = 'ludo_royale_profile_v1';
const SETTINGS_KEY = 'ludo_royale_settings_v1';
const HISTORY_KEY = 'ludo_royale_history_v1';
const CLIENT_ID_KEY = 'ludo_royale_client_id_v1';

export const DEFAULT_PROFILE: PlayerProfile = {
  username: 'Player 1',
  favoriteColor: 'red',
  avatarId: 'crown',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  soundEnabled: true,
  vibrationEnabled: true,
  notificationsEnabled: true,
  autoMoveSingle: true,
  aiDifficulty: 'smart',
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      username: typeof parsed.username === 'string' && parsed.username.trim()
        ? parsed.username.trim().slice(0, 18)
        : DEFAULT_PROFILE.username,
      favoriteColor: parsed.favoriteColor ?? DEFAULT_PROFILE.favoriteColor,
      avatarId: parsed.avatarId ?? DEFAULT_PROFILE.avatarId,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMatchHistory(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MatchRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveMatchHistory(records: MatchRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function appendMatchRecord(record: MatchRecord): MatchRecord[] {
  const existing = loadMatchHistory().filter((r) => r.id !== record.id);
  const next = [record, ...existing].slice(0, 60);
  saveMatchHistory(next);
  return next;
}

export function clearMatchHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export function getOrCreateClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const created = 'p_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem(CLIENT_ID_KEY, created);
    return created;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export interface ComputedStats {
  totalGames: number;
  wins: number;
  winRate: number;
  totalCaptures: number;
  totalSixes: number;
  bestStreak: number;
  currentStreak: number;
}

export function computePlayerStats(records: MatchRecord[]): ComputedStats {
  const totalGames = records.length;
  const wins = records.filter((r) => r.userWon).length;
  const totalCaptures = records.reduce((sum, r) => sum + r.userCaptures, 0);
  const totalSixes = records.reduce((sum, r) => sum + r.userSixes, 0);

  let bestStreak = 0;
  let running = 0;
  // Chronological order for streaks
  for (let i = records.length - 1; i >= 0; i--) {
    if (records[i].userWon) {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = 0; i < records.length; i++) {
    if (records[i].userWon) currentStreak += 1;
    else break;
  }

  return {
    totalGames,
    wins,
    winRate: totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0,
    totalCaptures,
    totalSixes,
    bestStreak,
    currentStreak,
  };
}
