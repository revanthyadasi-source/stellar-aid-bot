import { useEffect, useRef, useState } from "react";

interface Props {
  speaking?: boolean;
  size?: number;
}

export function AIRobot({ speaking = false, size = 320 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / window.innerWidth;
      const dy = (e.clientY - cy) / window.innerHeight;
      setTilt({ x: Math.max(-12, Math.min(12, dy * 25)), y: Math.max(-15, Math.min(15, dx * 30)) });
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  return (
    <div ref={ref} className="relative animate-robot-float" style={{ width: size, height: size }}>
      {/* Orbiting rings */}
      <div className="absolute inset-0 rounded-full border border-primary/30 animate-spin-slow" />
      <div className="absolute inset-4 rounded-full border border-secondary/20 animate-spin-slow" style={{ animationDirection: "reverse", animationDuration: "30s" }} />
      {/* Glow */}
      <div className="absolute inset-8 rounded-full bg-primary/20 blur-3xl animate-glow-pulse" />

      {/* Robot body */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: "transform 0.15s ease-out",
        }}
      >
        <svg viewBox="0 0 200 220" className="w-3/4 h-3/4 drop-shadow-[0_0_20px_oklch(0.72_0.22_265/0.8)]">
          <defs>
            <linearGradient id="bodyGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="oklch(0.85 0.05 270)" />
              <stop offset="1" stopColor="oklch(0.45 0.08 270)" />
            </linearGradient>
            <linearGradient id="visorGrad" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="oklch(0.2 0.1 270)" />
              <stop offset="1" stopColor="oklch(0.3 0.15 305)" />
            </linearGradient>
            <radialGradient id="eyeGrad">
              <stop offset="0" stopColor="oklch(0.95 0.2 195)" />
              <stop offset="1" stopColor="oklch(0.6 0.25 265)" />
            </radialGradient>
          </defs>

          {/* Antenna */}
          <line x1="100" y1="20" x2="100" y2="40" stroke="oklch(0.6 0.1 270)" strokeWidth="2" />
          <circle cx="100" cy="18" r="5" fill="url(#eyeGrad)" className="animate-glow-pulse" />

          {/* Head */}
          <rect x="55" y="40" width="90" height="80" rx="22" fill="url(#bodyGrad)" stroke="oklch(0.55 0.15 280)" strokeWidth="1.5" />
          {/* Visor */}
          <rect x="65" y="58" width="70" height="38" rx="14" fill="url(#visorGrad)" stroke="oklch(0.7 0.2 265)" strokeWidth="1" />

          {/* Eyes */}
          <g className="animate-eye-blink" style={{ transformOrigin: "82px 77px" }}>
            <circle cx="82" cy="77" r="6" fill="url(#eyeGrad)" />
          </g>
          <g className="animate-eye-blink" style={{ transformOrigin: "118px 77px" }}>
            <circle cx="118" cy="77" r="6" fill="url(#eyeGrad)" />
          </g>

          {/* Mouth */}
          <g style={{ transformOrigin: "100px 108px", transformBox: "fill-box" }} className={speaking ? "animate-speak" : ""}>
            <rect x="86" y="104" width="28" height="8" rx="3" fill="oklch(0.78 0.18 195)" opacity="0.9" />
          </g>

          {/* Neck */}
          <rect x="88" y="120" width="24" height="10" fill="oklch(0.4 0.05 270)" />

          {/* Body */}
          <rect x="45" y="130" width="110" height="70" rx="18" fill="url(#bodyGrad)" stroke="oklch(0.55 0.15 280)" strokeWidth="1.5" />
          <circle cx="100" cy="165" r="14" fill="url(#visorGrad)" stroke="oklch(0.72 0.22 265)" strokeWidth="1.5" />
          <circle cx="100" cy="165" r="6" fill="oklch(0.85 0.18 195)" className="animate-glow-pulse" />

          {/* Shoulder lights */}
          <circle cx="55" cy="145" r="3" fill="oklch(0.78 0.18 195)" />
          <circle cx="145" cy="145" r="3" fill="oklch(0.65 0.25 305)" />
          <circle cx="55" cy="185" r="3" fill="oklch(0.65 0.25 305)" />
          <circle cx="145" cy="185" r="3" fill="oklch(0.78 0.18 195)" />
        </svg>
      </div>
    </div>
  );
}