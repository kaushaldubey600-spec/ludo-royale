import { Globe, Home, Settings, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ExpoGuideModal } from './components/ExpoGuideModal';
import { GameScreen } from './components/GameScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { OnlineLobbyScreen } from './components/OnlineLobbyScreen';
import { OfflineBanner } from './components/PWAInstallButton';
import { SettingsScreen } from './components/SettingsScreen';
import { SetupModal } from './components/SetupModal';
import { SplashScreen } from './components/SplashScreen';
import {
  PlayerSetupConfig,
  applyDiceRoll,
  applyTokenMove,
  createInitialGameState,
  getPlayerFinishedCount,
  pickAIMove,
} from './game/engine';
import { AppSettings, GameState, MatchRecord, PlayerProfile } from './game/types';
import { useMultiplayer } from './hooks/useMultiplayer';
import { sound } from './utils/sound';
import {
  appendMatchRecord,
  clearMatchHistory,
  loadMatchHistory,
  loadProfile,
  loadSettings,
  saveProfile,
  saveSettings,
} from './utils/storage';

type Screen = 'home' | 'online' | 'game' | 'history' | 'settings';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<Screen>('home');
  const [onlineTab, setOnlineTab] = useState<'online' | 'private'>('online');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<MatchRecord[]>(() => loadMatchHistory());

  const [setupMode, setSetupMode] = useState<'computer' | 'local' | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showExpoGuide, setShowExpoGuide] = useState(false);

  const [localGame, setLocalGame] = useState<GameState | null>(null);
  const lastConfigsRef = useRef<PlayerSetupConfig[]>([]);
  const recordedGameIdsRef = useRef<Set<string>>(new Set());

  const mp = useMultiplayer(profile.username);

  // Sync theme, sound, and vibration preferences
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#0b1220' : '#f4f3ef');
    }
    sound.soundEnabled = settings.soundEnabled;
    sound.vibrationEnabled = settings.vibrationEnabled;
    saveSettings(settings);
  }, [settings]);

  const handleUpdateProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  // Automatically navigate into GameScreen when an online/private room starts playing
  useEffect(() => {
    if (mp.room?.game && (mp.room.status === 'playing' || mp.room.status === 'finished')) {
      if (screen === 'online') {
        setScreen('game');
      }
    }
  }, [mp.room?.status, mp.room?.game, screen]);

  const isOnlineGame = Boolean(screen === 'game' && !localGame && mp.room?.game);
  const activeGame = localGame ?? mp.room?.game ?? null;

  // Record finished match into local match history (once per game ID)
  useEffect(() => {
    if (!activeGame || !activeGame.finishedAt || recordedGameIdsRef.current.has(activeGame.id)) {
      return;
    }
    recordedGameIdsRef.current.add(activeGame.id);

    const userPlayer = isOnlineGame
      ? activeGame.players.find((p) => p.id === mp.clientId) ?? activeGame.players[0]
      : activeGame.players[0];
    const winner =
      activeGame.players.find((p) => p.color === activeGame.winnerColor) ??
      activeGame.players[0];

    const record: MatchRecord = {
      id: activeGame.id,
      mode: activeGame.mode,
      playerCount: activeGame.playerCount,
      players: activeGame.players.map((p) => ({
        name: p.name,
        color: p.color,
        isBot: p.isBot,
        finishRank: p.finishRank ?? 4,
        finishedTokens: getPlayerFinishedCount(p),
        captures: p.captures,
      })),
      winnerName: winner.name,
      winnerColor: winner.color,
      userWon: winner.id === userPlayer.id,
      userRank: userPlayer.finishRank ?? 4,
      userCaptures: userPlayer.captures,
      userSixes: userPlayer.sixesRolled,
      durationSec: Math.max(
        1,
        Math.round((activeGame.finishedAt - activeGame.startedAt) / 1000)
      ),
      playedAt: activeGame.finishedAt,
    };

    setHistory(appendMatchRecord(record));
  }, [activeGame, isOnlineGame, mp.clientId]);

  // Local AI bot runner
  useEffect(() => {
    if (!localGame || localGame.finishedAt !== null) return;
    const current = localGame.players[localGame.currentTurnIndex];
    if (!current || !current.isBot) return;

    const delayMs = localGame.phase === 'roll' ? 820 : 680;
    const timer = setTimeout(() => {
      setLocalGame((prev) => {
        if (!prev || prev.finishedAt !== null) return prev;
        const active = prev.players[prev.currentTurnIndex];
        if (!active || !active.isBot) return prev;

        if (prev.phase === 'roll') {
          const dice = Math.floor(Math.random() * 6) + 1;
          return applyDiceRoll(prev, dice).nextState;
        }
        if (prev.phase === 'move') {
          const tokenId = pickAIMove(prev, active.difficulty ?? settings.aiDifficulty);
          if (tokenId === -1) return prev;
          return applyTokenMove(prev, tokenId).nextState;
        }
        return prev;
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [localGame, settings.aiDifficulty]);

  const startLocalMatch = (mode: 'computer' | 'local', configs: PlayerSetupConfig[]) => {
    sound.playButtonTap();
    lastConfigsRef.current = configs;
    setSetupMode(null);
    setLocalGame(createInitialGameState(`local-${Date.now()}`, mode, configs));
    setScreen('game');
  };

  const handleOpenOnline = (tab: 'online' | 'private') => {
    sound.playButtonTap();
    setOnlineTab(tab);
    mp.ensureConnected();
    setScreen('online');
  };

  const handleRollDice = useCallback(() => {
    if (isOnlineGame) {
      mp.rollDice();
      return;
    }
    setLocalGame((prev) => {
      if (!prev || prev.phase !== 'roll' || prev.finishedAt !== null) return prev;
      const dice = Math.floor(Math.random() * 6) + 1;
      return applyDiceRoll(prev, dice).nextState;
    });
  }, [isOnlineGame, mp]);

  const handleMoveToken = useCallback(
    (tokenId: number) => {
      if (isOnlineGame) {
        mp.moveToken(tokenId);
        return;
      }
      setLocalGame((prev) => {
        if (!prev || prev.phase !== 'move' || prev.finishedAt !== null) return prev;
        return applyTokenMove(prev, tokenId).nextState;
      });
    },
    [isOnlineGame, mp]
  );

  const handleRestartMatch = useCallback(() => {
    sound.playButtonTap();
    if (isOnlineGame) {
      mp.restartGame();
      return;
    }
    if (localGame) {
      const mode = localGame.mode;
      const configs = lastConfigsRef.current;
      if (configs.length >= 2) {
        setLocalGame(createInitialGameState(`local-${Date.now()}`, mode, configs));
      }
    }
  }, [isOnlineGame, localGame, mp]);

  const handleQuitMatch = useCallback(() => {
    sound.playButtonTap();
    if (isOnlineGame) {
      mp.leaveRoom();
    }
    setLocalGame(null);
    setScreen('home');
  }, [isOnlineGame, mp]);

  if (screen === 'game' && activeGame) {
    return (
      <>
        <OfflineBanner />
        <GameScreen
          game={activeGame}
          settings={settings}
          isOnline={isOnlineGame}
          roomCode={isOnlineGame ? mp.room?.code : undefined}
          myClientId={isOnlineGame ? mp.clientId : undefined}
          isHost={isOnlineGame ? mp.room?.hostClientId === mp.clientId : true}
          lastEmote={isOnlineGame ? mp.lastEmote : null}
          onRollDice={handleRollDice}
          onMoveToken={handleMoveToken}
          onRestart={handleRestartMatch}
          onQuit={handleQuitMatch}
          onToggleSound={() => {
            setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
          }}
          onOpenRules={() => setShowRules(true)}
          onSendEmote={isOnlineGame ? mp.sendEmote : undefined}
        />
        {showRules && <HowToPlayModal onClose={() => setShowRules(false)} />}
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F3EF] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      <OfflineBanner />

      {/* Desktop Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 px-4 sm:px-8 flex items-center justify-between gap-8 bg-[#F4F3EF]/90 dark:bg-[#0B1220]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 pt-safe">
        <button
          type="button"
          onClick={() => setScreen('home')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ludo Royale
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setScreen('home')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 dark:hover:text-white ${
              screen === 'home' ? 'text-slate-950 dark:text-white font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setScreen('history')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 dark:hover:text-white ${
              screen === 'history' ? 'text-slate-950 dark:text-white font-semibold' : ''
            }`}
          >
            History
          </button>
          <button
            type="button"
            onClick={() => setScreen('settings')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 dark:hover:text-white ${
              screen === 'settings' ? 'text-slate-950 dark:text-white font-semibold' : ''
            }`}
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Rules
          </button>
        </nav>

        <button
          type="button"
          onClick={() => handleOpenOnline('online')}
          className="min-h-[38px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Play Online
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'home' && (
          <HomeScreen
            profile={profile}
            history={history}
            onPlayOnline={() => handleOpenOnline('online')}
            onPlayFriends={() => handleOpenOnline('private')}
            onPlayComputer={() => {
              sound.playButtonTap();
              setSetupMode('computer');
            }}
            onPlayLocal={() => {
              sound.playButtonTap();
              setSetupMode('local');
            }}
            onOpenRules={() => setShowRules(true)}
            onOpenSettings={() => setScreen('settings')}
            onOpenExpoGuide={() => setShowExpoGuide(true)}
          />
        )}

        {screen === 'online' && (
          <OnlineLobbyScreen
            initialTab={onlineTab}
            connected={mp.connected}
            clientId={mp.clientId}
            room={mp.room}
            error={mp.error}
            onClearError={mp.clearError}
            onBack={() => setScreen('home')}
            onQuickMatch={mp.quickMatch}
            onCreatePrivate={(count) => mp.createRoom('private', count)}
            onJoinCode={mp.joinRoom}
            onAddBot={mp.addBot}
            onRemoveBot={mp.removeBot}
            onStartMatch={mp.startGame}
            onLeaveRoom={mp.leaveRoom}
          />
        )}

        {screen === 'history' && (
          <HistoryScreen
            profile={profile}
            history={history}
            onUpdateProfile={handleUpdateProfile}
            onClearHistory={() => {
              clearMatchHistory();
              setHistory([]);
            }}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={setSettings}
            onOpenRules={() => setShowRules(true)}
            onOpenExpoGuide={() => setShowExpoGuide(true)}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb zone, compact height) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 h-16 pb-safe bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
      >
        {[
          { id: 'home' as const, label: 'Play', icon: Home, onClick: () => setScreen('home') },
          { id: 'online' as const, label: 'Online', icon: Globe, onClick: () => handleOpenOnline('online') },
          { id: 'history' as const, label: 'History', icon: Trophy, onClick: () => setScreen('history') },
          { id: 'settings' as const, label: 'Settings', icon: Settings, onClick: () => setScreen('settings') },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                active
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {setupMode && (
        <SetupModal
          mode={setupMode}
          userName={profile.username}
          defaultDifficulty={settings.aiDifficulty}
          onStart={(configs) => startLocalMatch(setupMode, configs)}
          onClose={() => setSetupMode(null)}
        />
      )}
      {showRules && <HowToPlayModal onClose={() => setShowRules(false)} />}
      {showExpoGuide && <ExpoGuideModal onClose={() => setShowExpoGuide(false)} />}
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
    </div>
  );
}
