import type { PlayerColor } from './types.ts';

export interface GridCoord {
  row: number;
  col: number;
}

/**
 * Standard 15x15 Ludo board outer loop (52 cells, clockwise).
 * Red enters at 0, Green at 13, Yellow at 26, Blue at 39.
 */
export const TRACK_COORDS: GridCoord[] = [
  // 0..4: Red start arm going right
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  // 5..10: Green left side going up
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  { row: 2, col: 6 }, // Safe star (8)
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  // 11: Top center (Green home lane entry)
  { row: 0, col: 7 },
  // 12..17: Green right side going down
  { row: 0, col: 8 },
  { row: 1, col: 8 }, // Green start (13)
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  // 18..23: Yellow top side going right
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  { row: 6, col: 12 }, // Safe star (21)
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  // 24: Right center (Yellow home lane entry)
  { row: 7, col: 14 },
  // 25..30: Yellow bottom side going left
  { row: 8, col: 14 },
  { row: 8, col: 13 }, // Yellow start (26)
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  // 31..36: Blue right side going down
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  { row: 12, col: 8 }, // Safe star (34)
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  // 37: Bottom center (Blue home lane entry)
  { row: 14, col: 7 },
  // 38..43: Blue left side going up
  { row: 14, col: 6 },
  { row: 13, col: 6 }, // Blue start (39)
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  // 44..49: Red bottom side going left
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  { row: 8, col: 2 }, // Safe star (47)
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  // 50: Left center (Red home lane entry)
  { row: 7, col: 0 },
  // 51: Top-left outer wrap cell
  { row: 6, col: 0 },
];

export const START_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/** 8 safe zones: 4 player start squares + 4 star squares */
export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_TRACK_INDICES = new Set<number>([8, 21, 34, 47]);

/** Colored 5-cell home stretches (progress 51..55) */
export const HOME_LANE_COORDS: Record<PlayerColor, GridCoord[]> = {
  red: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  blue: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

/** Final center home triangle target coordinates (progress === 56) in 0..15 SVG units */
export const FINISHED_TOKEN_OFFSETS: Record<PlayerColor, { x: number; y: number }[]> = {
  red: [
    { x: 6.42, y: 7.12 },
    { x: 6.42, y: 7.88 },
    { x: 6.82, y: 7.34 },
    { x: 6.82, y: 7.66 },
  ],
  green: [
    { x: 7.12, y: 6.42 },
    { x: 7.88, y: 6.42 },
    { x: 7.34, y: 6.82 },
    { x: 7.66, y: 6.82 },
  ],
  yellow: [
    { x: 8.58, y: 7.12 },
    { x: 8.58, y: 7.88 },
    { x: 8.18, y: 7.34 },
    { x: 8.18, y: 7.66 },
  ],
  blue: [
    { x: 7.12, y: 8.58 },
    { x: 7.88, y: 8.58 },
    { x: 7.34, y: 8.18 },
    { x: 7.66, y: 8.18 },
  ],
};

/** Home base yard token circle centers in 0..15 SVG units */
export const BASE_TOKEN_POSITIONS: Record<PlayerColor, { x: number; y: number }[]> = {
  red: [
    { x: 2.05, y: 2.05 },
    { x: 3.95, y: 2.05 },
    { x: 2.05, y: 3.95 },
    { x: 3.95, y: 3.95 },
  ],
  green: [
    { x: 11.05, y: 2.05 },
    { x: 12.95, y: 2.05 },
    { x: 11.05, y: 3.95 },
    { x: 12.95, y: 3.95 },
  ],
  yellow: [
    { x: 11.05, y: 11.05 },
    { x: 12.95, y: 11.05 },
    { x: 11.05, y: 12.95 },
    { x: 12.95, y: 12.95 },
  ],
  blue: [
    { x: 2.05, y: 11.05 },
    { x: 3.95, y: 11.05 },
    { x: 2.05, y: 12.95 },
    { x: 3.95, y: 12.95 },
  ],
};

/** Converts player progress (0..50) to global outer track index (0..51) */
export function progressToTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_INDEX[color] + progress) % 52;
}

/** Converts a token's state into center coordinates inside the 15x15 SVG viewBox */
export function getTokenBoardPosition(
  color: PlayerColor,
  tokenId: number,
  progress: number
): { x: number; y: number } {
  if (progress === -1) {
    return BASE_TOKEN_POSITIONS[color][tokenId];
  }
  if (progress >= 56) {
    return FINISHED_TOKEN_OFFSETS[color][tokenId];
  }
  if (progress >= 51) {
    const laneIdx = progress - 51;
    const cell = HOME_LANE_COORDS[color][laneIdx];
    return { x: cell.col + 0.5, y: cell.row + 0.5 };
  }
  const trackIdx = (START_INDEX[color] + progress) % 52;
  const cell = TRACK_COORDS[trackIdx];
  return { x: cell.col + 0.5, y: cell.row + 0.5 };
}

/** Cell key used to group tokens stacked on the same board square */
export function getTokenCellKey(color: PlayerColor, progress: number): string {
  if (progress === -1) return `base-${color}`;
  if (progress >= 56) return `home-${color}`;
  if (progress >= 51) return `lane-${color}-${progress}`;
  return `track-${(START_INDEX[color] + progress) % 52}`;
}

export function isTrackIndexSafe(trackIndex: number): boolean {
  return SAFE_TRACK_INDICES.has(trackIndex);
}
