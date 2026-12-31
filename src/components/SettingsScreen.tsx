import {
  Bell,
  BookOpen,
  Moon,
  Smartphone,
  Sun,
  Vibrate,
  Volume2,
  Zap,
} from 'lucide-react';
import { AppSettings } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenRules: () => void;
  onOpenExpoGuide: () => void;
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onToggle,
}: {
  icon: typeof Volume2;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
          checked ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onOpenRules,
  onOpenExpoGuide,
}: SettingsScreenProps) {
  return (
    <div className="max-w-2xl mx-auto px-4 pt-5 pb-28 sm:pb-12 space-y-6 screen-enter">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Preferences are saved locally on your device.
        </p>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <ToggleRow
            icon={settings.theme === 'dark' ? Moon : Sun}
            title="Dark Mode"
            description="Switch between deep slate night theme and crisp light board"
            checked={settings.theme === 'dark'}
            onToggle={() =>
              onUpdateSettings({
                ...settings,
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
          />
          <ToggleRow
            icon={Volume2}
            title="Sound Effects"
            description="Dice rolls, token hops, captures, and victory chimes"
            checked={settings.soundEnabled}
            onToggle={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
          />
          <ToggleRow
            icon={Vibrate}
            title="Vibration"
            description="Haptic feedback on supported Android phones"
            checked={settings.vibrationEnabled}
            onToggle={() =>
              onUpdateSettings({
                ...settings,
                vibrationEnabled: !settings.vibrationEnabled,
              })
            }
          />
          <ToggleRow
            icon={Bell}
            title="Turn Notifications"
            description="Show brief toast alerts for captures, bonus rolls, and turns"
            checked={settings.notificationsEnabled}
            onToggle={() =>
              onUpdateSettings({
                ...settings,
                notificationsEnabled: !settings.notificationsEnabled,
              })
            }
          />
          <ToggleRow
            icon={Zap}
            title="Auto-Move Single Token"
            description="Automatically move when only one legal token can advance"
            checked={settings.autoMoveSingle}
            onToggle={() =>
              onUpdateSettings({
                ...settings,
                autoMoveSingle: !settings.autoMoveSingle,
              })
            }
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          App &amp; Help
        </h2>
        <PWAInstallButton />
        <button
          type="button"
          onClick={onOpenRules}
          className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-amber-500" />
            <span>How to Play</span>
          </span>
          <span className="text-xs text-slate-400">Rules</span>
        </button>
        <button
          type="button"
          onClick={onOpenExpoGuide}
          className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-amber-500" />
            <span>Android APK &amp; Expo Build Guide</span>
          </span>
          <span className="text-xs text-slate-400">View steps</span>
        </button>
      </div>
    </div>
  );
}
