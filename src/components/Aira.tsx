import { useEffect, useRef, useState } from "react";
import airaImg from "@/assets/aira.png";

interface Props {
  speaking?: boolean;
  size?: number;
}

/**
 * Aira — futuristic anime-style AI mentor.
 * Idle animations: breathing, gentle head sway, eye-blink glow overlay.
 * Speaking: subtle bob + glow pulse.
 */
export function Aira({ speaking = false, size = 320 }: Props) {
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
      setTilt({
        x: Math.max(-6, Math.min(6, dy * 12)),
        y: Math.max(-8, Math.min(8, dx * 16)),
      });
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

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

      {/* Character */}
      <div
        className="absolute inset-0 flex items-end justify-center animate-head-sway"
        style={{
          transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: "transform 0.2s ease-out",
          transformOrigin: "50% 70%",
        }}
      >
        <div className={speaking ? "animate-speak-bob" : "animate-breathe"} style={{ width: "100%", height: "100%" }}>
          <img
            src={airaImg}
            alt="Aira AI mentor"
            className="w-full h-full object-contain drop-shadow-[0_0_30px_oklch(0.72_0.22_265/0.55)]"
            draggable={false}
          />
        </div>
      </div>

      {/* Blink overlay — subtle glow flash mimicking eye blink */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-cyan-300/0 animate-aira-blink"
        style={{
          top: `${size * 0.32}px`,
          width: size * 0.32,
          height: 6,
          background:
            "radial-gradient(ellipse, oklch(0.92 0.18 220 / 0.55), transparent 70%)",
        }}
      />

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