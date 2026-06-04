import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Particles } from "@/components/Particles";
import { AIRobot } from "@/components/AIRobot";
import { speak, stopSpeaking } from "@/lib/tts";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/profile-setup")({
  head: () => ({ meta: [{ title: "Profile Setup — Student AI Advisor" }] }),
  component: Setup,
});

const SUBJECTS = [
  "Discrete Mathematics",
  "Business Economics and Financial Analysis",
  "Operating Systems",
  "Database Management Systems",
  "Software Engineering",
];

const QUESTIONS = [
  { key: "examType", q: "Are you preparing for Mid Exams or Semester Exams?", type: "choice", opts: ["Mid Exams", "Semester Exams"] },
  { key: "studyHours", q: "How many study hours can you commit per day?", type: "number" },
  { key: "weakSubjects", q: "Which subjects feel difficult? (tap to toggle)", type: "multi", opts: SUBJECTS },
  { key: "targetGPA", q: "What is your target GPA or marks?", type: "text" },
  { key: "preparationLevel", q: "What is your current preparation level?", type: "choice", opts: ["Low", "Medium", "High"] },
] as const;

function Setup() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({ weakSubjects: [], studyHours: 4 });
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!authLoading && !user) navigate({ to: "/auth", search: { mode: "login" } }); }, [user, authLoading, navigate]);

  useEffect(() => {
    if (step < QUESTIONS.length) speak(QUESTIONS[step].q);
    return () => stopSpeaking();
  }, [step]);

  const cur = QUESTIONS[step];

  const next = async () => {
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      setSaving(true);
      try {
        const weak = answers.weakSubjects?.length ?? 0;
        const level = answers.preparationLevel ?? "Medium";
        const base = level === "High" ? 80 : level === "Medium" ? 60 : 40;
        const performance = Math.max(20, base - weak * 5);
        const { error } = await supabase.from("student_setup").upsert({
          user_id: user!.id,
          exam_type: answers.examType,
          study_hours: Number(answers.studyHours) || 4,
          weak_subjects: answers.weakSubjects ?? [],
          target_gpa: answers.targetGPA ?? "",
          preparation_level: level,
          performance_score: performance,
          improvement_score: Math.min(100, performance + 15),
          confidence_level: base,
          readiness: Math.max(30, performance - 5),
        });
        if (error) throw error;
        toast.success("Profile saved! Welcome to your dashboard.");
        navigate({ to: "/dashboard" });
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        setSaving(false);
      }
    }
  };

  if (authLoading || !user) return null;

  return (
    <div className="relative min-h-screen grid-bg flex flex-col items-center justify-center px-4 py-10">
      <Particles count={18} />

      <div className="mb-6 hidden md:block">
        <AIRobot speaking size={220} />
      </div>

      <div className="relative z-10 w-full max-w-xl glass-strong rounded-3xl p-7 md:p-10">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Step {step + 1} / {QUESTIONS.length}</span>
          <div className="flex gap-1">
            {QUESTIONS.map((_, i) => (
              <div key={i} className={`h-1 w-8 rounded-full ${i <= step ? "bg-gradient-to-r from-primary to-secondary" : "bg-muted"}`} />
            ))}
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: "Orbitron, sans-serif" }}>{cur.q}</h2>

        {cur.type === "choice" && (
          <div className="grid grid-cols-2 gap-3">
            {cur.opts!.map((o) => (
              <button key={o} type="button" onClick={() => setAnswers({ ...answers, [cur.key]: o })}
                className={`glass rounded-xl p-4 text-left transition hover:bg-primary/10 ${answers[cur.key] === o ? "border-primary bg-primary/15" : ""}`}>
                {o}
              </button>
            ))}
          </div>
        )}
        {cur.type === "multi" && (
          <div className="space-y-2">
            {cur.opts!.map((o) => {
              const active = answers.weakSubjects?.includes(o);
              return (
                <button key={o} type="button" onClick={() => {
                  const cur = answers.weakSubjects || [];
                  setAnswers({ ...answers, weakSubjects: active ? cur.filter((x: string) => x !== o) : [...cur, o] });
                }} className={`w-full glass rounded-xl p-3 text-left transition hover:bg-primary/10 ${active ? "border-primary bg-primary/15" : ""}`}>
                  {o}
                </button>
              );
            })}
          </div>
        )}
        {cur.type === "number" && (
          <div>
            <Input type="number" min={1} max={16} value={answers.studyHours} onChange={(e) => setAnswers({ ...answers, studyHours: e.target.value })} />
            <Label className="text-xs text-muted-foreground mt-2 block">hours per day</Label>
          </div>
        )}
        {cur.type === "text" && (
          <Input value={answers[cur.key] ?? ""} onChange={(e) => setAnswers({ ...answers, [cur.key]: e.target.value })} placeholder="e.g. 9.0 GPA or 85%" />
        )}

        <div className="flex justify-between mt-8">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          <Button onClick={next} disabled={saving} className="bg-gradient-to-r from-primary to-secondary text-primary-foreground hover:opacity-90 neon-glow px-8">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : step === QUESTIONS.length - 1 ? "Finish" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}