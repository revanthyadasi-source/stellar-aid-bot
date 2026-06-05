import { useEffect, useRef, useState } from "react";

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
export function Aira({ speaking = false, size = 320, lookAt = null, mood = "smile", wave = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 }); // -1..1
  const [blink, setBlink] = useState(false);
  const [mouthFrame, setMouthFrame] = useState(0); // 0..3 visemes
  const [waving, setWaving] = useState(wave);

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

  // Lip-sync: cycle viseme frames while speaking
  useEffect(() => {
    if (!speaking) { setMouthFrame(0); return; }
    const id = setInterval(() => {
      setMouthFrame(Math.floor(Math.random() * 4));
    }, 110);
    return () => clearInterval(id);
  }, [speaking]);

  // Wave gesture trigger
  useEffect(() => {
    if (!wave) return;
    setWaving(true);
    const t = setTimeout(() => setWaving(false), 2600);
    return () => clearTimeout(t);
  }, [wave]);

  // Mouth viseme paths (closed, small, mid, wide)
  const mouthOpen = speaking
    ? [3, 6, 10, 14][mouthFrame]
    : mood === "smile" ? 2 : 1;
  const mouthWidth = speaking ? [18, 16, 20, 22][mouthFrame] : 22;
  const smileLift = mood === "smile" && !speaking ? -2 : 0;

  // Eye pupil offset (in svg user units)
  const px = gaze.x * 3;
  const py = (mood === "thinking" ? 2 : 0) + gaze.y * 2;

  // Head tilt (deg)
  const headTilt = gaze.x * 4 + (mood === "listening" ? 3 : 0);

  return (
    <div
      ref={ref}
      className="relative select-none"
      style={{ width: size, height: size * 1.35 }}
      aria-label="Aira, your AI mentor"
    >
      {/* Aura rings */}
      <div className="absolute inset-x-0 bottom-0 h-[60%] rounded-full bg-primary/20 blur-3xl animate-glow-pulse" />
      <div className="absolute inset-x-6 top-6 bottom-6 rounded-full border border-primary/20 animate-spin-slow" />
      <div
        className="absolute inset-x-12 top-12 bottom-12 rounded-full border border-secondary/20 animate-spin-slow"
        style={{ animationDirection: "reverse", animationDuration: "32s" }}
      />

      <svg
        viewBox="0 0 200 270"
        className="absolute inset-0 w-full h-full drop-shadow-[0_0_30px_oklch(0.72_0.22_265/0.55)]"
        style={{
          animation: speaking ? "speak-bob 0.6s ease-in-out infinite" : "breathe 5s ease-in-out infinite",
        }}
      >
        <defs>
          <linearGradient id="hair" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.92 0.08 280)" />
            <stop offset="60%" stopColor="oklch(0.75 0.18 280)" />
            <stop offset="100%" stopColor="oklch(0.55 0.22 290)" />
          </linearGradient>
          <linearGradient id="skin" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.96 0.04 60)" />
            <stop offset="100%" stopColor="oklch(0.88 0.06 40)" />
          </linearGradient>
          <linearGradient id="suit" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.45 0.18 265)" />
            <stop offset="100%" stopColor="oklch(0.35 0.2 295)" />
          </linearGradient>
          <linearGradient id="eye" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.92 0.18 220)" />
            <stop offset="100%" stopColor="oklch(0.55 0.25 270)" />
          </linearGradient>
          <radialGradient id="cheek">
            <stop offset="0%" stopColor="oklch(0.85 0.12 20 / 0.55)" />
            <stop offset="100%" stopColor="oklch(0.85 0.12 20 / 0)" />
          </radialGradient>
        </defs>

        {/* Body / shoulders */}
        <g>
          <path
            d="M30 270 Q40 200 70 185 L130 185 Q160 200 170 270 Z"
            fill="url(#suit)"
            stroke="oklch(0.78 0.18 195 / 0.7)"
            strokeWidth="1.2"
          />
          {/* Neck */}
          <rect x="88" y="170" width="24" height="22" rx="6" fill="url(#skin)" />
          {/* Holo collar glow */}
          <path d="M60 195 Q100 175 140 195" stroke="oklch(0.85 0.18 195)" strokeWidth="1.5" fill="none" opacity="0.7" />

          {/* Arms */}
          <g style={{ transformOrigin: "55px 200px", transform: waving ? "rotate(0deg)" : "rotate(0deg)" }}>
            <path d="M40 210 Q30 240 45 268" stroke="url(#suit)" strokeWidth="14" strokeLinecap="round" fill="none" />
          </g>
          {/* Waving right arm */}
          <g
            style={{
              transformOrigin: "150px 200px",
              animation: waving
                ? "aira-wave 0.55s ease-in-out infinite"
                : speaking
                  ? "aira-gesture 2.2s ease-in-out infinite"
                  : "none",
            }}
          >
            <path d="M160 210 Q175 235 165 265" stroke="url(#suit)" strokeWidth="14" strokeLinecap="round" fill="none" />
            <circle cx="166" cy="265" r="8" fill="url(#skin)" />
          </g>
        </g>

        {/* Head group with tilt */}
        <g style={{ transformOrigin: "100px 110px", transform: `rotate(${headTilt}deg)`, transition: "transform 0.25s ease-out" }}>
          {/* Back hair */}
          <path d="M55 100 Q50 40 100 30 Q150 40 145 100 L150 175 Q100 185 50 175 Z" fill="url(#hair)" />
          {/* Face */}
          <ellipse cx="100" cy="110" rx="42" ry="50" fill="url(#skin)" />
          {/* Cheek blush */}
          <ellipse cx="78" cy="125" rx="10" ry="6" fill="url(#cheek)" />
          <ellipse cx="122" cy="125" rx="10" ry="6" fill="url(#cheek)" />

          {/* Front hair bangs */}
          <path d="M58 95 Q70 55 100 50 Q130 55 142 95 Q130 75 110 78 Q100 60 90 78 Q70 75 58 95 Z" fill="url(#hair)" />
          <path d="M58 95 Q55 130 65 145 L70 100 Z" fill="url(#hair)" />
          <path d="M142 95 Q145 130 135 145 L130 100 Z" fill="url(#hair)" />

          {/* Eyebrows */}
          <path
            d={`M75 96 Q83 ${92 + (mood === "thinking" ? 3 : 0)} 92 96`}
            stroke="oklch(0.45 0.15 290)" strokeWidth="2.2" fill="none" strokeLinecap="round"
          />
          <path
            d={`M108 96 Q117 ${92 + (mood === "thinking" ? 3 : 0)} 125 96`}
            stroke="oklch(0.45 0.15 290)" strokeWidth="2.2" fill="none" strokeLinecap="round"
          />

          {/* Eyes — whites */}
          <g>
            <ellipse cx="83" cy="115" rx="7.5" ry={blink ? 0.5 : 9} fill="white" style={{ transition: "rx 0.06s, ry 0.06s" }} />
            <ellipse cx="117" cy="115" rx="7.5" ry={blink ? 0.5 : 9} fill="white" style={{ transition: "rx 0.06s, ry 0.06s" }} />
            {/* Iris */}
            {!blink && (
              <>
                <circle cx={83 + px} cy={115 + py} r="5.5" fill="url(#eye)" />
                <circle cx={117 + px} cy={115 + py} r="5.5" fill="url(#eye)" />
                {/* Pupil */}
                <circle cx={83 + px} cy={115 + py} r="2.4" fill="oklch(0.15 0.04 270)" />
                <circle cx={117 + px} cy={115 + py} r="2.4" fill="oklch(0.15 0.04 270)" />
                {/* Highlight */}
                <circle cx={84.5 + px} cy={113 + py} r="1.4" fill="white" />
                <circle cx={118.5 + px} cy={113 + py} r="1.4" fill="white" />
              </>
            )}
            {/* Eyelashes */}
            <path d="M75 110 Q83 106 91 110" stroke="oklch(0.2 0.05 280)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <path d="M109 110 Q117 106 125 110" stroke="oklch(0.2 0.05 280)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>

          {/* Nose */}
          <path d="M100 125 Q98 132 102 134" stroke="oklch(0.7 0.06 40)" strokeWidth="1.2" fill="none" strokeLinecap="round" />

          {/* Mouth — lip sync */}
          <g style={{ transition: "all 0.06s ease-out" }}>
            <path
              d={`M${100 - mouthWidth / 2} ${146 + smileLift} Q100 ${146 + smileLift + mouthOpen / 2 + (mood === "smile" ? 3 : 0)} ${100 + mouthWidth / 2} ${146 + smileLift}`}
              stroke="oklch(0.45 0.18 20)" strokeWidth="2" fill="none" strokeLinecap="round"
            />
            {mouthOpen > 4 && (
              <ellipse cx="100" cy={148 + smileLift + mouthOpen / 4} rx={mouthWidth / 2.4} ry={mouthOpen / 2.2} fill="oklch(0.28 0.12 25)" />
            )}
          </g>

          {/* Forehead jewel / holo dot */}
          <circle cx="100" cy="78" r="2.5" fill="oklch(0.85 0.18 195)">
            <animate attributeName="opacity" values="0.6;1;0.6" dur="2.4s" repeatCount="indefinite" />
          </circle>

          {/* Side hair locks */}
          <path d="M58 100 Q52 150 64 170" stroke="url(#hair)" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M142 100 Q148 150 136 170" stroke="url(#hair)" strokeWidth="10" fill="none" strokeLinecap="round" />
        </g>
      </svg>

      {/* Speaking indicator */}
      {speaking && (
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