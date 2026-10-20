import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CreditCard,
  Lock,
  MessageSquare,
  PieChart,
  Receipt,
  ShieldCheck,
  Smartphone,
  Target,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SkinSelect } from "@/components/theme/skin-select";
import { AnimatedNumber } from "@/components/ui/animated-number";

/**
 * Server Component on purpose. The previous version was a client page
 * driving every reveal through Framer Motion, which put the whole
 * animation library in front of the first screen people ever see. All
 * motion here is CSS (see `.enter` / `.reveal` in globals.css), so this
 * route now ships no animation JavaScript at all.
 */

/* Illustrative figures. Not real customer data. */
const SAMPLE = {
  total: "1,247.500",
  change: "12%",
  merchant: "TAJ HYPERMARKET",
  card: "0018",
  amount: "5.915",
  bars: [38, 52, 70, 45, 85, 62, 48, 74, 56, 90, 65, 42],
  categories: [
    { name: "Food", share: 34, token: "var(--chart-1)" },
    { name: "Fuel", share: 22, token: "var(--chart-2)" },
    { name: "Shopping", share: 18, token: "var(--chart-3)" },
  ],
};

const FEATURES = [
  {
    icon: MessageSquare,
    title: "It reads the message, you do nothing",
    body: "The moment your bank sends a transaction text, it shows up here, already sorted into a category.",
  },
  {
    icon: Target,
    title: "Budgets that warn you early",
    body: "Set a monthly limit per category. Haser tells you at 80 percent, not after you have gone past it.",
  },
  {
    icon: PieChart,
    title: "Where it actually went",
    body: "Category breakdowns that answer the question you had at the end of the month.",
  },
  {
    icon: BarChart3,
    title: "Patterns over time",
    body: "Daily, weekly and monthly views, so a bad week looks different from a bad habit.",
  },
  {
    icon: Smartphone,
    title: "No app to install",
    body: "An iPhone Shortcut forwards the messages. Your phone does the work it was already doing.",
  },
  {
    icon: ShieldCheck,
    title: "No bank login, ever",
    body: "Haser never asks for your banking credentials, because it never needs them.",
  },
];

const STEPS = [
  {
    title: "Make an account",
    body: "Email or Google. You get a personal API key on the way in.",
  },
  {
    title: "Add the Shortcut",
    body: "Paste your key into the iPhone Shortcut and let it run when a bank message arrives.",
  },
  {
    title: "Stop thinking about it",
    body: "Transactions land on their own. Categories, budgets and totals follow.",
  },
];

const ROADMAP = [
  {
    icon: Receipt,
    title: "Receipts on transactions",
    body: "Attach a photo and let it pull the total out for you.",
    status: "Building now",
  },
  {
    icon: Wallet,
    title: "Savings goals",
    body: "Put a number on what you are saving for and watch it fill.",
    status: "Next up",
  },
  {
    icon: CreditCard,
    title: "Warranty reminders",
    body: "Store a warranty date with a purchase and hear about it before it lapses.",
    status: "Planned",
  },
];

const TESTIMONIALS = [
  {
    name: "Sara M.",
    role: "Freelancer",
    quote:
      "I kept losing small purchases and forgetting subscriptions. I have not missed a transaction since I set this up.",
  },
  {
    name: "Omar K.",
    role: "Runs a small business",
    quote:
      "The budget warning caught me at 80 percent of my food budget. I had no idea I was close.",
  },
  {
    name: "Layla A.",
    role: "Student",
    quote: "Setup took about two minutes and then it just kept working.",
  },
];

/* A real preview built from the same tokens as the product, with sample
   figures, rather than a picture of a product that does not exist. */
function SpendCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-elevated">
      <div className="border-b border-border p-5">
        <p className="text-xs text-muted-foreground">Spent this month</p>
        <p className="font-display tabular mt-1.5 text-3xl text-card-foreground">
          OMR{" "}
          <AnimatedNumber
            value={1247.5}
            minimumFractionDigits={3}
            maximumFractionDigits={3}
          />
        </p>
        <p className="mt-2 text-xs font-medium text-success">
          {SAMPLE.change} less than last month
        </p>
      </div>

      <div className="border-b border-border p-5">
        <p className="mb-3 text-xs text-muted-foreground">Daily spending</p>
        <div className="flex h-16 items-end gap-1" role="presentation">
          {SAMPLE.bars.map((h, i) => (
            <div
              key={i}
              className="bar-grow flex-1 rounded-[3px] bg-primary"
              style={
                {
                  height: `${h}%`,
                  opacity: 0.4 + h / 220,
                  "--bar-i": i,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="space-y-3 p-5">
        {SAMPLE.categories.map(({ name, share, token }) => (
          <div key={name} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-card-foreground">{name}</span>
              <span className="tabular text-muted-foreground">{share}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full"
                style={{ width: `${share}%`, backgroundColor: token }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function IncomingMessage() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
        <Check className="h-3.5 w-3.5" aria-hidden />
        Added from a bank message
      </p>
      <p className="mt-3 text-sm font-medium text-card-foreground">
        {SAMPLE.merchant}
      </p>
      <div className="mt-1 flex items-center justify-between">
        <span className="tabular text-xs text-muted-foreground">
          Card ending {SAMPLE.card}
        </span>
        <span className="font-display tabular text-sm text-card-foreground">
          OMR{" "}
          <AnimatedNumber
            value={5.915}
            minimumFractionDigits={3}
            maximumFractionDigits={3}
          />
        </span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 chrome-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              ح
            </span>
            <span className="font-display text-lg">Haser</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#how" className="transition-colors hover:text-foreground">
              Setup
            </a>
            <a href="#upcoming" className="transition-colors hover:text-foreground">
              Roadmap
            </a>
            <a href="#testimonials" className="transition-colors hover:text-foreground">
              Reviews
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <SkinSelect className="hidden sm:inline-flex" />
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden px-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              Sign in
            </Link>
            <Link href="/login">
              <Button size="sm" className="rounded-full">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero: asymmetric split. Copy carries the message, the panel shows
          the thing itself. */}
      <section className="relative isolate overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-12 lg:pb-28 lg:pt-24">
          <div>
            <h1
              className="enter font-display text-[2.5rem] leading-[0.98] text-balance sm:text-[2.75rem] lg:text-5xl xl:text-[3.75rem]"
              style={{ "--enter-step": 0 } as React.CSSProperties}
            >
              Your bank texts you.
              <br />
              Haser keeps the books.
            </h1>

            <p
              className="enter mt-6 max-w-[48ch] text-lg leading-relaxed text-muted-foreground"
              style={{ "--enter-step": 1 } as React.CSSProperties}
            >
              Haser reads the transaction messages your bank already sends, and
              turns them into spending you can see.
            </p>

            <div
              className="enter mt-8 flex flex-wrap items-center gap-5"
              style={{ "--enter-step": 2 } as React.CSSProperties}
            >
              <Link href="/login">
                <Button
                  size="lg"
                  className="group h-12 rounded-full px-7 text-base shadow-glow"
                >
                  Get started
                  <ArrowRight
                    className="ms-2 h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
                    aria-hidden
                  />
                </Button>
              </Link>
              <a
                href="#how"
                className="text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-accent-strong hover:underline"
              >
                See how the setup works
              </a>
            </div>
          </div>

          <div
            className="enter space-y-4"
            style={{ "--enter-step": 3 } as React.CSSProperties}
          >
            <SpendCard />
            <IncomingMessage />
          </div>
        </div>
      </section>

      {/* Trust row. Lives under the hero, not inside it. */}
      <section className="border-y border-border/60 bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-6 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:gap-12">
          <span className="inline-flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-accent-strong" aria-hidden />
            Encrypted in transit and at rest
          </span>
          <span className="inline-flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-accent-strong" aria-hidden />
            Row-level security on every query
          </span>
          <span className="inline-flex items-center gap-2.5">
            <Check className="h-4 w-4 text-accent-strong" aria-hidden />
            No bank login required
          </span>
        </div>
      </section>

      {/* Features: a bento with real rhythm. The first cell is the one that
          matters, so it gets the room. */}
      <section id="features" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal font-display max-w-xl text-4xl md:text-5xl">
            What Haser actually does
          </h2>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <div
                key={title}
                className={`reveal rounded-2xl border border-border bg-card p-6 shadow-soft ${
                  i === 0 ? "md:col-span-2 md:row-span-2 md:p-8" : ""
                }`}
              >
                <span
                  className={`flex items-center justify-center rounded-xl bg-accent text-accent-foreground ${
                    i === 0 ? "h-12 w-12" : "h-10 w-10"
                  }`}
                >
                  <Icon className={i === 0 ? "h-6 w-6" : "h-5 w-5"} aria-hidden />
                </span>
                <h3
                  className={`font-display mt-5 text-card-foreground ${
                    i === 0 ? "text-2xl md:text-3xl" : "text-base"
                  }`}
                >
                  {title}
                </h3>
                <p
                  className={`mt-2 leading-relaxed text-muted-foreground ${
                    i === 0 ? "max-w-sm text-base" : "text-sm"
                  }`}
                >
                  {body}
                </p>

                {i === 0 && (
                  <div className="mt-8 hidden md:block">
                    <IncomingMessage />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Setup: genuinely a sequence, so it is numbered. */}
      <section id="how" className="scroll-mt-20 border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal font-display max-w-xl text-4xl md:text-5xl">
            Setting it up
          </h2>

          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map(({ title, body }, i) => (
              <li key={title} className="reveal relative">
                <span
                  className="font-display tabular block text-5xl text-accent-strong"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <h3 className="font-display mt-4 text-lg text-foreground">
                  {title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Roadmap: a list, because that is what it is. */}
      <section id="upcoming" className="scroll-mt-20 border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal font-display max-w-xl text-4xl md:text-5xl">
            What is coming next
          </h2>

          <ul className="mt-12 divide-y divide-border border-y border-border">
            {ROADMAP.map(({ icon: Icon, title, body, status }) => (
              <li
                key={title}
                className="reveal flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:gap-6"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-foreground">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                  {status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Reviews: one lead quote, two supporting. */}
      <section
        id="testimonials"
        className="scroll-mt-20 border-t border-border/60 bg-card/40"
      >
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal font-display max-w-xl text-4xl md:text-5xl">
            What people tell us
          </h2>

          <div className="mt-12 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <figure className="reveal rounded-2xl border border-border bg-card p-8 shadow-soft">
              <blockquote className="font-display text-xl leading-snug text-card-foreground md:text-2xl">
                &ldquo;{TESTIMONIALS[0].quote}&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {TESTIMONIALS[0].name[0]}
                </span>
                <span className="text-sm">
                  <span className="font-medium text-foreground">
                    {TESTIMONIALS[0].name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {TESTIMONIALS[0].role}
                  </span>
                </span>
              </figcaption>
            </figure>

            <div className="grid gap-6">
              {TESTIMONIALS.slice(1).map(({ name, role, quote }) => (
                <figure
                  key={name}
                  className="reveal rounded-2xl border border-border bg-card p-6 shadow-soft"
                >
                  <blockquote className="text-sm leading-relaxed text-card-foreground">
                    &ldquo;{quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-4 text-sm">
                    <span className="font-medium text-foreground">{name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {role}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <div className="reveal relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center md:py-20">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(40rem 20rem at 50% -30%, rgb(255 255 255 / 0.22), transparent 70%)",
              }}
            />
            <div className="relative mx-auto max-w-xl">
              <h2 className="font-display text-4xl text-primary-foreground md:text-5xl">
                See where your money goes
              </h2>
              <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-primary-foreground/80">
                Free to use, about two minutes to set up, and no bank login.
              </p>
              <div className="mt-8">
                <Link href="/login">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="group h-12 rounded-full px-8 text-base"
                  >
                    Get started
                    <ArrowRight
                      className="ms-2 h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
                      aria-hidden
                    />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-10 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              ح
            </span>
            <span className="text-sm font-medium">Haser</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Haser
          </p>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <a href="#" className="transition-colors hover:text-foreground">
              Privacy
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Terms
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
