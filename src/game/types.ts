export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export type GameMode = 'computer' | 'local' | 'online' | 'private';

export type AIDifficulty = 'easy' | 'smart' | 'master';

export type TurnPhase = 'roll' | 'move' | 'animating' | 'finished';

export interface TokenState {
  id: number; // 0..3
  color: PlayerColor;
  /**
   * -1 = in base yard
   * 0..50 = outer 52-cell track offset from player's start index
   * 51..55 = player's colored home stretch lane
   * 56 = finished home center triangle
   */
  progress: number;
}

export interface PlayerState {
  id: string;
  name: string;
  color: PlayerColor;
  isBot: boolean;
  difficulty?: AIDifficulty;
  connected: boolean;
  tokens: TokenState[];
  captures: number;
  sixesRolled: number;
  turnsTaken: number;
  finishRank: number | null; // 1, 2, 3, 4
}

export interface LastMoveInfo {
  playerId: string;
  color: PlayerColor;
  tokenId: number;
  fromProgress: number;
  toProgress: number;
  dice: number;
  captured: { color: PlayerColor; tokenId: number }[];
  reachedHome: boolean;
  exitedBase: boolean;
  extraTurn: boolean;
  timestamp: number;
}

export interface GameState {
  id: string;
  mode: GameMode;
  playerCount: number;
  players: PlayerState[];
  currentTurnIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  lastRollId: number;
  consecutiveSixes: number;
  validTokenIds: number[];
  winnerColor: PlayerColor | null;
  finishOrder: PlayerColor[];
  startedAt: number;
  finishedAt: number | null;
  statusMessage: string;
  lastMove: LastMoveInfo | null;
  turnCount: number;
}

export interface RoomSeat {
  seatIndex: number;
  color: PlayerColor;
  clientId: string | null;
  name: string;
  isBot: boolean;
  connected: boolean;
  isHost: boolean;
}

export interface OnlineRoomSnapshot {
  code: string;
  mode: 'online' | 'private';
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
  hostClientId: string;
  seats: RoomSeat[];
  game: GameState | null;
  createdAt: number;
}

export interface MatchRecord {
  id: string;
  mode: GameMode;
  playerCount: number;
  players: {
    name: string;
    color: PlayerColor;
    isBot: boolean;
    finishRank: number;
    finishedTokens: number;
    captures: number;
  }[];
  winnerName: string;
  winnerColor: PlayerColor;
  userWon: boolean;
  userRank: number;
  userCaptures: number;
  userSixes: number;
  durationSec: number;
  playedAt: number;
}

export interface PlayerProfile {
  username: string;
  favoriteColor: PlayerColor;
  avatarId: 'crown' | 'ruby' | 'emerald' | 'amber' | 'sapphire';
}

export interface AppSettings {
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  autoMoveSingle: boolean;
  aiDifficulty: AIDifficulty;
}

export interface PlayerColorMeta {
  id: PlayerColor;
  label: string;
  primary: string;
  primaryDark: string;
  light: string;
  softBg: string;
  ring: string;
  text: string;
  gradientFrom: string;
  gradientTo: string;
  badgeBg: string;
}

export const COLOR_META: Record<PlayerColor, PlayerColorMeta> = {
  red: {
    id: 'red',
    label: 'Crimson',
    primary: '#E11D48',
    primaryDark: '#9F1239',
    light: '#FDA4AF',
    softBg: '#FFF1F2',
    ring: '#FB7185',
    text: 'text-rose-600 dark:text-rose-400',
    gradientFrom: '#F43F5E',
    gradientTo: '#BE123C',
    badgeBg: 'bg-rose-600',
  },
  green: {
    id: 'green',
    label: 'Emerald',
    primary: '#059669',
    primaryDark: '#065F46',
    light: '#6EE7B7',
    softBg: '#ECFDF5',
    ring: '#34D399',
    text: 'text-emerald-600 dark:text-emerald-400',
    gradientFrom: '#10B981',
    gradientTo: '#047857',
    badgeBg: 'bg-emerald-600',
  },
  yellow: {
    id: 'yellow',
    label: 'Amber',
    primary: '#D97706',
    primaryDark: '#92400E',
    light: '#FCD34D',
    softBg: '#FFFBEB',
    ring: '#FBBF24',
    text: 'text-amber-600 dark:text-amber-400',
    gradientFrom: '#F59E0B',
    gradientTo: '#B45309',
    badgeBg: 'bg-amber-500',
  },
  blue: {
    id: 'blue',
    label: 'Royal',
    primary: '#2563EB',
    primaryDark: '#1E40AF',
    light: '#93C5FD',
    softBg: '#EFF6FF',
    ring: '#60A5FA',
    text: 'text-blue-600 dark:text-blue-400',
    gradientFrom: '#3B82F6',
    gradientTo: '#1D4ED8',
    badgeBg: 'bg-blue-600',
  },
};

export const ALL_COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

export const DEFAULT_BOT_NAMES: Record<PlayerColor, string> = {
  red: 'Crimson Bot',
  green: 'Emerald Bot',
  yellow: 'Amber Bot',
  blue: 'Royal Bot',
};
