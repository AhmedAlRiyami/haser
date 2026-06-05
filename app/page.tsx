import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Zap,
  BarChart3,
  Target,
  Shield,
  Smartphone,
  PieChart,
  Receipt,
  Wallet,
  TrendingUp,
  Lock,
  ArrowRight,
  ChevronRight,
  Star,
  CheckCircle2,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────
   Hero metric mock data — used in the animated dashboard preview
   ────────────────────────────────────────────────────────────── */
const SPENDING_BARS = [38, 52, 70, 45, 85, 62, 48, 74, 56, 90, 65, 42];
const CATEGORIES_MOCK = [
  { name: "Food", icon: "🍔", pct: 34, color: "#6366F1" },
  { name: "Transport", icon: "🚗", pct: 22, color: "#34D399" },
  { name: "Shopping", icon: "🛍️", pct: 18, color: "#FBBF24" },
  { name: "Bills", icon: "📄", pct: 16, color: "#F87171" },
  { name: "Other", icon: "📦", pct: 10, color: "#64748B" },
];

const FEATURES = [
  {
    icon: Zap,
    title: "Automatic intake",
    desc: "Transactions flow in the moment your bank sends an SMS. Zero manual entry.",
  },
  {
    icon: PieChart,
    title: "Category breakdown",
    desc: "See exactly where your money goes with beautiful visual breakdowns.",
  },
  {
    icon: Target,
    title: "Smart budgets",
    desc: "Set monthly limits per category and get alerts before you overspend.",
  },
  {
    icon: Smartphone,
    title: "Works from your phone",
    desc: "iPhone Shortcut automation sends transactions instantly — no app download needed.",
  },
  {
    icon: BarChart3,
    title: "Spending trends",
    desc: "Daily, weekly, and monthly views show how your habits change over time.",
  },
  {
    icon: Shield,
    title: "Privacy first",
    desc: "Your data stays yours. Row-level security. No third-party bank logins.",
  },
];

const UPCOMING_FEATURES = [
  {
    icon: Receipt,
    title: "Invoice tracking",
    desc: "Attach receipts and invoices to transactions. OCR extracts totals automatically.",
    tag: "Coming soon",
  },
  {
    icon: Wallet,
    title: "Savings goals",
    desc: "Set saving targets and track progress. Visual milestones keep you motivated.",
    tag: "In development",
  },
  {
    icon: TrendingUp,
    title: "Warranty tracker",
    desc: "Store warranty dates with purchases. Get reminded before they expire.",
    tag: "Planned",
  },
];

const TESTIMONIALS = [
  {
    name: "Sara M.",
    role: "Freelancer",
    text: "I used to lose track of subscriptions and small purchases. Haser catches everything automatically — I haven't missed a transaction since I started.",
    rating: 5,
  },
  {
    name: "Omar K.",
    role: "Business owner",
    text: "The budget alerts saved me this month. I was 80% through my food budget and didn't even realize it until Haser told me.",
    rating: 5,
  },
  {
    name: "Layla A.",
    role: "Student",
    text: "Simple, clean, and actually useful. I love how it just works with my bank SMS. Setup took two minutes.",
    rating: 5,
  },
];

