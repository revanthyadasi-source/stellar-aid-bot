import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Particles } from "@/components/Particles";
import { AIRobot } from "@/components/AIRobot";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";

const searchSchema = z.object({ mode: z.enum(["login", "register"]).catch("login") });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in — Student AI Advisor" }] }),
  component: Auth,
});

function Auth() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: "", password: "", fullName: "", rollNumber: "", branch: "CSE", semester: "2-1",
  });

  useEffect(() => { if (user) navigate({ to: "/dashboard" }); }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: form.fullName,
              roll_number: form.rollNumber,
              branch: form.branch,
              semester: form.semester,
            },
          },
        });
        if (error) throw error;
        toast.success("Account created! Redirecting…");
        navigate({ to: "/profile-setup" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error;
        toast.success("Welcome back!");
        navigate({ to: "/dashboard" });
      }
    } catch (e: any) {
      toast.error(e.message || "Auth failed");
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <div className="relative min-h-screen grid-bg flex items-center justify-center px-4 py-10">
      <Particles count={20} />
      <Link to="/" className="absolute top-5 left-5 text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
        <ArrowLeft className="w-4 h-4" /> Home
      </Link>

      <div className="relative z-10 w-full max-w-5xl grid md:grid-cols-2 gap-8 items-center">
        <div className="hidden md:flex justify-center">
          <AIRobot size={360} />
        </div>

        <div className="glass-strong rounded-3xl p-7 md:p-9 shadow-2xl">
          <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: "Orbitron, sans-serif" }}>
            {isRegister ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {isRegister ? "Join the future of learning." : "Sign in to continue your journey."}
          </p>

          <form onSubmit={submit} className="space-y-3">
            {isRegister && (
              <>
                <Field label="Full Name">
                  <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Roll Number">
                    <Input required value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
                  </Field>
                  <Field label="Branch">
                    <Input required value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
                  </Field>
                </div>
                <Field label="Semester">
                  <Input required value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} placeholder="e.g. 2-1" />
                </Field>
              </>
            )}
            <Field label="Email">
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Password">
              <Input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>

            <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-primary to-secondary text-primary-foreground hover:opacity-90 neon-glow mt-3 py-6">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isRegister ? "Create Account" : "Sign In"}
            </Button>
          </form>

          <p className="text-sm text-center text-muted-foreground mt-5">
            {isRegister ? "Already have an account? " : "New here? "}
            <Link to="/auth" search={{ mode: isRegister ? "login" : "register" }} className="text-accent hover:underline">
              {isRegister ? "Sign in" : "Create one"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}