import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SYSTEM = `You are Student AI Advisor — a futuristic, encouraging academic coach for 2nd year CSE (Computer Science) students.
Supported subjects: Discrete Mathematics, Business Economics and Financial Analysis, Operating Systems, Database Management Systems, Software Engineering.
You help with: study plans, timetables, weak-subject strategies, revision checklists, exam prep tips, motivation.
Be concise, structured (use markdown bullets/headings), warm and motivating. Reference subject specifics when relevant.`;

const Msg = z.object({ role: z.enum(["user", "assistant", "system"]), content: z.string().min(1).max(4000) });

export const chatWithAI = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { messages: { role: "user" | "assistant" | "system"; content: string }[]; context?: string }) =>
    z.object({
      messages: z.array(Msg).min(1).max(50),
      context: z.string().max(2000).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) return { content: "AI is not configured yet. Please add the Lovable AI key.", error: true };

    const systemContent = data.context ? `${SYSTEM}\n\nStudent profile:\n${data.context}` : SYSTEM;

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [{ role: "system", content: systemContent }, ...data.messages],
        }),
      });
      if (!res.ok) {
        if (res.status === 429) return { content: "Whoa — too many requests right now. Try again in a moment.", error: true };
        if (res.status === 402) return { content: "AI credits exhausted. Please top up your workspace.", error: true };
        const t = await res.text();
        console.error("AI gateway error", res.status, t);
        return { content: "AI service hiccup. Please retry.", error: true };
      }
      const json = await res.json();
      const content: string = json.choices?.[0]?.message?.content ?? "";
      return { content, error: false };
    } catch (e) {
      console.error(e);
      return { content: "Network error reaching AI.", error: true };
    }
  });