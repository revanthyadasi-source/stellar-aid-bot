import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Aira } from "@/components/Aira";
import { AiraVoiceControls } from "@/components/AiraVoiceControls";
import { Particles } from "@/components/Particles";
import { Button } from "@/components/ui/button";
import { greetingForNow, speak, stopSpeaking } from "@/lib/tts";
import { useAuth } from "@/lib/auth-context";
import { Sparkles, Brain, Rocket, BookOpen, Mic, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Student AI Advisor — Your Futuristic Learning Assistant" },
      { name: "description", content: "Voice-powered AI study coach for CSE students. Personalized plans, performance analysis, smart timetables." },
      { property: "og:title", content: "Student AI Advisor" },
      { property: "og:description", content: "Voice-powered AI study coach for CSE students." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSpeaking(true);
      const ok = speak(greetingForNow(), () => setSpeaking(false));
      if (!ok) setTimeout(() => setSpeaking(false), 5000);
    }, 900);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden grid-bg">
      <Particles count={28} />

      {/* Nav */}
      <header className="relative z-20 flex items-center justify-between p-5 md:p-8">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center neon-glow">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg" style={{ fontFamily: "Orbitron, sans-serif" }}>
            STUDENT<span className="neon-text">.AI</span>
          </span>
        </div>
        <nav className="flex items-center gap-2 md:gap-3">
          {user ? (
            <Button asChild className="bg-gradient-to-r from-primary to-secondary text-primary-foreground hover:opacity-90">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="text-foreground hover:bg-white/5">
                <Link to="/auth" search={{ mode: "login" }}>Login</Link>
              </Button>
              <Button asChild variant="outline" className="glass border-primary/40 hover:bg-primary/10">
                <Link to="/auth" search={{ mode: "register" }}>Register</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-6 md:px-12 pt-6 pb-16 grid md:grid-cols-2 gap-8 items-center max-w-7xl mx-auto">
        <div className="space-y-6 order-2 md:order-1">
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span className="text-muted-foreground">AI-Powered • Voice-Enabled • Personalized</span>
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black leading-[1.05]" style={{ fontFamily: "Orbitron, sans-serif" }}>
            Your <span className="neon-text">AI Mentor</span> for Academic Mastery.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-xl">
            Meet your personal study companion — built for 2nd year CSE students. Smart timetables, voice chat, performance insights and exam-ready plans, generated in seconds.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => navigate({ to: user ? "/dashboard" : "/auth", search: user ? undefined : { mode: "register" } })}
              className="bg-gradient-to-r from-primary to-secondary text-primary-foreground hover:opacity-90 neon-glow text-base px-7 py-6"
            >
              <Rocket className="w-5 h-5 mr-2" /> Get Started
            </Button>
            <Button asChild size="lg" variant="outline" className="glass border-accent/40 hover:bg-accent/10 text-base px-7 py-6">
              <Link to="/auth" search={{ mode: "login" }}>I have an account</Link>
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-6 max-w-md">
            {[
              { icon: BookOpen, label: "Smart Plans" },
              { icon: BarChart3, label: "Analytics" },
              { icon: Mic, label: "Voice Chat" },
            ].map(({ icon: I, label }) => (
              <div key={label} className="glass rounded-xl p-3 text-center">
                <I className="w-5 h-5 mx-auto mb-1 text-accent" />
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="order-1 md:order-2 flex flex-col items-center gap-3">
          <Aira speaking={speaking} size={360} wave mood={speaking ? "neutral" : "smile"} />
          <AiraVoiceControls onSpeakingChange={setSpeaking} />
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 md:px-12 pb-20 max-w-7xl mx-auto">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { t: "Performance Analyzer", d: "Real-time scores for confidence, readiness and improvement." },
            { t: "Smart Timetable", d: "Auto-generated study schedules tailored to your hours." },
            { t: "Voice Assistant", d: "Talk to your AI advisor. It listens, learns and replies." },
            { t: "Weak Subject Coach", d: "Targeted strategy, topics and revision per subject." },
          ].map((f) => (
            <div key={f.t} className="glass rounded-2xl p-5 hover:bg-primary/10 transition">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/40 to-secondary/40 mb-3" />
              <h3 className="font-semibold mb-1">{f.t}</h3>
              <p className="text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 text-center py-8 text-sm text-muted-foreground border-t border-border/30">
        Built by <span className="neon-text font-semibold">Revanth</span> 🚀
      </footer>
    </div>
  );
}
