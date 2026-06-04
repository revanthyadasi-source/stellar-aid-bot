export function speak(text: string, onEnd?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.pitch = 1.05;
    utter.volume = 1;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /Google.*(US|UK).*English/i.test(v.name)) ||
        voices.find((v) => /Samantha|Daniel|Karen|Alex/i.test(v.name)) ||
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
  if (h < 12) return "Good Morning Student. I am your AI learning assistant. Let's achieve your academic goals today.";
  if (h < 17) return "Good Afternoon Student. I am ready to help you improve your performance.";
  return "Good Evening Student. Let's finish today's learning goals successfully.";
}