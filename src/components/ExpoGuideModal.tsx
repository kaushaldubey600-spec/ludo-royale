import { Check, Copy, Smartphone, X } from 'lucide-react';
import { useState } from 'react';

interface ExpoGuideModalProps {
  onClose: () => void;
}

const SNIPPETS = [
  {
    id: 'install',
    title: '1. Create the Expo project',
    code: `npx create-expo-app ludo-royale --template blank-typescript
cd ludo-royale
npx expo install react-native-svg react-native-reanimated expo-haptics expo-av @react-native-async-storage/async-storage`,
  },
  {
    id: 'reuse',
    title: '2. Reuse the pure game engine',
    code: `# Copy src/game/types.ts, boardGeometry.ts, and engine.ts directly
# Render LudoBoard with react-native-svg (<Svg>, <Rect>, <Circle>, <Polygon>)
# Swap localStorage in storage.ts with AsyncStorage
# Swap navigator.vibrate in sound.ts with Haptics.impactAsync()`,
  },
  {
    id: 'eas',
    title: '3. Build an installable Android APK',
    code: `npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview`,
  },
  {
    id: 'easjson',
    title: '4. eas.json preview profile',
    code: `{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}`,
  },
];

export function ExpoGuideModal({ onClose }: ExpoGuideModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden screen-enter">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Android APK &amp; Expo Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            This live preview runs as an installable Progressive Web App on Android and iOS right away. To package a native Android APK with React Native and Expo, reuse the pure rules engine in <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">src/game/</code> and run the steps below.
          </p>

          {SNIPPETS.map((item) => (
            <div key={item.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopy(item.id, item.code)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-amber-500 cursor-pointer px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {copiedId === item.id ? (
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
              <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
                <code>{item.code}</code>
              </pre>
            </div>
          ))}
        </div>

        <div className="p-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
