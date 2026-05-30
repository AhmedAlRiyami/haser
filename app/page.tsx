import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center justify-between px-6 h-14 border-b border-border">
        <span className="font-semibold text-foreground">Haser</span>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Sign in</Button>
          </Link>
          <Link href="/signup">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">Get started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24 space-y-8">
        <div className="space-y-4 max-w-xl">
          <h1 className="text-4xl md:text-5xl font-semibold text-foreground leading-tight tracking-tight">
            Your bank transactions,<br />
            <span className="text-primary">automatically tracked.</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Haser receives transactions from your phone automatically and turns them into clear spending insights — no manual entry, ever.
          </p>
        </div>

        <Link href="/signup">
          <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 px-8">
            Start tracking free
          </Button>
        </Link>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl w-full pt-8">
          {[
            { icon: "⚡", title: "Auto intake", desc: "iPhone Shortcut sends transactions the moment they happen." },
            { icon: "📊", title: "Smart insights", desc: "Monthly spending breakdown, trends, and category totals." },
            { icon: "🎯", title: "Budget alerts", desc: "Set limits per category and get alerted before you overspend." },
          ].map((f) => (
            <div key={f.title} className="rounded-lg border border-border bg-card p-5 text-left space-y-2">
              <div className="text-2xl">{f.icon}</div>
              <p className="font-medium text-foreground text-sm">{f.title}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
