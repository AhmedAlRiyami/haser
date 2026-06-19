"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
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
  Star,
  CheckCircle2,
} from "lucide-react";

/* ─── Scroll-triggered wrapper ─── */
function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "none";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const initial: Record<string, number> = { opacity: 0 };
  if (direction === "up") initial.y = 40;
  if (direction === "left") initial.x = -40;
  if (direction === "right") initial.x = 40;

  return (
    <motion.div
      ref={ref}
      initial={initial}
      animate={inView ? { opacity: 1, y: 0, x: 0 } : initial}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Staggered children container ─── */
function StaggerContainer({
  children,
  className = "",
  stagger = 0.1,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 28 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── A floating product card that drifts gently ─── */
function FloatCard({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay }}
        className="rounded-3xl border border-border bg-card shadow-elevated"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ─── Data ─── */
const SPENDING_BARS = [38, 52, 70, 45, 85, 62, 48, 74, 56, 90, 65, 42];
const CATEGORIES_MOCK = [
  { name: "Food", icon: "🍔", pct: 34, color: "#6366F1" },
  { name: "Transport", icon: "🚗", pct: 22, color: "#34D399" },
  { name: "Shopping", icon: "🛍️", pct: 18, color: "#FBBF24" },
];

const FEATURES = [
  { icon: Zap, title: "Automatic intake", desc: "Transactions flow in the moment your bank sends an SMS. Zero manual entry." },
  { icon: PieChart, title: "Category breakdown", desc: "See exactly where your money goes with beautiful visual breakdowns." },
  { icon: Target, title: "Smart budgets", desc: "Set monthly limits per category and get alerts before you overspend." },
  { icon: Smartphone, title: "Works from your phone", desc: "An iPhone Shortcut sends transactions instantly — no app download needed." },
  { icon: BarChart3, title: "Spending trends", desc: "Daily, weekly, and monthly views show how your habits change over time." },
  { icon: Shield, title: "Privacy first", desc: "Your data stays yours. Row-level security. No third-party bank logins." },
];

const UPCOMING_FEATURES = [
  { icon: Receipt, title: "Invoice tracking", desc: "Attach receipts to transactions. OCR extracts totals automatically.", tag: "Coming soon" },
  { icon: Wallet, title: "Savings goals", desc: "Set saving targets and track progress with visual milestones.", tag: "In development" },
  { icon: TrendingUp, title: "Warranty tracker", desc: "Store warranty dates with purchases. Get reminded before they expire.", tag: "Planned" },
];

const TESTIMONIALS = [
  { name: "Sara M.", role: "Freelancer", text: "I used to lose track of subscriptions and small purchases. Haser catches everything automatically — I haven't missed a transaction since.", rating: 5 },
  { name: "Omar K.", role: "Business owner", text: "The budget alerts saved me this month. I was 80% through my food budget and didn't even realize it until Haser told me.", rating: 5 },
  { name: "Layla A.", role: "Student", text: "Simple, clean, and actually useful. I love how it just works with my bank SMS. Setup took two minutes.", rating: 5 },
];

const TRUST_SIGNALS = [
  { icon: Lock, label: "End-to-end encrypted" },
  { icon: Shield, label: "Row-level security" },
  { icon: CheckCircle2, label: "No bank login required" },
];

const STEPS = [
  { step: "01", title: "Create your account", desc: "Sign up in seconds with email or Google. Get your personal API key." },
  { step: "02", title: "Set up automation", desc: "Use the iPhone Shortcut to forward bank SMS transactions automatically." },
  { step: "03", title: "Watch insights flow", desc: "Transactions appear instantly. Budgets, categories, and trends — all automatic." },
];

/* ─── Reusable bits ─── */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary mb-4">{children}</p>
  );
}

function MiniBars() {
  return (
    <div className="flex items-end gap-1 h-14">
      {SPENDING_BARS.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-[3px] bg-primary/80"
          style={{ height: `${h}%`, opacity: 0.45 + h / 220 }}
        />
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ═══════════ NAV ═══════════ */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand text-white text-sm font-bold shadow-glow">ح</span>
            <span className="text-lg font-semibold tracking-tight">Haser</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#upcoming" className="hover:text-foreground transition-colors">Roadmap</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Reviews</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="hidden sm:inline-flex text-sm text-muted-foreground hover:text-foreground px-3 py-2 transition-colors">
              Sign in
            </Link>
            <Link href="/signup">
              <Button size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ═══════════ HERO ═══════════ */}
      <section className="relative isolate overflow-hidden">
        {/* Soft dawn glow — hero only */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-10%] -translate-x-1/2 h-[520px] w-[820px] rounded-full blur-[130px] opacity-20 gradient-brand" />

        <div className="relative mx-auto max-w-7xl px-5 pt-20 pb-24 lg:pt-28 lg:pb-40">
          {/* Centered hero copy */}
          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              Automatic expense tracking
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="mt-7 font-serif font-normal text-5xl sm:text-6xl lg:text-7xl leading-[1.04] tracking-[-0.02em]"
            >
              Every transaction,
              <br />
              <span className="text-gradient-brand">instantly tracked.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground leading-relaxed"
            >
              Haser captures your bank transactions the moment they happen and turns them into clear spending insights — no manual entry, ever.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-9 flex items-center justify-center gap-5"
            >
              <Link href="/signup">
                <Button size="lg" className="group rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-7 text-base shadow-glow">
                  Start tracking free
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <a href="#how" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
                See how it works
              </a>
            </motion.div>
          </div>

          {/* Floating product cards — orbit the headline on large screens */}
          <FloatCard delay={0.5} className="hidden lg:block absolute left-0 top-[22%] w-60">
            <div className="p-5">
              <p className="text-xs text-muted-foreground">This month</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight">OMR 1,247.500</p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-success">
                <TrendingUp className="h-3.5 w-3.5 rotate-180" /> 12% vs last month
              </span>
            </div>
          </FloatCard>

          <FloatCard delay={0.75} className="hidden lg:block absolute left-[3%] bottom-[6%] w-60">
            <div className="p-5 space-y-3">
              <p className="text-xs text-muted-foreground">Top categories</p>
              {CATEGORIES_MOCK.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{cat.icon} {cat.name}</span>
                    <span className="text-muted-foreground">{cat.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${cat.pct}%`, backgroundColor: cat.color }} />
                  </div>
                </div>
              ))}
            </div>
          </FloatCard>

          <FloatCard delay={0.65} className="hidden lg:block absolute right-0 top-[16%] w-64">
            <div className="p-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                <CheckCircle2 className="h-4 w-4" /> Auto-added from SMS
              </span>
              <p className="mt-3 text-sm font-medium text-foreground">TAJ HYPERMARKET</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="font-mono text-xs text-muted-foreground">****0018</span>
                <span className="font-mono text-sm font-semibold">OMR 5.915</span>
              </div>
            </div>
          </FloatCard>

          <FloatCard delay={0.9} className="hidden lg:block absolute right-[3%] bottom-[10%] w-60">
            <div className="p-5">
              <p className="text-xs text-muted-foreground mb-3">Daily spending</p>
              <MiniBars />
            </div>
          </FloatCard>

          {/* Mobile / tablet — one preview card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="lg:hidden mx-auto mt-14 w-full max-w-md rounded-3xl border border-border bg-card shadow-elevated"
          >
            <div className="flex items-center justify-between p-5 border-b border-border/60">
              <div>
                <p className="text-xs text-muted-foreground">Total spent this month</p>
                <p className="mt-0.5 font-mono text-2xl font-semibold tracking-tight">OMR 1,247.500</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                <TrendingUp className="h-3.5 w-3.5 rotate-180" /> 12%
              </span>
            </div>
            <div className="p-5 border-b border-border/60">
              <p className="text-xs text-muted-foreground mb-3">Daily spending</p>
              <MiniBars />
            </div>
            <div className="p-5 space-y-3">
              {CATEGORIES_MOCK.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{cat.icon} {cat.name}</span>
                    <span className="text-muted-foreground">{cat.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${cat.pct}%`, backgroundColor: cat.color }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════ FEATURES ═══════════ */}
      <section id="features" className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <SectionLabel>Features</SectionLabel>
            <h2 className="font-serif font-normal text-4xl md:text-5xl leading-[1.08] tracking-[-0.02em]">
              Everything you need to understand your spending
            </h2>
            <p className="mt-5 text-muted-foreground text-lg leading-relaxed">
              Built for people who want clarity over their finances without the friction of manual tracking.
            </p>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" stagger={0.1}>
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <StaggerItem key={title}>
                <div className="group h-full rounded-3xl border border-border bg-card p-6 shadow-soft transition-all duration-300 hover:shadow-elevated hover:-translate-y-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-semibold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <section id="how" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <SectionLabel>How it works</SectionLabel>
            <h2 className="font-serif font-normal text-4xl md:text-5xl leading-[1.08] tracking-[-0.02em]">
              Three steps. Two minutes.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
            {STEPS.map(({ step, title, desc }, i) => (
              <Reveal key={step} delay={i * 0.15}>
                <div className="relative text-center md:text-left">
                  {i < 2 && (
                    <div aria-hidden className="hidden md:block absolute top-8 left-[calc(50%+44px)] w-[calc(100%-88px)] h-px bg-gradient-to-r from-border to-transparent" />
                  )}
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-border bg-card text-2xl font-mono text-primary shadow-soft">
                    {step}
                  </div>
                  <h3 className="mt-5 font-semibold text-foreground text-lg">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto md:mx-0">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ UPCOMING ═══════════ */}
      <section id="upcoming" className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <SectionLabel>Roadmap</SectionLabel>
            <h2 className="font-serif font-normal text-4xl md:text-5xl leading-[1.08] tracking-[-0.02em]">
              What&apos;s coming next
            </h2>
            <p className="mt-5 text-muted-foreground text-lg leading-relaxed">
              We&apos;re building more tools to give you complete control over your financial life.
            </p>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" stagger={0.12}>
            {UPCOMING_FEATURES.map(({ icon: Icon, title, desc, tag }) => (
              <StaggerItem key={title}>
                <div className="h-full rounded-3xl border border-dashed border-border bg-card/60 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-primary/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary/80">
                      {tag}
                    </span>
                  </div>
                  <h3 className="mt-5 font-semibold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ TESTIMONIALS ═══════════ */}
      <section id="testimonials" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <SectionLabel>Testimonials</SectionLabel>
            <h2 className="font-serif font-normal text-4xl md:text-5xl leading-[1.08] tracking-[-0.02em]">
              Loved by people who hate spreadsheets
            </h2>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" stagger={0.12}>
            {TESTIMONIALS.map((t) => (
              <StaggerItem key={t.name}>
                <div className="h-full rounded-3xl border border-border bg-card p-6 shadow-soft">
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                    ))}
                  </div>
                  <p className="mt-4 text-[15px] text-foreground leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                  <div className="mt-5 flex items-center gap-3 pt-4 border-t border-border/60">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-primary text-sm font-semibold">
                      {t.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ TRUST ═══════════ */}
      <section className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <StaggerContainer className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16" stagger={0.1}>
            {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
              <StaggerItem key={label}>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Icon className="h-5 w-5 text-primary/70" />
                  <span className="text-sm font-medium">{label}</span>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ FINAL CTA ═══════════ */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] gradient-brand px-6 py-16 md:py-24 text-center shadow-glow">
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_50%_-20%,rgba(255,255,255,0.25),transparent)]" />
              <div className="relative mx-auto max-w-2xl space-y-6">
                <h2 className="font-serif font-normal text-4xl md:text-5xl leading-[1.06] tracking-[-0.02em] text-white">
                  Ready to see where your money actually goes?
                </h2>
                <p className="mx-auto max-w-xl text-lg text-white/85 leading-relaxed">
                  Start tracking every transaction automatically. Free to use, set up in two minutes, no bank login required.
                </p>
                <div className="pt-2">
                  <Link href="/signup">
                    <Button size="lg" className="group rounded-full bg-white text-primary hover:bg-white/90 h-12 px-8 text-base">
                      Start tracking free
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg gradient-brand text-white text-xs font-bold">ح</span>
            <span className="text-sm font-medium tracking-tight">Haser</span>
          </div>
          <p className="text-xs text-muted-foreground">&copy; {new Date().getFullYear()} Haser. All rights reserved.</p>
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
