type SpeakOpts = {
  onEnd?: () => void;
  onBoundary?: () => void;
  onStart?: () => void;
};

// Global voice settings persisted in memory + localStorage
const STORAGE_KEY = "aira-voice-settings";
type Settings = { muted: boolean; volume: number };
function loadSettings(): Settings {
  if (typeof window === "undefined") return { muted: false, volume: 1 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { muted: false, volume: 1, ...JSON.parse(raw) };
  } catch {}
  return { muted: false, volume: 1 };
}
let settings: Settings = loadSettings();
const listeners = new Set<(s: Settings) => void>();

export const voiceSettings = {
  get: () => settings,
  set: (s: Partial<Settings>) => {
    settings = { ...settings, ...s };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {}
    listeners.forEach((l) => l(settings));
    if (settings.muted) stopSpeaking();
  },
  subscribe: (fn: (s: Settings) => void): (() => void) => {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
};

export function speak(text: string, onEndOrOpts?: (() => void) | SpeakOpts): boolean {
  const opts: SpeakOpts = typeof onEndOrOpts === "function" ? { onEnd: onEndOrOpts } : (onEndOrOpts || {});
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onEnd?.();
    return false;
  }
  if (settings.muted) {
    opts.onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    utter.pitch = 1.15;
    utter.volume = settings.volume;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /Google UK English Female/i.test(v.name)) ||
        voices.find((v) => /Google US English/i.test(v.name) && /female/i.test(v.name)) ||
        voices.find((v) => /(Samantha|Karen|Victoria|Tessa|Serena|Moira|Fiona|Ava|Allison|Susan|Zira|Jenny|Aria)/i.test(v.name)) ||
        voices.find((v) => /female/i.test(v.name) && v.lang.startsWith("en")) ||
        voices.find((v) => v.lang.startsWith("en"));
      if (preferred) utter.voice = preferred;
      utter.onstart = () => opts.onStart?.();
      utter.onend = () => opts.onEnd?.();
      utter.onboundary = () => opts.onBoundary?.();
      window.speechSynthesis.speak(utter);
    };
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    } else {
      pickVoice();
    }
    return true;
  } catch {
    opts.onEnd?.();
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function greetingForNow(): string {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return `${part}! I'm Aira, your personal AI study mentor. I'll guide you through your learning journey — from smart timetables to chat-based coaching. Let's achieve your academic goals together.`;
}