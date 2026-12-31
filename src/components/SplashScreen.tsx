import { useEffect } from 'react';

interface SplashScreenProps {
  onDone: () => void;
}

const LOGO_URL = '/src/assets/images/ludo_app_logo_1797791949759.jpg';

export function SplashScreen({ onDone }: SplashScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1250);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onDone}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onDone();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1220] text-white cursor-pointer select-none px-6"
      aria-label="Skip welcome screen"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(217,119,6,0.16),transparent_58%)] pointer-events-none" />
      <div className="relative flex flex-col items-center text-center splash-float">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[28px] overflow-hidden shadow-2xl shadow-black/60 border border-amber-400/30 bg-slate-900">
          <img
            src={LOGO_URL}
            alt="Ludo Royale emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="mt-6 text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Ludo Royale
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Roll, race, and rule the board
        </p>
        <div className="mt-8 w-36 h-1 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 w-full origin-left animate-[screen-enter_1.1s_ease-out]" />
        </div>
        <span className="mt-4 text-xs text-slate-500">Tap anywhere to begin</span>
      </div>
    </div>
  );
}
