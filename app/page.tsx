import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Zap, BarChart3, Target } from "lucide-react";

const FEATURES = [
  { icon: Zap, title: "Auto intake", desc: "iPhone Shortcut sends transactions the moment they happen." },
  { icon: BarChart3, title: "Smart insights", desc: "Monthly spending breakdown, trends, and category totals." },
  { icon: Target, title: "Budget alerts", desc: "Set limits per category and get alerted before you overspend." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Ambient glow */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[820px] rounded-full blur-3xl opacity-30 gradient-brand" />

      <header className="relative flex items-center justify-between px-6 h-16 border-b border-border/60 backdrop-blur-sm">
        <span className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg gradient-brand text-white text-sm font-bold shadow-glow">ح</span>
          <span className="font-semibold text-foreground text-lg tracking-tight">Haser</span>
        </span>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Sign in</Button>
          </Link>
          <Link href="/signup">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">Get started</Button>
          </Link>
        </div>
      </header>

      <main className="relative flex-1 flex flex-col items-center justify-center text-center px-4 py-24 space-y-10">
        <div className="space-y-5 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> Automatic expense tracking
          </span>
          <h1 className="text-4xl md:text-6xl font-semibold text-foreground leading-[1.05] tracking-tight">
            Your bank transactions,<br />
            <span className="text-gradient-brand">automatically tracked.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Haser receives transactions from your phone automatically and turns them into clear spending insights — no manual entry, ever.
          </p>
        </div>

        <Link href="/signup">
          <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 h-11 shadow-glow">
            Start tracking free
          </Button>
        </Link>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl w-full pt-10">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border bg-card/80 backdrop-blur p-6 text-left space-y-3 shadow-soft hover:shadow-card transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <p className="font-semibold text-foreground text-sm">{title}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
