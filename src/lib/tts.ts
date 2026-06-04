export function speak(text: string, onEnd?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    utter.pitch = 1.15;
    utter.volume = 1;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /Google UK English Female/i.test(v.name)) ||
        voices.find((v) => /Google US English/i.test(v.name) && /female/i.test(v.name)) ||
        voices.find((v) => /(Samantha|Karen|Victoria|Tessa|Serena|Moira|Fiona|Ava|Allison|Susan|Zira|Jenny|Aria)/i.test(v.name)) ||
        voices.find((v) => /female/i.test(v.name) && v.lang.startsWith("en")) ||
        voices.find((v) => v.lang.startsWith("en"));
      if (preferred) utter.voice = preferred;
      utter.onend = () => onEnd?.();
      window.speechSynthesis.speak(utter);
    };
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    } else {
      pickVoice();
    }
    return true;
  } catch {
    onEnd?.();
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