"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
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
  if (direction === "up") initial.y = 50;
  if (direction === "left") initial.x = -50;
  if (direction === "right") initial.x = 50;

  const animate: Record<string, number> = { opacity: 1, y: 0, x: 0 };

  return (
    <motion.div
      ref={ref}
      initial={initial}
      animate={inView ? animate : initial}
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
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerItem({
  children,
  className = "",
  direction = "up",
}: {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "left" | "right";
}) {
  const initial: Record<string, number> = { opacity: 0 };
  if (direction === "up") initial.y = 40;
  if (direction === "left") initial.x = -40;
  if (direction === "right") initial.x = 40;

  return (
    <motion.div
      variants={{
        hidden: initial,
        visible: { opacity: 1, y: 0, x: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Data ─── */
const SPENDING_BARS = [38, 52, 70, 45, 85, 62, 48, 74, 56, 90, 65, 42];
const CATEGORIES_MOCK = [
  { name: "Food", icon: "🍔", pct: 34, color: "#6366F1" },
  { name: "Transport", icon: "🚗", pct: 22, color: "#34D399" },
  { name: "Shopping", icon: "🛍️", pct: 18, color: "#FBBF24" },
  { name: "Bills", icon: "📄", pct: 16, color: "#F87171" },
  { name: "Other", icon: "📦", pct: 10, color: "#64748B" },
];

const FEATURES = [
  { icon: Zap, title: "Automatic intake", desc: "Transactions flow in the moment your bank sends an SMS. Zero manual entry." },
  { icon: PieChart, title: "Category breakdown", desc: "See exactly where your money goes with beautiful visual breakdowns." },
  { icon: Target, title: "Smart budgets", desc: "Set monthly limits per category and get alerts before you overspend." },
  { icon: Smartphone, title: "Works from your phone", desc: "iPhone Shortcut automation sends transactions instantly — no app download needed." },
  { icon: BarChart3, title: "Spending trends", desc: "Daily, weekly, and monthly views show how your habits change over time." },
  { icon: Shield, title: "Privacy first", desc: "Your data stays yours. Row-level security. No third-party bank logins." },
];

const UPCOMING_FEATURES = [
  { icon: Receipt, title: "Invoice tracking", desc: "Attach receipts and invoices to transactions. OCR extracts totals automatically.", tag: "Coming soon" },
  { icon: Wallet, title: "Savings goals", desc: "Set saving targets and track progress. Visual milestones keep you motivated.", tag: "In development" },
  { icon: TrendingUp, title: "Warranty tracker", desc: "Store warranty dates with purchases. Get reminded before they expire.", tag: "Planned" },
];

const TESTIMONIALS = [
  { name: "Sara M.", role: "Freelancer", text: "I used to lose track of subscriptions and small purchases. Haser catches everything automatically — I haven't missed a transaction since I started.", rating: 5 },
  { name: "Omar K.", role: "Business owner", text: "The budget alerts saved me this month. I was 80% through my food budget and didn't even realize it until Haser told me.", rating: 5 },
  { name: "Layla A.", role: "Student", text: "Simple, clean, and actually useful. I love how it just works with my bank SMS. Setup took two minutes.", rating: 5 },
];

const TRUST_SIGNALS = [
  { icon: Lock, label: "End-to-end encrypted" },
  { icon: Shield, label: "SOC 2 infrastructure" },
  { icon: CheckCircle2, label: "No bank login required" },
];

const STEPS = [
  { step: "01", title: "Create your account", desc: "Sign up in seconds with email or Google. Get your personal API key." },
  { step: "02", title: "Set up automation", desc: "Use the iPhone Shortcut to forward bank SMS transactions automatically." },
  { step: "03", title: "Watch insights flow", desc: "Transactions appear instantly. Budgets, categories, and trends — all automatic." },
];

export default function LandingPage() {
  /* Parallax for hero glow */
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const glowY = useTransform(heroProgress, [0, 1], [0, 200]);
  const glowScale = useTransform(heroProgress, [0, 1], [1, 1.4]);
  const heroOpacity = useTransform(heroProgress, [0, 0.8], [1, 0]);

  /* Parallax for CTA glow */
  const ctaRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: ctaProgress } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });
  const ctaGlowScale = useTransform(ctaProgress, [0, 0.5, 1], [0.6, 1, 0.8]);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ═══════════ NAV ═══════════ */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white text-sm font-bold shadow-glow">ح</span>
            <span className="text-lg font-semibold tracking-tight">Haser</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#upcoming" className="hover:text-foreground transition-colors">Upcoming</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Reviews</a>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground hidden sm:inline-flex">Sign in</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">Get started</Button>
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* ═══════════ HERO ═══════════ */}
      <section ref={heroRef} className="relative isolate overflow-hidden">
        {/* Parallax ambient glows */}
        <motion.div
          aria-hidden
          style={{ y: glowY, scale: glowScale }}
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[600px] w-[900px] rounded-full blur-[120px] opacity-20 gradient-brand"
        />
        <motion.div
          aria-hidden
          style={{ y: glowY }}
          className="pointer-events-none absolute top-60 -right-40 h-[400px] w-[400px] rounded-full blur-[100px] opacity-10 bg-primary"
        />

        <motion.div style={{ opacity: heroOpacity }} className="mx-auto max-w-6xl px-5 pt-20 pb-24 md:pt-32 md:pb-36">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left — copy */}
            <div className="space-y-8 text-center lg:text-left">
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                </span>
                Automatic expense tracking
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight"
              >
                Every transaction,
                <br />
                <span className="text-gradient-brand">instantly tracked.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.6 }}
                className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto lg:mx-0 leading-relaxed"
              >
                Haser captures your bank transactions the moment they happen and turns them into clear spending insights — no manual entry, ever.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.8 }}
                className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start"
              >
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
              </motion.div>

              {/* Social proof counter */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 1.0 }}
                className="flex items-center gap-6 justify-center lg:justify-start pt-2"
              >
                {[
                  { val: "2K+", label: "Transactions tracked" },
                  { val: "100%", label: "Automatic" },
                  { val: "Free", label: "To get started" },
                ].map((stat, i) => (
                  <div key={stat.val} className="flex items-center gap-6">
                    {i > 0 && <div className="h-8 w-px bg-border -ml-6" />}
                    <div className="text-center lg:text-left">
                      <p className="text-2xl font-bold font-mono tracking-tight">{stat.val}</p>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right — dashboard preview (slides in from right) */}
            <motion.div
              initial={{ opacity: 0, x: 60, rotateY: -5 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 1, delay: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="relative mx-auto w-full max-w-md lg:max-w-none"
            >
              <div aria-hidden className="absolute -inset-3 rounded-3xl bg-gradient-to-br from-primary/20 via-transparent to-primary/10 blur-2xl opacity-60" />
              <div className="relative rounded-2xl border border-border/60 bg-card/90 backdrop-blur-sm shadow-elevated overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
                  <div>
                    <p className="text-xs text-muted-foreground">Total spent this month</p>
                    <p className="text-2xl font-bold font-mono tracking-tight mt-0.5">OMR 1,247.500</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <TrendingUp className="h-5 w-5 rotate-180" />
                  </div>
                </div>
                <div className="px-5 py-4 border-b border-border/40">
                  <p className="text-xs text-muted-foreground mb-3">Daily spending</p>
                  <div className="flex items-end gap-1.5 h-16">
                    {SPENDING_BARS.map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        animate={{ height: `${h}%` }}
                        transition={{ duration: 0.6, delay: 1.0 + i * 0.06, ease: "easeOut" }}
                        className="flex-1 rounded-sm bg-primary/80"
                        style={{ opacity: 0.5 + h / 200 }}
                      />
                    ))}
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-xs text-muted-foreground mb-3">Categories</p>
                  <div className="space-y-2.5">
                    {CATEGORIES_MOCK.map((cat, i) => (
                      <motion.div
                        key={cat.name}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: 1.4 + i * 0.1 }}
                        className="flex items-center gap-3"
                      >
                        <span className="text-base">{cat.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-medium text-foreground">{cat.name}</span>
                            <span className="text-muted-foreground">{cat.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                            <motion.div
                              className="h-full rounded-full"
                              initial={{ width: 0 }}
                              animate={{ width: `${cat.pct}%` }}
                              transition={{ duration: 0.8, delay: 1.6 + i * 0.1, ease: "easeOut" }}
                              style={{ backgroundColor: cat.color }}
                            />
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ═══════════ FEATURES ═══════════ */}
      <section id="features" className="relative border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Features</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Everything you need to{" "}
              <span className="text-gradient-brand">understand your spending</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              Built for people who want clarity over their finances without the friction of manual tracking.
            </p>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" stagger={0.12}>
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <StaggerItem key={title}>
                <div className="group relative rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-6 space-y-4 transition-all duration-300 hover:border-primary/30 hover:shadow-glow/20 hover:-translate-y-1 h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-foreground">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <section className="relative border-t border-border/40 bg-card/30">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">How it works</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Three steps. <span className="text-gradient-brand">Two minutes.</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {STEPS.map(({ step, title, desc }, i) => (
              <Reveal key={step} delay={i * 0.2} direction={i === 0 ? "left" : i === 2 ? "right" : "up"}>
                <div className="relative text-center md:text-left">
                  {i < 2 && (
                    <div aria-hidden className="hidden md:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-gradient-to-r from-border to-transparent" />
                  )}
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card text-2xl font-bold font-mono text-primary mb-5">
                    {step}
                  </div>
                  <h3 className="font-semibold text-foreground text-lg mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto md:mx-0">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════ UPCOMING FEATURES ═══════════ */}
      <section id="upcoming" className="relative border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Roadmap</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              What&apos;s <span className="text-gradient-brand">coming next</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              We&apos;re building more tools to give you complete control over your financial life.
            </p>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" stagger={0.15}>
            {UPCOMING_FEATURES.map(({ icon: Icon, title, desc, tag }) => (
              <StaggerItem key={title}>
                <div className="relative rounded-2xl border border-dashed border-border/60 bg-card/40 backdrop-blur-sm p-6 space-y-4 h-full">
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
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ TESTIMONIALS ═══════════ */}
      <section id="testimonials" className="relative border-t border-border/40 bg-card/30">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Testimonials</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Loved by people who{" "}
              <span className="text-gradient-brand">hate spreadsheets</span>
            </h2>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" stagger={0.15}>
            {TESTIMONIALS.map((t) => (
              <StaggerItem key={t.name}>
                <div className="rounded-2xl border border-border/50 bg-card/70 backdrop-blur-sm p-6 space-y-4 h-full">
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
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════ TRUST / SECURITY ═══════════ */}
      <section className="border-t border-border/40">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <StaggerContainer className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16" stagger={0.1}>
            {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
              <StaggerItem key={label} direction="up">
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
      <section ref={ctaRef} className="relative border-t border-border/40 overflow-hidden">
        <motion.div
          aria-hidden
          style={{ scale: ctaGlowScale }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="h-[500px] w-[700px] rounded-full blur-[120px] opacity-15 gradient-brand" />
        </motion.div>

        <div className="relative mx-auto max-w-3xl px-5 py-24 md:py-36 text-center space-y-8">
          <Reveal>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">
              Ready to see where your
              <br />
              <span className="text-gradient-brand">money actually goes?</span>
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Join Haser and start tracking every transaction automatically.
              Free to use. Set up in two minutes. No bank login required.
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <Link href="/signup">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 h-13 px-10 text-base shadow-glow group">
                Start tracking free
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="border-t border-border/40">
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
