import { useEffect, useRef, useState } from "react";
import airaImg from "@/assets/aira.png";
import { lipSync, type Viseme } from "@/lib/tts";

interface Props {
  speaking?: boolean;
  size?: number;
  /** Override gaze target (clientX/clientY). If null, follow mouse. */
  lookAt?: { x: number; y: number } | null;
  /** Emotion preset */
  mood?: "neutral" | "smile" | "thinking" | "listening";
  /** Wave hand briefly on mount */
  wave?: boolean;
}

/**
 * Aira — SVG anime-style AI mentor with live facial + body animations.
 * Features: mouse-tracking eyes, natural blinking, lip-sync mouth, head tilt,
 * breathing body, hand wave gesture, mood-based expressions.
 */
export function Aira({ speaking = false, size = 320, lookAt = null, mood = "smile" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 }); // -1..1
  const [blink, setBlink] = useState(false);
  const [lip, setLip] = useState<{ open: number; viseme: Viseme; speaking: boolean }>(() => lipSync.get());

  // Mouse-tracking gaze
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.35;
      const target = lookAt ?? { x: e.clientX, y: e.clientY };
      const dx = (target.x - cx) / Math.max(120, window.innerWidth / 2);
      const dy = (target.y - cy) / Math.max(120, window.innerHeight / 2);
      setGaze({ x: Math.max(-1, Math.min(1, dx)), y: Math.max(-1, Math.min(1, dy)) });
    };
    if (lookAt) handler({ clientX: lookAt.x, clientY: lookAt.y } as MouseEvent);
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, [lookAt]);

  // Natural blinking every 3-6s
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const delay = 2500 + Math.random() * 3500;
      timer = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        schedule();
      }, delay);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  // Subscribe to global TTS lip-sync state (driven by speech boundaries + rAF jaw oscillator)
  useEffect(() => lipSync.subscribe(setLip), []);

  // Head tilt (deg) driven by gaze + mood
  const headTilt = gaze.x * 3 + (mood === "listening" ? 2 : 0);
  const headShiftY = mood === "thinking" ? 4 : 0;

  // Map viseme + openness to mouth width/height for accurate shape
  const isLive = speaking || lip.speaking;
  const open = isLive ? lip.open : 0;
  const shape = {
    rest: { w: 7, h: 1.2 },
    A:    { w: 10, h: 4.2 },
    E:    { w: 12, h: 2.6 },
    I:    { w: 9,  h: 1.8 },
    O:    { w: 7,  h: 4.0 },
    U:    { w: 6,  h: 3.4 },
    M:    { w: 8,  h: 0.8 },
  }[lip.viseme];
  const mouthW = shape.w * (0.7 + open * 0.6);
  const mouthH = shape.h * (0.4 + open * 1.1);

  return (
    <div
      ref={ref}
      className="relative select-none"
      style={{ width: size, height: size * 1.35 }}
      aria-label="Aira, your AI mentor"
    >
      {/* Soft ambient aura */}
      <div className="absolute inset-x-0 bottom-0 h-[70%] rounded-full bg-primary/25 blur-3xl animate-glow-pulse" />
      <div className="absolute inset-x-2 top-4 bottom-2 rounded-full bg-secondary/15 blur-2xl" />
      {/* Holo rings */}
      <div className="absolute inset-x-4 top-4 bottom-4 rounded-full border border-primary/25 animate-spin-slow" />
      <div
        className="absolute inset-x-10 top-10 bottom-10 rounded-full border border-secondary/20 animate-spin-slow"
        style={{ animationDirection: "reverse", animationDuration: "34s" }}
      />

      {/* Character image with breathing + head tilt */}
      <div
        className="absolute inset-0 flex items-start justify-center"
        style={{
          transformOrigin: "50% 65%",
          transform: `rotate(${headTilt}deg) translateY(${headShiftY}px)`,
          transition: "transform 0.4s ease-out",
        }}
      >
        <img
          src={airaImg}
          alt="Aira — your AI study mentor"
          width={1024}
          height={1024}
          loading="eager"
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_0_45px_oklch(0.72_0.22_265/0.55)]"
          style={{
            animation: speaking ? "speak-bob 0.7s ease-in-out infinite" : "breathe 5.5s ease-in-out infinite",
          }}
        />

        {/* Blink overlay — thin dark band briefly across eye area */}
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-foreground/55"
          style={{
            top: "30%",
            width: "26%",
            height: blink ? "1.6%" : 0,
            opacity: blink ? 0.5 : 0,
            filter: "blur(1px)",
            transition: "height 80ms ease-out, opacity 80ms ease-out",
          }}
        />

        {/* Mouth glow overlay for lip sync */}
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            top: "47%",
            width: `${mouthW}%`,
            height: `${mouthH}%`,
            background: "radial-gradient(closest-side, oklch(0.78 0.22 25 / 0.7), transparent)",
            opacity: isLive ? 0.78 : 0,
            transition: "width 70ms linear, height 70ms linear, opacity 120ms ease-out",
          }}
        />
      </div>

      {/* Speaking equalizer indicator */}
      {isLive && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-gradient-to-t from-primary to-accent"
              style={{
                height: 6 + ((i * 5) % 10) + 4,
                animation: `speak 0.${4 + i}s ease-in-out infinite`,
                animationDelay: `${i * 60}ms`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}