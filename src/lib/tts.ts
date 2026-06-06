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

// ---------- Lip-sync store ----------
// Drives mouth animation in sync with TTS audio.
// `open` is 0..1 mouth openness; `viseme` is a coarse shape preset.
export type Viseme = "rest" | "A" | "E" | "I" | "O" | "U" | "M";
type LipState = { open: number; viseme: Viseme; speaking: boolean };
let lipState: LipState = { open: 0, viseme: "rest", speaking: false };
const lipListeners = new Set<(s: LipState) => void>();
function setLip(next: Partial<LipState>) {
  lipState = { ...lipState, ...next };
  lipListeners.forEach((fn) => fn(lipState));
}
export const lipSync = {
  get: () => lipState,
  subscribe: (fn: (s: LipState) => void) => {
    lipListeners.add(fn);
    fn(lipState);
    return () => { lipListeners.delete(fn); };
  },
};

function visemeFor(ch: string): Viseme {
  const c = ch.toLowerCase();
  if ("aá".includes(c)) return "A";
  if ("eé".includes(c)) return "E";
  if ("ií".includes(c)) return "I";
  if ("oó".includes(c)) return "O";
  if ("uú".includes(c)) return "U";
  if ("mbp".includes(c)) return "M";
  return "rest";
}
function firstVowelViseme(word: string): Viseme {
  for (const ch of word) {
    const v = visemeFor(ch);
    if (v !== "rest" && v !== "M") return v;
  }
  // fall back to consonant-driven shape (M for closures)
  for (const ch of word) {
    const v = visemeFor(ch);
    if (v !== "rest") return v;
  }
  return "A";
}

let lipRaf: number | null = null;
let lipStartTs = 0;
function startLipLoop() {
  if (lipRaf != null) return;
  lipStartTs = performance.now();
  const tick = (now: number) => {
    if (!lipState.speaking) { lipRaf = null; return; }
    // Natural jaw oscillation around current viseme baseline.
    const t = (now - lipStartTs) / 1000;
    const base = lipState.viseme === "rest" ? 0.15
      : lipState.viseme === "M" ? 0.1
      : lipState.viseme === "I" ? 0.35
      : lipState.viseme === "E" ? 0.5
      : lipState.viseme === "U" ? 0.45
      : lipState.viseme === "O" ? 0.7
      : 0.8; // A
    // 8-10Hz jitter for natural mouth movement
    const osc = 0.18 * Math.sin(t * 2 * Math.PI * 8.5)
              + 0.08 * Math.sin(t * 2 * Math.PI * 13);
    const open = Math.max(0, Math.min(1, base + osc));
    setLip({ open });
    lipRaf = requestAnimationFrame(tick);
  };
  lipRaf = requestAnimationFrame(tick);
}
function stopLipLoop() {
  if (lipRaf != null) cancelAnimationFrame(lipRaf);
  lipRaf = null;
  setLip({ open: 0, viseme: "rest", speaking: false });
}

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
      utter.onstart = () => {
        setLip({ speaking: true, viseme: "A", open: 0.4 });
        startLipLoop();
        opts.onStart?.();
      };
      utter.onend = () => {
        stopLipLoop();
        opts.onEnd?.();
      };
      utter.onerror = () => {
        stopLipLoop();
        opts.onEnd?.();
      };
      utter.onboundary = (e: SpeechSynthesisEvent) => {
        // Pull next word starting at e.charIndex; pick a viseme from its vowels.
        const rest = text.slice(e.charIndex ?? 0);
        const m = rest.match(/[A-Za-zÀ-ÿ']+/);
        if (m) setLip({ viseme: firstVowelViseme(m[0]) });
        opts.onBoundary?.();
      };
      window.speechSynthesis.speak(utter);
    };
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    } else {
      pickVoice();
    }
    return true;
  } catch {
    stopLipLoop();
    opts.onEnd?.();
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  stopLipLoop();
}

export function greetingForNow(): string {
  return "Hello Student. I'm Aira, your AI Study Companion. I'm here to help you improve your academic performance and achieve your goals.";
}