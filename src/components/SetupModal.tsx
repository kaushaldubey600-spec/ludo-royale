import { Bot, Play, User, X } from 'lucide-react';
import { useState } from 'react';
import { getColorsForPlayerCount, PlayerSetupConfig } from '../game/engine';
import { AIDifficulty, COLOR_META, DEFAULT_BOT_NAMES } from '../game/types';

interface SetupModalProps {
  mode: 'computer' | 'local';
  userName: string;
  defaultDifficulty: AIDifficulty;
  onStart: (configs: PlayerSetupConfig[]) => void;
  onClose: () => void;
}

export function SetupModal({
  mode,
  userName,
  defaultDifficulty,
  onStart,
  onClose,
}: SetupModalProps) {
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(mode === 'computer' ? 4 : 2);
  const [difficulty, setDifficulty] = useState<AIDifficulty>(defaultDifficulty);
  const [customNames, setCustomNames] = useState<Record<number, string>>({
    0: userName || 'Player 1',
    1: mode === 'computer' ? '' : 'Player 2',
    2: mode === 'computer' ? '' : 'Player 3',
    3: mode === 'computer' ? '' : 'Player 4',
  });
  const [botFlags, setBotFlags] = useState<Record<number, boolean>>({
    0: false,
    1: mode === 'computer',
    2: mode === 'computer',
    3: mode === 'computer',
  });

  const colors = getColorsForPlayerCount(playerCount);

  const handleCountChange = (count: 2 | 3 | 4) => {
    setPlayerCount(count);
  };

  const handleStart = () => {
    const configs: PlayerSetupConfig[] = colors.map((color, idx) => {
      const isBot = mode === 'computer' ? idx > 0 : Boolean(botFlags[idx]);
      const rawName = customNames[idx]?.trim();
      const name = rawName
        ? rawName
        : isBot
        ? DEFAULT_BOT_NAMES[color]
        : `Player ${idx + 1}`;
      return {
        id: isBot ? `bot-${color}-${idx}` : `human-${color}-${idx}`,
        name: name.slice(0, 18),
        color,
        isBot,
        difficulty: isBot ? difficulty : undefined,
        connected: true,
      };
    });
    onStart(configs);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden screen-enter">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {mode === 'computer' ? 'Play vs Computer' : 'Local Multiplayer'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'computer'
                ? 'Choose table size and AI difficulty'
                : 'Pass and play on this device'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Player count */}
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Players
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleCountChange(count)}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    playerCount === count
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {count} Players
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty (when any AI plays) */}
          {(mode === 'computer' || Object.values(botFlags).some(Boolean)) && (
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                {(['easy', 'smart', 'master'] as AIDifficulty[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                      difficulty === level
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Player roster */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Lineup
            </label>
            {colors.map((color, idx) => {
              const meta = COLOR_META[color];
              const isBot = mode === 'computer' ? idx > 0 : Boolean(botFlags[idx]);
              return (
                <div
                  key={color}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70"
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: meta.primary }}
                  >
                    {isBot ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </span>
                  <input
                    type="text"
                    maxLength={18}
                    value={customNames[idx] ?? ''}
                    onChange={(e) =>
                      setCustomNames((prev) => ({ ...prev, [idx]: e.target.value }))
                    }
                    placeholder={isBot ? DEFAULT_BOT_NAMES[color] : `Player ${idx + 1}`}
                    aria-label={`${meta.label} player name`}
                    className="flex-1 min-w-0 bg-transparent text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  {mode === 'local' && idx > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setBotFlags((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isBot
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isBot ? 'AI' : 'Human'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400 pr-1 whitespace-nowrap">
                      {isBot ? 'AI' : meta.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleStart}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Match</span>
          </button>
        </div>
      </div>
    </div>
  );
}
