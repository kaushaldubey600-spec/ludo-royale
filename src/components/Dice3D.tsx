import React from 'react';
import { COLOR_META, PlayerColor } from '../game/types';

interface Dice3DProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const FACE_ROTATIONS: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: 0, ry: -180 },
  4: { rx: 0, ry: 90 },
  5: { rx: -90, ry: 0 },
  6: { rx: 90, ry: 0 },
};

const PIP_LAYOUTS: Record<number, number[][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function DiceFace({ num, halfSize, accentColor }: { num: number; halfSize: number; accentColor: string }) {
  const transforms: Record<number, string> = {
    1: `translateZ(${halfSize}px)`,
    2: `rotateY(90deg) translateZ(${halfSize}px)`,
    3: `rotateY(180deg) translateZ(${halfSize}px)`,
    4: `rotateY(-90deg) translateZ(${halfSize}px)`,
    5: `rotateX(90deg) translateZ(${halfSize}px)`,
    6: `rotateX(-90deg) translateZ(${halfSize}px)`,
  };

  const pips = PIP_LAYOUTS[num];
  return (
    <div
      className="dice-face border border-stone-300/90 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),inset_0_-3px_6px_rgba(120,113,108,0.22)]"
      style={{
        transform: transforms[num],
        background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F1E8 68%, #E7E0D2 100%)',
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={num === 1 ? 11.5 : 9}
            fill={num === 1 || num === 6 ? accentColor : '#1E293B'}
          />
        ))}
      </svg>
    </div>
  );
}

export function Dice3D({
  value,
  rolling,
  canRoll,
  activeColor,
  onRoll,
  size = 'md',
  label,
}: Dice3DProps) {
  const shown = value ?? 1;
  const rot = FACE_ROTATIONS[shown] ?? FACE_ROTATIONS[1];
  const colorMeta = COLOR_META[activeColor];

  const pxSize = size === 'lg' ? 68 : size === 'sm' ? 48 : 58;
  const half = pxSize / 2;

  const cubeStyle = {
    width: `${pxSize}px`,
    height: `${pxSize}px`,
    transform: `rotateX(${rot.rx}deg) rotateY(${rot.ry}deg)`,
    '--target-rx': `${rot.rx}deg`,
    '--target-ry': `${rot.ry}deg`,
  } as React.CSSProperties;

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll || rolling}
      aria-label={label ?? (canRoll ? 'Roll dice' : `Dice shows ${shown}`)}
      className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-400 dark:focus-visible:ring-offset-slate-950 ${
        canRoll && !rolling
          ? 'cursor-pointer active:scale-95 hover:scale-[1.04]'
          : 'cursor-default opacity-85'
      }`}
      style={{
        minWidth: `${pxSize + 24}px`,
        minHeight: `${pxSize + 24}px`,
        background: canRoll
          ? `radial-gradient(circle at center, ${colorMeta.primary}2E 0%, transparent 72%)`
          : undefined,
      }}
    >
      {canRoll && !rolling && (
        <span
          className="pointer-events-none absolute inset-1 rounded-2xl border-2 pawn-movable-ring"
          style={{ borderColor: colorMeta.ring }}
        />
      )}
      <div
        className="dice-scene flex items-center justify-center"
        style={{ width: `${pxSize}px`, height: `${pxSize}px` }}
      >
        <div
          className={`dice-cube relative ${rolling ? 'rolling' : ''}`}
          style={cubeStyle}
        >
          {[1, 2, 3, 4, 5, 6].map((num) => (
            <DiceFace
              key={num}
              num={num}
              halfSize={half}
              accentColor={num === 1 ? '#E11D48' : colorMeta.primary}
            />
          ))}
        </div>
      </div>
      <div
        className="mt-2.5 h-1.5 w-10 rounded-full blur-[2px] opacity-35"
        style={{ backgroundColor: canRoll ? colorMeta.primary : '#000000' }}
      />
    </button>
  );
}
