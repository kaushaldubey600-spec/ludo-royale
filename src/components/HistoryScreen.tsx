import { Check, Pencil, Trash2, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_COLORS, COLOR_META, GameMode, MatchRecord, PlayerProfile } from '../game/types';
import { computePlayerStats } from '../utils/storage';

interface HistoryScreenProps {
  profile: PlayerProfile;
  history: MatchRecord[];
  onUpdateProfile: (profile: PlayerProfile) => void;
  onClearHistory: () => void;
}

const AVATAR_URL = '/src/assets/images/avatar_player_crown_1797791950907.jpg';

const MODE_LABELS: Record<GameMode, string> = {
  computer: 'Computer',
  local: 'Local',
  online: 'Online',
  private: 'Private Room',
};

export function HistoryScreen({
  profile,
  history,
  onUpdateProfile,
  onClearHistory,
}: HistoryScreenProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.username);
  const [filter, setFilter] = useState<'all' | GameMode>('all');

  const stats = useMemo(() => computePlayerStats(history), [history]);
  const filtered = useMemo(
    () => (filter === 'all' ? history : history.filter((m) => m.mode === filter)),
    [history, filter]
  );

  const handleSaveName = () => {
    const cleaned = draftName.trim().slice(0, 18) || 'Player 1';
    onUpdateProfile({ ...profile, username: cleaned });
    setDraftName(cleaned);
    setEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-5 pb-28 sm:pb-12 space-y-6 screen-enter">
      {/* Player profile header */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-amber-400/40 shrink-0 bg-slate-900">
              <img
                src={AVATAR_URL}
                alt="Player avatar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 w-44"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    aria-label="Save username"
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                    {profile.username}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.username);
                      setEditing(true);
                    }}
                    aria-label="Edit username"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Preferred color: {COLOR_META[profile.favoriteColor].label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {ALL_COLORS.map((color) => {
              const selected = profile.favoriteColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, favoriteColor: color })}
                  aria-label={`Choose ${COLOR_META[color].label} color`}
                  className={`w-9 h-9 rounded-full transition-transform cursor-pointer ${
                    selected
                      ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: COLOR_META[color].primary }}
                />
              );
            })}
          </div>
        </div>

        {/* Lifetime stats */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Matches</p>
            <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
              {stats.totalGames}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Wins · Rate</p>
            <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
              {stats.wins} <span className="text-sm font-medium text-slate-500 dark:text-slate-400">({stats.winRate}%)</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Captures</p>
            <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
              {stats.totalCaptures}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Best Streak</p>
            <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
              {stats.bestStreak}
            </p>
          </div>
        </div>
      </div>

      {/* Match History */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Match History</h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-500 cursor-pointer px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto mb-5">
          {(['all', 'computer', 'local', 'online', 'private'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                filter === item
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item === 'all' ? 'All' : MODE_LABELS[item]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Trophy className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No matches recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete a game to track your wins, streaks, and captures here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((match) => {
              const winMeta = COLOR_META[match.winnerColor];
              const dateStr = new Date(match.playedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });
              const mins = Math.max(1, Math.round(match.durationSec / 60));
              return (
                <div key={match.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 font-mono-nums text-xs font-bold"
                      style={{ backgroundColor: winMeta.primary }}
                    >
                      #{match.userRank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {match.userWon ? 'Victory' : `${match.winnerName} won`}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {MODE_LABELS[match.mode]} · {match.playerCount} players · {dateStr} · {mins}m
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-nums text-xs text-slate-600 dark:text-slate-300 shrink-0">
                    <div>{match.userCaptures} captures</div>
                    <div className="text-slate-400">{match.userSixes} sixes</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
