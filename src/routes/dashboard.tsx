import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { DashboardNav } from "@/components/DashboardNav";
import { Particles } from "@/components/Particles";
import { Aira } from "@/components/Aira";
import { AiraVoiceControls } from "@/components/AiraVoiceControls";
import { speak, stopSpeaking } from "@/lib/tts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Trophy, Flame, Target, Bot, BookOpen, TrendingUp, MessageSquare, Calendar, Sparkles } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Student AI Advisor" }] }),
  component: Dashboard,
});

const SUBJECTS = ["Discrete Mathematics", "BEFA", "Operating Systems", "DBMS", "Software Engineering"];

function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [setup, setSetup] = useState<any>(null);
  const [airaSpeaking, setAiraSpeaking] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) { navigate({ to: "/auth", search: { mode: "login" } }); return; }
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: s }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("student_setup").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      setProfile(p);
      setSetup(s);
      if (!s) navigate({ to: "/profile-setup" });
    })();
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!profile) return;
    const t = setTimeout(() => {
      setAiraSpeaking(true);
      const ok = speak(
        `Welcome back, ${profile.full_name?.split(" ")[0] || "Student"}. Here's your latest progress. Stay focused — you're doing great.`,
        () => setAiraSpeaking(false)
      );
      if (!ok) setTimeout(() => setAiraSpeaking(false), 4000);
    }, 700);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [profile]);

  if (!user || !setup) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center">
        <Particles count={15} />
        <div className="text-muted-foreground">Loading your AI dashboard…</div>
      </div>
    );
  }

  const weak: string[] = setup.weak_subjects || [];
  const strong = SUBJECTS.filter((s) => !weak.some((w) => w.includes(s.split(" ")[0])));
  const weekly = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => ({
    day: d, hours: Math.max(1, Math.round((setup.study_hours || 4) * (0.6 + ((i * 13) % 8) / 12))),
  }));
  const midDays = 12, semDays = 45;

  return (
    <div className="min-h-screen grid-bg">
      <Particles count={18} />
      <DashboardNav />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        {/* Hero */}
        <section className="glass-strong rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest text-accent mb-2">Welcome back</p>
            <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "Orbitron, sans-serif" }}>
              Hello, <span className="neon-text">{profile?.full_name || "Student"}</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              {profile?.branch || "CSE"} · Semester {profile?.semester || "—"} · {setup.study_hours}h/day · {setup.preparation_level} prep
            </p>
            <div className="flex gap-2 mt-4">
              <Button asChild className="bg-gradient-to-r from-primary to-secondary text-primary-foreground neon-glow">
                <Link to="/chat"><MessageSquare className="w-4 h-4 mr-1" />Ask AI</Link>
              </Button>
              <Button asChild variant="outline" className="glass border-accent/40">
                <Link to="/timetable"><Calendar className="w-4 h-4 mr-1" />Timetable</Link>
              </Button>
            </div>
          </div>
          <div className="hidden md:flex flex-col items-center gap-2">
            <Aira speaking={airaSpeaking} size={180} mood={airaSpeaking ? "neutral" : "smile"} wave />
            <AiraVoiceControls
              onSpeakingChange={setAiraSpeaking}
              greetText={`Welcome back, ${profile?.full_name?.split(" ")[0] || "Student"}. Here is your latest academic progress.`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
            <Countdown label="Mid Exam" days={midDays} color="from-secondary to-primary" />
            <Countdown label="Semester Exam" days={semDays} color="from-accent to-primary" />
          </div>
        </section>

        {/* Scores */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ScoreRing label="Performance" value={setup.performance_score} />
          <ScoreRing label="Improvement" value={setup.improvement_score} />
          <ScoreRing label="Confidence" value={setup.confidence_level} />
          <ScoreRing label="Readiness" value={setup.readiness} />
        </section>

        <section className="grid lg:grid-cols-3 gap-4">
          {/* Weekly */}
          <div className="glass-strong rounded-3xl p-6 lg:col-span-2">
            <h3 className="font-semibold mb-1 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-accent"/>Weekly Study Hours</h3>
            <p className="text-xs text-muted-foreground mb-4">Your consistency this week</p>
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={weekly}>
                  <defs>
                    <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.22 265)" />
                      <stop offset="100%" stopColor="oklch(0.65 0.25 305)" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="oklch(0.4 0.1 270 / 20%)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="oklch(0.7 0.03 260)" fontSize={11} />
                  <YAxis stroke="oklch(0.7 0.03 260)" fontSize={11} />
                  <Tooltip contentStyle={{ background: "oklch(0.18 0.05 270)", border: "1px solid oklch(0.5 0.15 270 / 40%)", borderRadius: 12 }} />
                  <Bar dataKey="hours" fill="url(#bg)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Streak & badges */}
          <div className="glass-strong rounded-3xl p-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Flame className="w-4 h-4 text-accent"/>Study Streak</h3>
            <div className="text-5xl font-black neon-text mb-1" style={{ fontFamily: "Orbitron, sans-serif" }}>7</div>
            <p className="text-xs text-muted-foreground mb-4">days in a row 🔥</p>
            <div className="space-y-2">
              {[
                { icon: "🏆", t: "Study Warrior" },
                { icon: "📚", t: "Revision Master" },
                { icon: "🎯", t: "Goal Achiever" },
                { icon: "🤖", t: "AI Learner" },
              ].map((b) => (
                <div key={b.t} className="flex items-center gap-3 p-2 rounded-lg bg-primary/5">
                  <span className="text-xl">{b.icon}</span>
                  <span className="text-sm">{b.t}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Subjects */}
        <section className="grid md:grid-cols-2 gap-4">
          <div className="glass-strong rounded-3xl p-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><BookOpen className="w-4 h-4 text-secondary"/>Weak Subjects</h3>
            {weak.length === 0 && <p className="text-sm text-muted-foreground">No weak subjects logged.</p>}
            <div className="space-y-3">
              {weak.map((w) => (
                <div key={w}>
                  <div className="flex justify-between text-sm mb-1"><span>{w}</span><span className="text-muted-foreground">High priority</span></div>
                  <Progress value={35} className="h-2" />
                </div>
              ))}
            </div>
          </div>
          <div className="glass-strong rounded-3xl p-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Trophy className="w-4 h-4 text-accent"/>Strong Subjects</h3>
            <div className="space-y-3">
              {strong.map((s) => (
                <div key={s}>
                  <div className="flex justify-between text-sm mb-1"><span>{s}</span><span className="text-muted-foreground">Solid</span></div>
                  <Progress value={82} className="h-2" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Insights */}
        <section className="glass-strong rounded-3xl p-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Bot className="w-4 h-4 text-accent"/>AI Insights</h3>
          <ul className="space-y-2 text-sm">
            <Insight text={`Focus 2 extra hours on ${weak[0] || "your weakest topic"} this week to lift readiness +12%.`} />
            <Insight text="Operating Systems benefits most from spaced revision — schedule 30-min review daily." />
            <Insight text={`At ${setup.study_hours}h/day, you're on track to hit ${setup.target_gpa || "your target"} if consistency holds.`} />
          </ul>
        </section>
      </main>

      <footer className="text-center py-8 text-sm text-muted-foreground">
        Built by <span className="neon-text font-semibold">Revanth</span> 🚀
      </footer>
    </div>
  );
}

function Countdown({ label, days, color }: { label: string; days: number; color: string }) {
  return (
    <div className={`rounded-2xl p-4 bg-gradient-to-br ${color} text-primary-foreground min-w-[140px]`}>
      <p className="text-xs uppercase opacity-80">{label}</p>
      <p className="text-3xl font-black" style={{ fontFamily: "Orbitron, sans-serif" }}>{days}</p>
      <p className="text-xs opacity-80">days left</p>
    </div>
  );
}

function ScoreRing({ label, value }: { label: string; value: number }) {
  const data = [{ name: label, value, fill: "url(#ringGrad)" }];
  return (
    <div className="glass-strong rounded-3xl p-4 flex flex-col items-center">
      <div className="h-32 w-32 relative">
        <ResponsiveContainer>
          <RadialBarChart innerRadius="70%" outerRadius="100%" data={data} startAngle={90} endAngle={-270}>
            <defs>
              <linearGradient id="ringGrad" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.72 0.22 265)" />
                <stop offset="100%" stopColor="oklch(0.78 0.18 195)" />
              </linearGradient>
            </defs>
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar background={{ fill: "oklch(0.25 0.05 270 / 50%)" }} dataKey="value" cornerRadius={20} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold neon-text" style={{ fontFamily: "Orbitron, sans-serif" }}>{value}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function Insight({ text }: { text: string }) {
  return (
    <li className="flex gap-3 p-3 rounded-xl bg-primary/5">
      <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
      <span>{text}</span>
    </li>
  );
}