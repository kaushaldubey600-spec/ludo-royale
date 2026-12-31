import React, { useMemo } from 'react';
import {
  BASE_TOKEN_POSITIONS,
  HOME_LANE_COORDS,
  STAR_TRACK_INDICES,
  START_INDEX,
  TRACK_COORDS,
  getTokenBoardPosition,
  getTokenCellKey,
} from '../game/boardGeometry';
import { ALL_COLORS, COLOR_META, GameState, PlayerColor } from '../game/types';

interface LudoBoardProps {
  game: GameState;
  canInteract: boolean;
  onTokenClick: (tokenId: number) => void;
  highlightedColor?: PlayerColor | null;
  hoppingTokenKey?: string | null;
}

const STAR_PATH =
  'M 0 -0.27 L 0.075 -0.09 L 0.27 -0.09 L 0.11 0.03 L 0.17 0.23 L 0 0.11 L -0.17 0.23 L -0.11 0.03 L -0.27 -0.09 L -0.075 -0.09 Z';

const BASE_QUARTERS: Record<PlayerColor, { x: number; y: number }> = {
  red: { x: 0, y: 0 },
  green: { x: 9, y: 0 },
  yellow: { x: 9, y: 9 },
  blue: { x: 0, y: 9 },
};

const START_ARROW_ROTATION: Record<PlayerColor, number> = {
  red: 0,
  green: 90,
  yellow: 180,
  blue: -90,
};

interface RenderTokenItem {
  key: string;
  color: PlayerColor;
  tokenId: number;
  progress: number;
  x: number;
  y: number;
  scale: number;
  isValid: boolean;
  isCurrentPlayer: boolean;
  isHopping: boolean;
  stackCount: number;
}

