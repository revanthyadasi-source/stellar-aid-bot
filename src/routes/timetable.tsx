import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { DashboardNav } from "@/components/DashboardNav";
import { Particles } from "@/components/Particles";
import { Button } from "@/components/ui/button";
import { RefreshCw, Calendar, Clock } from "lucide-react";
import { toast } from "sonner";
import { speak, stopSpeaking } from "@/lib/tts";

export const Route = createFileRoute("/timetable")({
  head: () => ({ meta: [{ title: "Smart Timetable — Student AI Advisor" }] }),
  component: Timetable,
});

const FULL_SUBJECTS = [
  "Database Management Systems",
  "Operating Systems",
  "Discrete Mathematics",
  "Software Engineering",
  "Business Economics & Financial Analysis",
];

interface Slot { time: string; subject: string; type: string }

function generate(hours: number, weak: string[]): Slot[] {
  const priorities = [
    ...weak,
    ...FULL_SUBJECTS.filter((s) => !weak.some((w) => w.includes(s.split(" ")[0]))),
  ];
  const baseTimes = [
    "05:00 - 06:00", "07:00 - 08:00", "12:00 - 13:00", "15:00 - 16:00",
    "17:00 - 18:30", "19:00 - 20:00", "20:30 - 21:30", "21:30 - 22:30",
  ];
  const slots: Slot[] = [];
  for (let i = 0; i < Math.max(2, Math.min(hours, 8)); i++) {
    const subj = priorities[i % priorities.length];
    slots.push({
      time: baseTimes[i],
      subject: subj,
      type: i === Math.max(2, Math.min(hours, 8)) - 1 ? "Revision" : i < weak.length ? "Deep Focus" : "Practice",
    });
  }
  return slots;
}

function Timetable() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [setup, setSetup] = useState<any>(null);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth", search: { mode: "login" } });
    if (!user) return;
    supabase.from("student_setup").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setSetup(data);
      const s = generate(data?.study_hours || 4, data?.weak_subjects || []);
      setSlots(data?.timetable && Array.isArray(data.timetable) ? (data.timetable as unknown as Slot[]) : s);
    });
    const t = setTimeout(() => speak("Your personalized study schedule is ready."), 600);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [user, authLoading, navigate]);

  const regenerate = async () => {
    const s = generate(setup?.study_hours || 4, setup?.weak_subjects || []);
    // shuffle a bit for variation
    const shuffled = [...s].sort(() => Math.random() - 0.5);
    setSlots(shuffled);
    await supabase.from("student_setup").update({ timetable: shuffled as any }).eq("user_id", user!.id);
    toast.success("Timetable regenerated");
  };

  if (!user) return null;

  return (
    <div className="min-h-screen grid-bg">
      <Particles count={15} />
      <DashboardNav />

      <main className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "Orbitron, sans-serif" }}>
              Smart <span className="neon-text">Timetable</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Personalized to your {setup?.study_hours || 4}h/day · weak subjects first.</p>
          </div>
          <Button onClick={regenerate} className="bg-gradient-to-r from-primary to-secondary text-primary-foreground neon-glow">
            <RefreshCw className="w-4 h-4 mr-2" /> Regenerate
          </Button>
        </div>

        <div className="glass-strong rounded-3xl p-4 md:p-6">
          <div className="space-y-3">
            {slots.map((s, i) => (
              <div key={i} className="glass rounded-2xl p-4 flex items-center gap-4 hover:bg-primary/10 transition">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center neon-glow shrink-0">
                  <Clock className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" /> {s.time}
                  </div>
                  <div className="font-semibold truncate">{s.subject}</div>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-accent/15 text-accent border border-accent/30">{s.type}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}