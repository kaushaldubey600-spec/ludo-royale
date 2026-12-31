import { Dice6, Flag, Shield, Swords, Target, X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

const RULES = [
  {
    icon: Dice6,
    title: 'Roll a 6 to leave base',
    detail: 'All four tokens start inside your home yard. Roll a 6 to bring a token out onto your colored start square.',
  },
  {
    icon: Target,
    title: 'Extra turns & triple-6 rule',
    detail: 'Rolling a 6, capturing an opponent, or reaching the final center home grants an extra roll. Three 6s in a row forfeit your turn.',
  },
  {
    icon: Swords,
    title: 'Capture opponents',
    detail: 'Land on an opponent token outside a safe zone to send it back to their base yard and earn a bonus roll.',
  },
  {
    icon: Shield,
    title: 'Safe zones',
    detail: 'Colored start squares and star squares are protected. Tokens standing on safe zones cannot be captured.',
  },
  {
    icon: Flag,
    title: 'Exact finish to win',
    detail: 'Move clockwise around the board and up your colored home lane. You need an exact roll to enter the center triangle. First player to get all 4 tokens home wins.',
  },
];

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden screen-enter">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <div key={rule.title} className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {rule.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {rule.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold text-sm hover:opacity-90 transition-opacity cursor-pointer"
          >
            Got it, let&apos;s play
          </button>
        </div>
      </div>
    </div>
  );
}
