import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Globe,
  KeyRound,
  Play,
  Plus,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { COLOR_META, OnlineRoomSnapshot } from '../game/types';

interface OpenRoomItem {
  code: string;
  maxPlayers: number;
  players: number;
}

interface OnlineLobbyScreenProps {
  initialTab: 'online' | 'private';
  connected: boolean;
  clientId: string;
  room: OnlineRoomSnapshot | null;
  error: string | null;
  onClearError: () => void;
  onBack: () => void;
  onQuickMatch: (maxPlayers: number) => void;
  onCreatePrivate: (maxPlayers: number) => void;
  onJoinCode: (code: string) => void;
  onAddBot: () => void;
  onRemoveBot: (seatIndex: number) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

export function OnlineLobbyScreen({
  initialTab,
  connected,
  clientId,
  room,
  error,
  onClearError,
  onBack,
  onQuickMatch,
  onCreatePrivate,
  onJoinCode,
  onAddBot,
  onRemoveBot,
  onStartMatch,
  onLeaveRoom,
}: OnlineLobbyScreenProps) {
  const [tab, setTab] = useState<'online' | 'private'>(initialTab);
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(4);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<{
    activeRooms: number;
    onlinePlayers: number;
    openRooms: OpenRoomItem[];
  }>({ activeRooms: 0, onlinePlayers: 0, openRooms: [] });

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/rooms/stats');
        if (!res.ok) return;
        const data = (await res.json()) as {
          activeRooms: number;
          onlinePlayers: number;
          openRooms: OpenRoomItem[];
        };
        if (active) setStats(data);
      } catch {
        // Ignore transient network errors
      }
    };
    void fetchStats();
    const timer = setInterval(() => void fetchStats(), 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  if (room) {
    const isHost = room.hostClientId === clientId;
    const filledCount = room.seats.filter((s) => s.clientId !== null || s.isBot).length;
    const emptySeats = room.seats.filter((s) => s.clientId === null && !s.isBot).length;

    return (
      <div className="max-w-xl mx-auto px-4 pt-4 pb-28 sm:pb-12 screen-enter">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Leave room</span>
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {room.mode === 'online' ? 'Public Match' : 'Private Room'}
          </span>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Room code</p>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-mono-nums text-3xl font-bold tracking-[0.14em] text-slate-900 dark:text-white">
                  {room.code}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode(room.code)}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="text-right font-mono-nums text-xs text-slate-500 dark:text-slate-400">
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {filledCount}/{room.maxPlayers}
              </div>
              <div>players</div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {room.seats.map((seat) => {
              const meta = COLOR_META[seat.color];
              const occupied = seat.clientId !== null || seat.isBot;
              return (
                <div
                  key={seat.seatIndex}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    occupied
                      ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      : 'bg-transparent border-dashed border-slate-300 dark:border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{
                        backgroundColor: occupied ? meta.primary : undefined,
                        opacity: occupied ? 1 : 0.45,
                      }}
                    >
                      {seat.isBot ? (
                        <Bot className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          occupied
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {occupied ? seat.name : 'Waiting for player...'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {meta.label}
                        {seat.isHost ? ' · Host' : ''}
                        {seat.isBot ? ' · AI Bot' : ''}
                        {occupied && !seat.isBot && !seat.connected ? ' · Reconnecting' : ''}
                      </p>
                    </div>
                  </div>
                  {isHost && seat.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(seat.seatIndex)}
                      aria-label={`Remove ${seat.name}`}
                      className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onStartMatch}
                  disabled={filledCount < 2}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Match ({filledCount} ready)</span>
                </button>
                {emptySeats > 0 && (
                  <button
                    type="button"
                    onClick={onAddBot}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add AI Bot to empty seat</span>
                  </button>
                )}
              </>
            ) : (
              <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-2">
                Waiting for host to start the match...
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-28 sm:pb-12 screen-enter">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
          {connected ? `${stats.onlinePlayers} online · ${stats.activeRooms} rooms` : 'Connecting...'}
        </span>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 mb-6">
          <button
            type="button"
            onClick={() => {
              setTab('online');
              onClearError();
            }}
            className={`min-h-[44px] rounded-lg inline-flex items-center justify-center gap-2 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'online'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Play Online</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('private');
              onClearError();
            }}
            className={`min-h-[44px] rounded-lg inline-flex items-center justify-center gap-2 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'private'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Private Room</span>
          </button>
        </div>

        {/* Table size */}
        <div className="mb-6">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Table size
          </label>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            {([2, 3, 4] as const).map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setMaxPlayers(count)}
                className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  maxPlayers === count
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {count} Players
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        {tab === 'online' ? (
          <div className="space-y-5">
            <button
              type="button"
              disabled={!connected}
              onClick={() => onQuickMatch(maxPlayers)}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>Find Online Match ({maxPlayers}P)</span>
            </button>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Open tables
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                  {stats.openRooms.length} waiting
                </span>
              </div>
              {stats.openRooms.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  No open tables right now. Tap Find Online Match to open one, or share a private room code.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.openRooms.map((open) => (
                    <div key={open.code} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <Users className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="font-mono-nums text-sm font-semibold text-slate-900 dark:text-white">
                            {open.code}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                            {open.players}/{open.maxPlayers} players
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinCode(open.code)}
                        className="min-h-[38px] px-4 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <button
              type="button"
              disabled={!connected}
              onClick={() => onCreatePrivate(maxPlayers)}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Private Room ({maxPlayers}P)</span>
            </button>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Join with room code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="EX: AB12CD"
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono-nums text-sm font-semibold tracking-widest text-slate-900 dark:text-white placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  disabled={!connected || joinCode.length < 4}
                  onClick={() => onJoinCode(joinCode)}
                  className="min-h-[48px] px-6 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 disabled:opacity-45 font-semibold text-sm cursor-pointer whitespace-nowrap"
                >
                  Join
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
