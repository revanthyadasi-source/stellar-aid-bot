import { useEffect, useState } from "react";
import { Volume2, VolumeX, Mic, Play } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { voiceSettings, speak, stopSpeaking, greetingForNow } from "@/lib/tts";

interface Props {
  onSpeakingChange?: (v: boolean) => void;
  greetText?: string;
}

export function AiraVoiceControls({ onSpeakingChange, greetText }: Props) {
  const [s, setS] = useState(voiceSettings.get());

  useEffect(() => {
    const unsub = voiceSettings.subscribe(setS);
    return () => { unsub(); };
  }, []);

  const trigger = (text: string) => {
    onSpeakingChange?.(true);
    const ok = speak(text, { onEnd: () => onSpeakingChange?.(false) });
    if (!ok) onSpeakingChange?.(false);
  };

  return (
    <div className="flex items-center gap-2 glass rounded-full px-3 py-1.5">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-8 w-8"
        onClick={() => trigger(greetText || greetingForNow())}
        title="Hear Aira speak"
      >
        <Play className="w-4 h-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-8 w-8"
        onClick={() => { voiceSettings.set({ muted: !s.muted }); if (!s.muted) stopSpeaking(); }}
        title={s.muted ? "Unmute Aira" : "Mute Aira"}
      >
        {s.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </Button>
      <div className="w-24 hidden sm:block">
        <Slider
          value={[Math.round(s.volume * 100)]}
          min={0}
          max={100}
          step={5}
          onValueChange={([v]) => voiceSettings.set({ volume: v / 100, muted: v === 0 })}
        />
      </div>
      <span className="hidden md:inline text-[10px] uppercase tracking-widest text-muted-foreground">
        <Mic className="w-3 h-3 inline mr-1" /> AIRA Voice
      </span>
    </div>
  );
}