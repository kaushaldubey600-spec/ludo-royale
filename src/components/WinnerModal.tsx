import confetti from 'canvas-confetti';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import { getPlayerFinishedCount } from '../game/engine';
import { COLOR_META, GameState } from '../game/types';

interface WinnerModalProps {
  game: GameState;
  canRestart: boolean;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

const TROPHY_URL = '/src/assets/images/trophy_winner_cup_1797791950498.jpg';

export function WinnerModal({
  game,
  canRestart,
  onPlayAgain,
  onGoHome,
}: WinnerModalProps) {
  const rankedPlayers = [...game.players].sort(
    (a, b) => (a.finishRank ?? 99) - (b.finishRank ?? 99)
  );
  const winner = rankedPlayers[0];
  const winnerMeta = winner ? COLOR_META[winner.color] : COLOR_META.yellow;

  useEffect(() => {
    const duration = 2600;
    const end = Date.now() + duration;
    const colors = ['#E11D48', '#059669', '#F59E0B', '#2563EB', '#FDE68A'];

    const burst = () => {
      void confetti({
        particleCount: 45,
        spread: 75,
        origin: { x: 0.25 + Math.random() * 0.5, y: 0.55 },
        colors,
        disableForReducedMotion: true,
      });
    };
    burst();
    const interval = setInterval(() => {
      if (Date.now() > end) {
        clearInterval(interval);
        return;
      }
      burst();
    }, 650);

    return () => clearInterval(interval);
  }, []);

  if (!winner) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden screen-enter">
        <div className="relative h-44 w-full bg-slate-950 overflow-hidden">
          <img
            src={TROPHY_URL}
            alt="Championship trophy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-medium text-amber-300">Match finished</p>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {winner.name} wins
              </h2>
            </div>
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg border border-white/25"
              style={{ backgroundColor: winnerMeta.primary }}
            >
              <Trophy className="w-5 h-5 text-white" />
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rankedPlayers.map((p, idx) => {
              const meta = COLOR_META[p.color];
              const homeCount = getPlayerFinishedCount(p);
              return (
                <div key={p.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-nums text-sm font-bold text-slate-500 dark:text-slate-400 w-6">
                      #{idx + 1}
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.primary }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {meta.label} · {p.isBot ? 'AI' : 'Human'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-nums text-xs text-slate-600 dark:text-slate-300 shrink-0">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {homeCount}/4 home
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {p.captures} captures · {p.sixesRolled} sixes
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              disabled={!canRestart}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{canRestart ? 'Play Again' : 'Host restarts'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
