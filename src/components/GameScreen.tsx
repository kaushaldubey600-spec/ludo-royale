import {
  ArrowLeft,
  BookOpen,
  Bot,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getPlayerFinishedCount } from '../game/engine';
import { AppSettings, COLOR_META, GameState, PlayerState } from '../game/types';
import { IncomingEmote } from '../hooks/useMultiplayer';
import { sound } from '../utils/sound';
import { Dice3D } from './Dice3D';
import { LudoBoard } from './LudoBoard';
import { WinnerModal } from './WinnerModal';

interface GameScreenProps {
  game: GameState;
  settings: AppSettings;
  isOnline: boolean;
  roomCode?: string;
  myClientId?: string;
  isHost?: boolean;
  lastEmote?: IncomingEmote | null;
  onRollDice: () => void;
  onMoveToken: (tokenId: number) => void;
  onRestart: () => void;
  onQuit: () => void;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onSendEmote?: (emote: string) => void;
}

const EMOTES: { id: string; label: string }[] = [
  { id: 'nice', label: 'Nice!' },
  { id: 'six', label: 'Need a 6' },
  { id: 'wow', label: 'Whoa!' },
  { id: 'gg', label: 'GG' },
];

export function GameScreen({
  game,
  settings,
  isOnline,
  roomCode,
  myClientId,
  isHost = true,
  lastEmote,
  onRollDice,
  onMoveToken,
  onRestart,
  onQuit,
  onToggleSound,
  onOpenRules,
  onSendEmote,
}: GameScreenProps) {
  const [rolling, setRolling] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hoppingKey, setHoppingKey] = useState<string | null>(null);

  const prevRollIdRef = useRef(game.lastRollId);
  const prevMoveTsRef = useRef<number | null>(game.lastMove?.timestamp ?? null);
  const prevFinishedRef = useRef(Boolean(game.finishedAt));

  const activePlayer = game.players[game.currentTurnIndex];
  const isMyTurn = isOnline
    ? !activePlayer.isBot && activePlayer.id === myClientId
    : !activePlayer.isBot;

  const canRoll = isMyTurn && game.phase === 'roll' && !rolling && !game.finishedAt;
  const canInteractTokens = isMyTurn && game.phase === 'move' && !rolling && !game.finishedAt;

  // Trigger dice animation and SFX when a new roll happens
  useEffect(() => {
    if (game.lastRollId > prevRollIdRef.current) {
      prevRollIdRef.current = game.lastRollId;
      setRolling(true);
      sound.playDiceRoll();
      const t = setTimeout(() => {
        setRolling(false);
        if (game.diceValue === 6) {
          sound.playSixRolled();
        }
      }, 540);
      return () => clearTimeout(t);
    }
  }, [game.lastRollId, game.diceValue]);

  // Trigger token hop SFX, capture toast, and victory fanfare on moves
  useEffect(() => {
    const move = game.lastMove;
    if (!move || move.timestamp === prevMoveTsRef.current) return;
    prevMoveTsRef.current = move.timestamp;

    const key = `${move.color}-${move.tokenId}`;
    setHoppingKey(key);
    const hopClear = setTimeout(() => setHoppingKey(null), 260);

    if (move.captured.length > 0) {
      sound.playCapture();
      if (settings.notificationsEnabled) {
        setToast(`Captured ${move.captured.length > 1 ? `${move.captured.length} tokens` : 'an opponent'}!`);
      }
    } else if (move.reachedHome) {
      sound.playReachHome();
      if (settings.notificationsEnabled) {
        setToast('Token reached Home!');
      }
    } else if (move.exitedBase) {
      sound.playExitBase();
    } else {
      sound.playTokenHop(move.dice);
    }

    return () => clearTimeout(hopClear);
  }, [game.lastMove, settings.notificationsEnabled]);

  useEffect(() => {
    if (game.finishedAt && !prevFinishedRef.current) {
      prevFinishedRef.current = true;
      sound.playWinFanfare();
    }
    if (!game.finishedAt) {
      prevFinishedRef.current = false;
    }
  }, [game.finishedAt]);

  useEffect(() => {
    if (!lastEmote) return;
    const found = EMOTES.find((e) => e.id === lastEmote.emote);
    if (found) {
      setToast(`${lastEmote.name}: ${found.label}`);
    }
  }, [lastEmote]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2100);
    return () => clearTimeout(t);
  }, [toast]);

  // Auto-move when there is only 1 valid legal token for a human player
  useEffect(() => {
    if (
      settings.autoMoveSingle &&
      canInteractTokens &&
      game.validTokenIds.length === 1
    ) {
      const timer = setTimeout(() => {
        onMoveToken(game.validTokenIds[0]);
      }, 360);
      return () => clearTimeout(timer);
    }
  }, [settings.autoMoveSingle, canInteractTokens, game.validTokenIds, game.lastRollId, onMoveToken]);

  const activeMeta = COLOR_META[activePlayer.color];

  const renderPlayerCard = (player: PlayerState, isActive: boolean) => {
    const meta = COLOR_META[player.color];
    const homeCount = getPlayerFinishedCount(player);
    return (
      <div
        key={player.id}
        className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border transition-all duration-150 ${
          isActive
            ? 'bg-white dark:bg-slate-900 shadow-md'
            : 'bg-white/60 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800/80 opacity-80'
        }`}
        style={isActive ? { borderColor: meta.primary } : undefined}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
            style={{ backgroundColor: meta.primary }}
          >
            {player.isBot ? (
              <Bot className="w-4 h-4" />
            ) : (
              player.name.slice(0, 1).toUpperCase()
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {player.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isActive && !game.finishedAt
                ? game.phase === 'roll'
                  ? 'Rolling'
                  : 'Moving'
                : meta.label}
              {!player.connected && !player.isBot ? ' · Offline' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0" title={`${homeCount} of 4 home`}>
          {[0, 1, 2, 3].map((dot) => (
            <span
              key={dot}
              className="w-2.5 h-2.5 rounded-full border"
              style={{
                backgroundColor: dot < homeCount ? meta.primary : 'transparent',
                borderColor: meta.primary,
                opacity: dot < homeCount ? 1 : 0.45,
              }}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F3EF] dark:bg-[#0B1220]">
      {/* Compact Game Top Bar */}
      <header className="sticky top-0 z-30 h-14 px-3 sm:px-6 flex items-center justify-between gap-3 bg-[#F4F3EF]/90 dark:bg-[#0B1220]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 pt-safe">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setConfirmExit(true)}
            aria-label="Quit match"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {roomCode ? `Room ${roomCode}` : game.mode === 'computer' ? 'vs Computer' : 'Local Match'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="Game rules"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <BookOpen className="w-5 h-5" />
          </button>
          {(!isOnline || isHost) && (
            <button
              type="button"
              onClick={() => setConfirmRestart(true)}
              aria-label="Restart match"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Transient Event Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold shadow-xl toast-in whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Main Play Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4 lg:gap-8">
        {/* Board Container */}
        <div className="w-full max-w-[min(94vw,620px)] lg:max-w-[min(74vh,640px)] shrink-0">
          <LudoBoard
            game={game}
            canInteract={canInteractTokens}
            onTokenClick={onMoveToken}
            hoppingTokenKey={hoppingKey}
          />
        </div>

        {/* Controls & Player Panel */}
        <aside className="w-full max-w-[min(94vw,620px)] lg:max-w-[340px] lg:flex-1 flex flex-col gap-3.5 pb-4">
          {/* Active Turn Dice Dock */}
          <div
            className="rounded-3xl bg-white dark:bg-slate-900 border p-4 sm:p-5 shadow-lg shadow-slate-900/5 dark:shadow-black/30 flex items-center justify-between gap-4"
            style={{ borderColor: `${activeMeta.primary}66` }}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Turn {game.turnCount}
                {game.consecutiveSixes > 0 ? ` · ${game.consecutiveSixes}× Six` : ''}
              </p>
              <h2
                className="mt-0.5 text-lg font-bold truncate"
                style={{ color: activeMeta.primary }}
              >
                {activePlayer.name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {rolling
                  ? 'Rolling the dice...'
                  : canRoll
                  ? 'Tap the die to roll'
                  : canInteractTokens
                  ? 'Tap a highlighted pawn'
                  : activePlayer.isBot
                  ? 'Computer is thinking...'
                  : game.statusMessage}
              </p>
            </div>

            <Dice3D
              value={game.diceValue}
              rolling={rolling}
              canRoll={canRoll}
              activeColor={activePlayer.color}
              onRoll={onRollDice}
              size="md"
            />
          </div>

          {/* Player Roster */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
            {game.players.map((p, idx) => renderPlayerCard(p, idx === game.currentTurnIndex))}
          </div>

          {/* Online quick reactions */}
          {isOnline && onSendEmote && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => onSendEmote(em.id)}
                  className="px-3 min-h-[36px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                >
                  {em.label}
                </button>
              ))}
            </div>
          )}
        </aside>
      </main>

      {/* Quit Confirmation */}
      {confirmExit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Leave match?</h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Current progress will be discarded.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmExit(false);
                  onQuit();
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white cursor-pointer"
              >
                Quit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restart Confirmation */}
      {confirmRestart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Restart match?</h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              All tokens will return to their starting yards.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRestart(false);
                  onRestart();
                }}
                className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-sm font-bold text-slate-950 cursor-pointer"
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Winner Celebration Modal */}
      {game.phase === 'finished' && (
        <WinnerModal
          game={game}
          canRestart={!isOnline || isHost}
          onPlayAgain={onRestart}
          onGoHome={onQuit}
        />
      )}
    </div>
  );
}
