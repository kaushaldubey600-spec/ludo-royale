import {
  BookOpen,
  Bot,
  ChevronRight,
  Globe,
  KeyRound,
  Settings,
  Smartphone,
  Users,
} from 'lucide-react';
import { MatchRecord, PlayerProfile } from '../game/types';
import { computePlayerStats } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  profile: PlayerProfile;
  history: MatchRecord[];
  onPlayOnline: () => void;
  onPlayFriends: () => void;
  onPlayComputer: () => void;
  onPlayLocal: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onOpenExpoGuide: () => void;
}

const HERO_IMG = '/src/assets/images/ludo_hero_board_1797791949617.jpg';
const LOGO_IMG = '/src/assets/images/ludo_app_logo_1797791949759.jpg';

export function HomeScreen({
  profile,
  history,
  onPlayOnline,
  onPlayFriends,
  onPlayComputer,
  onPlayLocal,
  onOpenRules,
  onOpenSettings,
  onOpenExpoGuide,
}: HomeScreenProps) {
  const stats = computePlayerStats(history);

  const modes = [
    {
      id: 'online',
      title: 'Play Online',
      subtitle: 'Quick match with players worldwide',
      icon: Globe,
      color: 'bg-blue-600 text-white',
      onClick: onPlayOnline,
    },
    {
      id: 'friends',
      title: 'Play with Friends',
      subtitle: 'Create or join a private room code',
      icon: KeyRound,
      color: 'bg-emerald-600 text-white',
      onClick: onPlayFriends,
    },
    {
      id: 'computer',
      title: 'Play with Computer',
      subtitle: '2, 3, or 4 player smart AI bots',
      icon: Bot,
      color: 'bg-amber-500 text-slate-950',
      onClick: onPlayComputer,
    },
    {
      id: 'local',
      title: 'Local Multiplayer',
      subtitle: 'Pass and play offline on one device',
      icon: Users,
      color: 'bg-rose-600 text-white',
      onClick: onPlayLocal,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8 pb-28 sm:pb-12 space-y-6 sm:space-y-8 screen-enter">
      {/* 2-Column Balanced Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* Visual Hero Card */}
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/40 min-h-[260px] sm:min-h-[340px] flex flex-col justify-end">
          <img
            src={HERO_IMG}
            alt="Luxury Ludo board with wooden pawns and ivory dice"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/52 to-slate-950/20" />
          <div className="relative p-6 sm:p-8 flex flex-col items-start">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border border-amber-400/40 shadow-lg shrink-0 bg-slate-900">
                <img
                  src={LOGO_IMG}
                  alt="Ludo Royale logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-amber-300">Welcome back</p>
                <p className="text-sm font-semibold text-white">{profile.username}</p>
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] max-w-md [text-wrap:balance]">
              Classic Ludo, built for every match
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-300 max-w-md leading-relaxed">
              Roll the 3D die, protect your pawns on safe stars, and race all four tokens home offline or in real-time rooms.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPlayComputer}
                className="min-h-[48px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-amber-500/20"
              >
                Quick Play vs AI
              </button>
              <PWAInstallButton compact />
            </div>
          </div>
        </div>

        {/* Mode Selection Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          {modes.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={m.onClick}
                className="group w-full flex-1 min-h-[76px] px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 dark:hover:border-amber-500/50 hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/30 transition-all duration-150 flex items-center justify-between gap-4 text-left cursor-pointer active:scale-[0.99]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${m.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                      {m.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {m.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Full-width compact stats strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 px-5 sm:px-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Matches played</p>
          <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalGames}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Victories</p>
          <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
            {stats.wins}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Captures</p>
          <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalCaptures}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Win rate</p>
          <p className="mt-1 font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
            {stats.winRate}%
          </p>
        </div>
      </section>

      {/* Secondary Utility Actions */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onOpenRules}
          className="min-h-[56px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center gap-3 text-left transition-colors cursor-pointer"
        >
          <BookOpen className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">How to Play</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Classic rules &amp; safe zones</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[56px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center gap-3 text-left transition-colors cursor-pointer"
        >
          <Settings className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Settings</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Theme, sound &amp; vibration</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenExpoGuide}
          className="min-h-[56px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center gap-3 text-left transition-colors cursor-pointer"
        >
          <Smartphone className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Android APK Guide</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Expo &amp; EAS build steps</p>
          </div>
        </button>
      </section>
    </div>
  );
}
