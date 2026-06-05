import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { chatWithAI } from "@/lib/ai-chat.functions";
import { DashboardNav } from "@/components/DashboardNav";
import { Particles } from "@/components/Particles";
import { Aira } from "@/components/Aira";
import { AiraVoiceControls } from "@/components/AiraVoiceControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { speak, stopSpeaking } from "@/lib/tts";
import { Mic, MicOff, Send, Volume2, VolumeX, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/chat")({
  head: () => ({ meta: [{ title: "AI Chat — Student AI Advisor" }] }),
  component: Chat,
});

interface Msg { role: "user" | "assistant"; content: string }

const SUGGESTIONS = [
  "Create a 7-day DBMS plan",
  "How do I prepare for Operating Systems?",
  "Important topics in Discrete Mathematics",
  "Generate a timetable for Mid Exams",
];

function Chat() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const askAI = useServerFn(chatWithAI);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingOn, setSpeakingOn] = useState(true);
  const [robotSpeaking, setRobotSpeaking] = useState(false);
  const [ctx, setCtx] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<any>(null);

  useEffect(() => {
    if (!authLoading && !user) { navigate({ to: "/auth", search: { mode: "login" } }); return; }
    if (!user) return;
    (async () => {
      const { data: s } = await supabase.from("student_setup").select("*").eq("user_id", user.id).maybeSingle();
      const { data: p } = await supabase.from("profiles").select("full_name, branch, semester").eq("id", user.id).maybeSingle();
      if (s) setCtx(`Name: ${p?.full_name}; Branch: ${p?.branch}; Semester: ${p?.semester}; Exam: ${s.exam_type}; Hours/day: ${s.study_hours}; Weak: ${(s.weak_subjects||[]).join(", ")}; Target: ${s.target_gpa}; Prep level: ${s.preparation_level}`);
      const { data: m } = await supabase.from("chat_messages").select("role,content").eq("user_id", user.id).order("created_at").limit(40);
      if (m && m.length) setMessages(m as Msg[]);
      else setMessages([{ role: "assistant", content: "Hi! I'm your AI study advisor. Ask me to build a plan, explain a topic, or generate a timetable." }]);
    })();
  }, [user, authLoading, navigate]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, sending]);

  const send = async (text: string) => {
    if (!text.trim() || sending) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setSending(true);
    await supabase.from("chat_messages").insert({ user_id: user!.id, role: "user", content: userMsg.content });
    try {
      const res = await askAI({ data: { messages: next, context: ctx } });
      const reply: Msg = { role: "assistant", content: res.content || "…" };
      setMessages((m) => [...m, reply]);
      await supabase.from("chat_messages").insert({ user_id: user!.id, role: "assistant", content: reply.content });
      if (speakingOn && !res.error) {
        setRobotSpeaking(true);
        speak(reply.content.replace(/[*_#`>]/g, "").slice(0, 600), () => setRobotSpeaking(false));
      }
    } catch (e: any) {
      toast.error(e.message || "AI error");
    } finally {
      setSending(false);
    }
  };

  const toggleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error("Voice input not supported in this browser"); return; }
    if (listening) { recogRef.current?.stop(); setListening(false); return; }
    const recog = new SR();
    recog.lang = "en-US"; recog.interimResults = false; recog.continuous = false;
    recog.onresult = (e: any) => { const t = e.results[0][0].transcript; setInput(t); send(t); };
    recog.onend = () => setListening(false);
    recog.onerror = () => setListening(false);
    recog.start();
    recogRef.current = recog;
    setListening(true);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen grid-bg flex flex-col">
      <Particles count={12} />
      <DashboardNav />

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-8 py-6 grid lg:grid-cols-[1fr_280px] gap-6">
        <div className="flex flex-col glass-strong rounded-3xl overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 min-h-[60vh] max-h-[70vh]">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-gradient-to-br from-primary to-secondary text-primary-foreground" : "glass border border-accent/20"}`}>
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="glass rounded-2xl px-4 py-3 text-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Thinking…
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border/30 p-3 md:p-4 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="text-xs glass rounded-full px-3 py-1 hover:bg-primary/15 transition">
                  {s}
                </button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
              <Button type="button" size="icon" variant="ghost" onClick={() => setSpeakingOn((v) => { stopSpeaking(); return !v; })}>
                {speakingOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              <Button type="button" size="icon" onClick={toggleMic} className={listening ? "bg-destructive" : "bg-accent text-accent-foreground"}>
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything — plans, topics, motivation…" className="flex-1" />
              <Button type="submit" disabled={sending || !input.trim()} className="bg-gradient-to-r from-primary to-secondary text-primary-foreground">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>

        <aside className="hidden lg:flex flex-col items-center glass-strong rounded-3xl p-5">
          <Aira speaking={robotSpeaking} size={200} mood={sending ? "thinking" : robotSpeaking ? "neutral" : "listening"} />
          <p className="text-sm font-semibold mt-3 neon-text" style={{ fontFamily: "Orbitron, sans-serif" }}>AIRA</p>
          <p className="text-xs text-muted-foreground mt-1 text-center">Your AI mentor is listening, learning and ready 24/7.</p>
          <div className="mt-3"><AiraVoiceControls onSpeakingChange={setRobotSpeaking} greetText="I'm listening. Ask me anything about your studies." /></div>
        </aside>
      </div>
    </div>
  );
}