const TRUST_SIGNALS = [
  { icon: Lock, label: "End-to-end encrypted" },
  { icon: Shield, label: "SOC 2 infrastructure" },
  { icon: CheckCircle2, label: "No bank login required" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ═══════════ NAV ═══════════ */}
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white text-sm font-bold shadow-glow">
              ح
            </span>
            <span className="text-lg font-semibold tracking-tight">Haser</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#upcoming" className="hover:text-foreground transition-colors">Upcoming</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Reviews</a>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground hidden sm:inline-flex">
                Sign in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ═══════════ HERO ═══════════ */}
      <section className="relative isolate overflow-hidden">
        {/* Ambient glows */}
        <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[600px] w-[900px] rounded-full blur-[120px] opacity-20 gradient-brand" />
        <div aria-hidden className="pointer-events-none absolute top-60 -right-40 h-[400px] w-[400px] rounded-full blur-[100px] opacity-10 bg-primary" />

        <div className="mx-auto max-w-6xl px-5 pt-20 pb-24 md:pt-32 md:pb-36">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left — copy */}
            <div className="space-y-8 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                </span>
                Automatic expense tracking
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight">
                Every transaction,
                <br />
                <span className="text-gradient-brand">instantly tracked.</span>
              </h1>

              <p className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Haser captures your bank transactions the moment they happen and turns them into clear spending insights — no manual entry, ever.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
                <Link href="/signup">
                  <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 text-base shadow-glow group">
                    Start tracking free
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="ghost" size="lg" className="h-12 text-muted-foreground hover:text-foreground">
                    See how it works
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </a>
              </div>

              {/* Social proof micro-stat */}
              <div className="flex items-center gap-6 justify-center lg:justify-start pt-2">
                <div className="text-center lg:text-left">
                  <p className="text-2xl font-bold font-mono tracking-tight">2K+</p>
                  <p className="text-xs text-muted-foreground">Transactions tracked</p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div className="text-center lg:text-left">
                  <p className="text-2xl font-bold font-mono tracking-tight">100%</p>
                  <p className="text-xs text-muted-foreground">Automatic</p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div className="text-center lg:text-left">
                  <p className="text-2xl font-bold font-mono tracking-tight">Free</p>
                  <p className="text-xs text-muted-foreground">To get started</p>
                </div>
              </div>
            </div>

            {/* Right — dashboard preview */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              {/* Outer glow ring */}
              <div aria-hidden className="absolute -inset-3 rounded-3xl bg-gradient-to-br from-primary/20 via-transparent to-primary/10 blur-2xl opacity-60" />

              <div className="relative rounded-2xl border border-border/60 bg-card/90 backdrop-blur-sm shadow-elevated overflow-hidden">
                {/* Mock header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
                  <div>
                    <p className="text-xs text-muted-foreground">Total spent this month</p>
                    <p className="text-2xl font-bold font-mono tracking-tight mt-0.5">OMR 1,247.500</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <TrendingUp className="h-5 w-5 rotate-180" />
                  </div>
                </div>

                {/* Mini bar chart */}
                <div className="px-5 py-4 border-b border-border/40">
                  <p className="text-xs text-muted-foreground mb-3">Daily spending</p>
                  <div className="flex items-end gap-1.5 h-16">
                    {SPENDING_BARS.map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-sm bg-primary/80 transition-all"
                        style={{ height: `${h}%`, opacity: 0.5 + (h / 200) }}
                      />
                    ))}
                  </div>
                </div>

                {/* Category pills */}
                <div className="px-5 py-4">
                  <p className="text-xs text-muted-foreground mb-3">Categories</p>
                  <div className="space-y-2.5">
                    {CATEGORIES_MOCK.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-3">
                        <span className="text-base">{cat.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-medium text-foreground">{cat.name}</span>
                            <span className="text-muted-foreground">{cat.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ FEATURES ═══════════ */}
      <section id="features" className="relative border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Features</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Everything you need to{" "}
              <span className="text-gradient-brand">understand your spending</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              Built for people who want clarity over their finances without the friction of manual tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group relative rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-6 space-y-4 transition-all duration-300 hover:border-primary/30 hover:shadow-glow/20 hover:-translate-y-0.5"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <section className="relative border-t border-border/40 bg-card/30">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">How it works</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Three steps. <span className="text-gradient-brand">Two minutes.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {[
              {
                step: "01",
                title: "Create your account",
                desc: "Sign up in seconds with email or Google. Get your personal API key.",
              },
              {
                step: "02",
                title: "Set up automation",
                desc: "Use the iPhone Shortcut to forward bank SMS transactions automatically.",
              },
              {
                step: "03",
                title: "Watch insights flow",
                desc: "Transactions appear instantly. Budgets, categories, and trends — all automatic.",
              },
            ].map(({ step, title, desc }, i) => (
              <div key={step} className="relative text-center md:text-left">
                {/* Connector line (desktop only) */}
                {i < 2 && (
                  <div aria-hidden className="hidden md:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-gradient-to-r from-border to-transparent" />
                )}
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card text-2xl font-bold font-mono text-primary mb-5">
                  {step}
                </div>
                <h3 className="font-semibold text-foreground text-lg mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto md:mx-0">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ UPCOMING FEATURES ═══════════ */}
      <section id="upcoming" className="relative border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Roadmap</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              What&apos;s <span className="text-gradient-brand">coming next</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              We&apos;re building more tools to give you complete control over your financial life.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {UPCOMING_FEATURES.map(({ icon: Icon, title, desc, tag }) => (
              <div
                key={title}
                className="relative rounded-2xl border border-dashed border-border/60 bg-card/40 backdrop-blur-sm p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-primary/80 border border-primary/20 rounded-full px-2.5 py-0.5">
                    {tag}
                  </span>
                </div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ TESTIMONIALS ═══════════ */}
      <section id="testimonials" className="relative border-t border-border/40 bg-card/30">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Testimonials</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Loved by people who{" "}
              <span className="text-gradient-brand">hate spreadsheets</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-border/50 bg-card/70 backdrop-blur-sm p-6 space-y-4"
              >
                {/* Stars */}
                <div className="flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                  ))}
                </div>
                <p className="text-sm text-foreground leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3 pt-2 border-t border-border/40">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ TRUST / SECURITY ═══════════ */}
      <section className="border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16">
            {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 text-muted-foreground">
                <Icon className="h-5 w-5 text-primary/70" />
                <span className="text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ FINAL CTA ═══════════ */}
      <section className="relative border-t border-border/40 overflow-hidden">
        {/* Background glow */}
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[500px] w-[700px] rounded-full blur-[120px] opacity-15 gradient-brand" />
        </div>

        <div className="relative mx-auto max-w-3xl px-5 py-24 md:py-36 text-center space-y-8">
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">
            Ready to see where your
            <br />
            <span className="text-gradient-brand">money actually goes?</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Join Haser and start tracking every transaction automatically.
            Free to use. Set up in two minutes. No bank login required.
          </p>
          <Link href="/signup">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 h-13 px-10 text-base shadow-glow group">
              Start tracking free
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg gradient-brand text-white text-xs font-bold">
              ح
            </span>
            <span className="text-sm font-medium tracking-tight">Haser</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Haser. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
