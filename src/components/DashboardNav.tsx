import { Link, useNavigate } from "@tanstack/react-router";
import { Brain, LayoutDashboard, MessageSquare, Calendar, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export function DashboardNav() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-30 glass-strong border-b border-border/40">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center neon-glow">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-bold" style={{ fontFamily: "Orbitron, sans-serif" }}>
            STUDENT<span className="neon-text">.AI</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 md:gap-2">
          <NavLink to="/dashboard" icon={LayoutDashboard} label="Home" />
          <NavLink to="/chat" icon={MessageSquare} label="Chat" />
          <NavLink to="/timetable" icon={Calendar} label="Timetable" />
          <Button size="sm" variant="ghost" onClick={async () => { await signOut(); navigate({ to: "/" }); }}>
            <LogOut className="w-4 h-4" />
          </Button>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ to, icon: Icon, label }: { to: string; icon: any; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm hover:bg-primary/10 transition" activeProps={{ className: "bg-primary/15 text-accent" }}>
      <Icon className="w-4 h-4" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}