export function LudoBoard({
  game,
  canInteract,
  onTokenClick,
  hoppingTokenKey,
}: LudoBoardProps) {
  const activePlayer = game.players[game.currentTurnIndex];
  const activeColors = useMemo(
    () => new Set(game.players.map((p) => p.color)),
    [game.players]
  );

  // Compute positioned tokens with smart fan-out when multiple tokens occupy the same square
  const renderedTokens = useMemo<RenderTokenItem[]>(() => {
    const groups = new Map<
      string,
      { color: PlayerColor; tokenId: number; progress: number; x: number; y: number }[]
    >();

    for (const player of game.players) {
      for (const token of player.tokens) {
        const pos = getTokenBoardPosition(player.color, token.id, token.progress);
        const cellKey = getTokenCellKey(player.color, token.progress);
        const entry = {
          color: player.color,
          tokenId: token.id,
          progress: token.progress,
          x: pos.x,
          y: pos.y,
        };
        if (cellKey.startsWith('base-') || cellKey.startsWith('home-')) {
          groups.set(`${cellKey}-${token.id}`, [entry]);
        } else {
          if (!groups.has(cellKey)) groups.set(cellKey, []);
          groups.get(cellKey)!.push(entry);
        }
      }
    }

    const out: RenderTokenItem[] = [];
    for (const items of groups.values()) {
      const count = items.length;
      items.forEach((item, idx) => {
        let offsetX = 0;
        let offsetY = 0;
        let scale = 1;

        if (count === 2) {
          offsetX = idx === 0 ? -0.17 : 0.17;
          offsetY = idx === 0 ? -0.08 : 0.08;
          scale = 0.78;
        } else if (count === 3) {
          const angles = [-90, 30, 150];
          const rad = (angles[idx] * Math.PI) / 180;
          offsetX = Math.cos(rad) * 0.2;
          offsetY = Math.sin(rad) * 0.2;
          scale = 0.68;
        } else if (count >= 4) {
          const grid = [
            [-0.18, -0.18],
            [0.18, -0.18],
            [-0.18, 0.18],
            [0.18, 0.18],
          ];
          const g = grid[idx % 4];
          offsetX = g[0];
          offsetY = g[1];
          scale = 0.62;
        }

        const isCurrentPlayer = activePlayer?.color === item.color;
        const isValid =
          canInteract &&
          isCurrentPlayer &&
          game.phase === 'move' &&
          game.validTokenIds.includes(item.tokenId);
        const tokenKey = `${item.color}-${item.tokenId}`;

        out.push({
          key: tokenKey,
          color: item.color,
          tokenId: item.tokenId,
          progress: item.progress,
          x: item.x + offsetX,
          y: item.y + offsetY,
          scale: isValid ? Math.max(scale, 0.9) : scale,
          isValid,
          isCurrentPlayer,
          isHopping: hoppingTokenKey === tokenKey,
          stackCount: count,
        });
      });
    }

    // Draw valid interactive tokens last so they sit on top and receive clicks reliably
    return out.sort((a, b) => Number(a.isValid) - Number(b.isValid));
  }, [game, activePlayer, canInteract, hoppingTokenKey]);

  const startTrackColor = useMemo(() => {
    const map = new Map<number, PlayerColor>();
    for (const c of ALL_COLORS) {
      map.set(START_INDEX[c], c);
    }
    return map;
  }, []);

  return (
    <div className="relative w-full aspect-square rounded-2xl sm:rounded-3xl p-1.5 sm:p-2.5 bg-gradient-to-br from-slate-200 via-stone-100 to-slate-300 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 shadow-2xl shadow-slate-900/20 dark:shadow-black/60 border border-slate-300/80 dark:border-slate-700/70 select-none">
      <svg
        viewBox="0 0 15 15"
        className="w-full h-full rounded-xl sm:rounded-2xl overflow-hidden bg-[#FAF8F3] dark:bg-[#161F31]"
        role="img"
        aria-label="Ludo game board"
      >
        <defs>
          {ALL_COLORS.map((color) => {
            const m = COLOR_META[color];
            return (
              <React.Fragment key={color}>
                <linearGradient id={`grad-yard-${color}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={m.gradientFrom} />
                  <stop offset="100%" stopColor={m.gradientTo} />
                </linearGradient>
                <radialGradient id={`grad-pawn-${color}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                  <stop offset="28%" stopColor={m.gradientFrom} />
                  <stop offset="100%" stopColor={m.primaryDark} />
                </radialGradient>
              </React.Fragment>
            );
          })}
          <filter id="pawn-shadow" x="-30%" y="-30%" width="160%" height="180%">
            <feDropShadow dx="0" dy="0.06" stdDeviation="0.06" floodColor="#000000" floodOpacity="0.38" />
          </filter>
        </defs>

        {/* Outer board cells background grid */}
        {TRACK_COORDS.map((cell, idx) => {
          const startColor = startTrackColor.get(idx);
          const isStar = STAR_TRACK_INDICES.has(idx);
          const fillColor = startColor ? COLOR_META[startColor].primary : undefined;

          return (
            <g key={`track-${idx}`}>
              <rect
                x={cell.col}
                y={cell.row}
                width={1}
                height={1}
                fill={fillColor ?? 'transparent'}
                className={
                  fillColor
                    ? 'stroke-white/40 dark:stroke-slate-900/40'
                    : 'fill-[#FAF8F3] dark:fill-[#1A2438] stroke-stone-300 dark:stroke-slate-700/80'
                }
                strokeWidth={0.04}
              />
              {startColor && (
                <g
                  transform={`translate(${cell.col + 0.5}, ${cell.row + 0.5}) rotate(${START_ARROW_ROTATION[startColor]})`}
                >
                  <path
                    d="M -0.18 -0.16 L 0.2 0 L -0.18 0.16 L -0.09 0 Z"
                    fill="#FFFFFF"
                    opacity={0.92}
                  />
                </g>
              )}
              {isStar && !startColor && (
                <path
                  d={STAR_PATH}
                  transform={`translate(${cell.col + 0.5}, ${cell.row + 0.5})`}
                  fill="none"
                  className="stroke-stone-400 dark:stroke-slate-400 fill-amber-400/25 dark:fill-amber-400/20"
                  strokeWidth={0.045}
                />
              )}
            </g>
          );
        })}

        {/* Home stretch lanes */}
        {ALL_COLORS.map((color) =>
          HOME_LANE_COORDS[color].map((cell, stepIdx) => (
            <rect
              key={`lane-${color}-${stepIdx}`}
              x={cell.col}
              y={cell.row}
              width={1}
              height={1}
              fill={COLOR_META[color].primary}
              opacity={0.86 + stepIdx * 0.03}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth={0.04}
            />
          ))
        )}

        {/* Entry lane indicator chevrons on outer track turn cells */}
        <g opacity={0.8}>
          <path d="M 0.35 7.3 L 0.68 7.5 L 0.35 7.7 Z" fill={COLOR_META.red.primary} />
          <path d="M 7.3 0.35 L 7.5 0.68 L 7.7 0.35 Z" fill={COLOR_META.green.primary} />
          <path d="M 14.65 7.3 L 14.32 7.5 L 14.65 7.7 Z" fill={COLOR_META.yellow.primary} />
          <path d="M 7.3 14.65 L 7.5 14.32 L 7.7 14.65 Z" fill={COLOR_META.blue.primary} />
        </g>

        {/* Center 3x3 Home triangles */}
        <g>
          <polygon points="6,6 7.5,7.5 6,9" fill={COLOR_META.red.primary} stroke="#FFFFFF" strokeWidth={0.04} strokeOpacity={0.6} />
          <polygon points="6,6 9,6 7.5,7.5" fill={COLOR_META.green.primary} stroke="#FFFFFF" strokeWidth={0.04} strokeOpacity={0.6} />
          <polygon points="9,6 9,9 7.5,7.5" fill={COLOR_META.yellow.primary} stroke="#FFFFFF" strokeWidth={0.04} strokeOpacity={0.6} />
          <polygon points="6,9 9,9 7.5,7.5" fill={COLOR_META.blue.primary} stroke="#FFFFFF" strokeWidth={0.04} strokeOpacity={0.6} />
          <circle cx={7.5} cy={7.5} r={0.34} fill="#0F172A" opacity={0.32} />
          <path
            d={STAR_PATH}
            transform="translate(7.5, 7.5) scale(0.95)"
            fill="#FCD34D"
            opacity={0.95}
          />
        </g>

        {/* 4 Corner Home Base Yards */}
        {ALL_COLORS.map((color) => {
          const q = BASE_QUARTERS[color];
          const isPresent = activeColors.has(color);
          const isTurn = activePlayer?.color === color && game.phase !== 'finished';
          const positions = BASE_TOKEN_POSITIONS[color];

          return (
            <g key={`yard-${color}`} opacity={isPresent ? 1 : 0.42}>
              <rect
                x={q.x}
                y={q.y}
                width={6}
                height={6}
                fill={`url(#grad-yard-${color})`}
                stroke={isTurn ? '#FFFFFF' : 'rgba(255,255,255,0.28)'}
                strokeWidth={isTurn ? 0.14 : 0.04}
              />
              {/* Soft inner highlight frame for active player's turn */}
              {isTurn && (
                <rect
                  x={q.x + 0.16}
                  y={q.y + 0.16}
                  width={5.68}
                  height={5.68}
                  rx={0.78}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth={0.08}
                  opacity={0.85}
                />
              )}
              <rect
                x={q.x + 0.9}
                y={q.y + 0.9}
                width={4.2}
                height={4.2}
                rx={0.6}
                className="fill-[#FAF8F3] dark:fill-[#11192A]"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth={0.06}
              />
              {positions.map((pos, idx) => (
                <g key={`base-slot-${color}-${idx}`}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={0.56}
                    fill={COLOR_META[color].primary}
                    opacity={0.18}
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={0.44}
                    fill="none"
                    stroke={COLOR_META[color].primary}
                    strokeWidth={0.07}
                    opacity={0.65}
                  />
                </g>
              ))}
            </g>
          );
        })}

        {/* Subtle divider border around board */}
        <rect
          x={0.02}
          y={0.02}
          width={14.96}
          height={14.96}
          fill="none"
          className="stroke-stone-400/50 dark:stroke-slate-700/80"
          strokeWidth={0.06}
        />

        {/* Animated Tokens */}
        {renderedTokens.map((tok) => {
          const meta = COLOR_META[tok.color];
          return (
            <g
              key={tok.key}
              transform={`translate(${tok.x}, ${tok.y})`}
              style={{
                transition: 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)',
                cursor: tok.isValid ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (tok.isValid) onTokenClick(tok.tokenId);
              }}
              role={tok.isValid ? 'button' : undefined}
              tabIndex={tok.isValid ? 0 : undefined}
              aria-label={
                tok.isValid
                  ? `Move ${meta.label} token ${tok.tokenId + 1}`
                  : `${meta.label} token ${tok.tokenId + 1}`
              }
              onKeyDown={(e) => {
                if (tok.isValid && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onTokenClick(tok.tokenId);
                }
              }}
            >
              {/* Generous invisible tap target for mobile touch accuracy */}
              {tok.isValid && <circle r={0.62} fill="transparent" />}

              {/* Pulsing selection halo for valid tokens */}
              {tok.isValid && (
                <g className="pawn-movable-ring">
                  <circle
                    r={0.48}
                    fill={meta.light}
                    opacity={0.35}
                  />
                  <circle
                    r={0.46}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={0.075}
                  />
                </g>
              )}

              <g
                className={tok.isHopping ? 'token-hopping' : undefined}
                style={{
                  transform: `scale(${tok.scale})`,
                  transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                filter="url(#pawn-shadow)"
              >
                {/* Pawn base collar */}
                <circle
                  cx={0}
                  cy={0.03}
                  r={0.34}
                  fill="#FFFFFF"
                  stroke={meta.primaryDark}
                  strokeWidth={0.055}
                />
                {/* Glossy jewel inner body */}
                <circle
                  cx={0}
                  cy={0.01}
                  r={0.27}
                  fill={`url(#grad-pawn-${tok.color})`}
                />
                {/* Center brass/white cap dot */}
                <circle
                  cx={-0.08}
                  cy={-0.09}
                  r={0.075}
                  fill="#FFFFFF"
                  opacity={0.78}
                />
                {/* Small white inner ring for crisp visibility */}
                <circle
                  cx={0}
                  cy={0.01}
                  r={0.13}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={0.03}
                  opacity={0.55}
                />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
