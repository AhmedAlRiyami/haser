import Link from "next/link";
import { getTranslations } from "next-intl/server";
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
import { LanguageToggle } from "@/components/ui/language-toggle";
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
    { key: "catFood", share: 34, token: "var(--chart-1)" },
    { key: "catFuel", share: 22, token: "var(--chart-2)" },
    { key: "catShopping", share: 18, token: "var(--chart-3)" },
  ],
};

const FEATURES = [
  { id: "f1", icon: MessageSquare },
  { id: "f2", icon: Target },
  { id: "f3", icon: PieChart },
  { id: "f4", icon: BarChart3 },
  { id: "f5", icon: Smartphone },
  { id: "f6", icon: ShieldCheck },
] as const;

const STEPS = ["s1", "s2", "s3"] as const;

const ROADMAP = [
  { id: "r1", icon: Receipt },
  { id: "r2", icon: Wallet },
  { id: "r3", icon: CreditCard },
] as const;

const TESTIMONIALS = ["t1", "t2", "t3"] as const;

/* A real preview built from the same tokens as the product, with sample
   figures, rather than a picture of a product that does not exist. */
type T = Awaited<ReturnType<typeof getTranslations>>;

function SpendCard({ t }: { t: T }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-elevated">
      <div className="border-b border-border p-5">
        <p className="text-xs text-muted-foreground">{t("spentThisMonth")}</p>
        <p className="font-display tabular mt-1.5 text-3xl text-card-foreground">
          OMR{" "}
          <AnimatedNumber
            value={1247.5}
            minimumFractionDigits={3}
            maximumFractionDigits={3}
          />
        </p>
        <p className="mt-2 text-xs font-medium text-success">
          {t("lessThanLast", { pct: SAMPLE.change })}
        </p>
      </div>

      <div className="border-b border-border p-5">
        <p className="mb-3 text-xs text-muted-foreground">{t("dailySpending")}</p>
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
        {SAMPLE.categories.map(({ key, share, token }) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-card-foreground">{t(key)}</span>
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

function IncomingMessage({ t }: { t: T }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
        <Check className="h-3.5 w-3.5" aria-hidden />
        {t("addedFromMessage")}
      </p>
      <p className="mt-3 text-sm font-medium text-card-foreground">
        {SAMPLE.merchant}
      </p>
      <div className="mt-1 flex items-center justify-between">
        <span className="tabular text-xs text-muted-foreground">
          {t("cardEnding", { last4: SAMPLE.card })}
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

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const tc = await getTranslations("common");
  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 chrome-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              ح
            </span>
            <span className="font-display text-lg">{tc("brand")}</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              {t("navFeatures")}
            </a>
            <a href="#how" className="transition-colors hover:text-foreground">
              {t("navSetup")}
            </a>
            <a href="#upcoming" className="transition-colors hover:text-foreground">
              {t("navRoadmap")}
            </a>
            <a href="#testimonials" className="transition-colors hover:text-foreground">
              {t("navReviews")}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <SkinSelect className="hidden sm:inline-flex" />
            <LanguageToggle />
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden px-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              {t("signIn")}
            </Link>
            <Link href="/login">
              <Button size="sm" className="rounded-full">
                {t("getStarted")}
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
              {t("headlineA")}
              <br />
              {t("headlineB")}
            </h1>

            <p
              className="enter mt-6 max-w-[48ch] text-lg leading-relaxed text-muted-foreground"
              style={{ "--enter-step": 1 } as React.CSSProperties}
            >
              {t("subtext")}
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
                  {t("getStarted")}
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
                {t("seeSetup")}
              </a>
            </div>
          </div>

          <div
            className="enter space-y-4"
            style={{ "--enter-step": 3 } as React.CSSProperties}
          >
            <SpendCard t={t} />
            <IncomingMessage t={t} />
          </div>
        </div>
      </section>

      {/* Trust row. Lives under the hero, not inside it. */}
      <section className="border-y border-border/60 bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-6 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:gap-12">
          <span className="inline-flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-accent-strong" aria-hidden />
            {t("trustEncrypted")}
          </span>
          <span className="inline-flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-accent-strong" aria-hidden />
            {t("trustRls")}
          </span>
          <span className="inline-flex items-center gap-2.5">
            <Check className="h-4 w-4 text-accent-strong" aria-hidden />
            {t("trustNoLogin")}
          </span>
        </div>
      </section>

      {/* Features: a bento with real rhythm. The first cell is the one that
          matters, so it gets the room. */}
      <section id="features" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal font-display max-w-xl text-4xl md:text-5xl">
            {t("featuresTitle")}
          </h2>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ id, icon: Icon }, i) => (
              <div
                key={id}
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
                  {t(`${id}t`)}
                </h3>
                <p
                  className={`mt-2 leading-relaxed text-muted-foreground ${
                    i === 0 ? "max-w-sm text-base" : "text-sm"
                  }`}
                >
                  {t(`${id}b`)}
                </p>

                {i === 0 && (
                  <div className="mt-8 hidden md:block">
                    <IncomingMessage t={t} />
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
            {t("setupTitle")}
          </h2>

          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((id, i) => (
              <li key={id} className="reveal relative">
                <span
                  className="font-display tabular block text-5xl text-accent-strong"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <h3 className="font-display mt-4 text-lg text-foreground">
                  {t(`${id}t`)}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {t(`${id}b`)}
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
            {t("roadmapTitle")}
          </h2>

          <ul className="mt-12 divide-y divide-border border-y border-border">
            {ROADMAP.map(({ id, icon: Icon }) => (
              <li
                key={id}
                className="reveal flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:gap-6"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-foreground">{t(`${id}t`)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(`${id}b`)}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                  {t(`${id}s`)}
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
            {t("reviewsTitle")}
          </h2>

          <div className="mt-12 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <figure className="reveal rounded-2xl border border-border bg-card p-8 shadow-soft">
              <blockquote className="font-display text-xl leading-snug text-card-foreground md:text-2xl">
                &ldquo;{t("t1q")}&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {t("t1n").charAt(0)}
                </span>
                <span className="text-sm">
                  <span className="font-medium text-foreground">
                    {t("t1n")}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {t("t1r")}
                  </span>
                </span>
              </figcaption>
            </figure>

            <div className="grid gap-6">
              {TESTIMONIALS.slice(1).map((id) => (
                <figure
                  key={id}
                  className="reveal rounded-2xl border border-border bg-card p-6 shadow-soft"
                >
                  <blockquote className="text-sm leading-relaxed text-card-foreground">
                    &ldquo;{t(`${id}q`)}&rdquo;
                  </blockquote>
                  <figcaption className="mt-4 text-sm">
                    <span className="font-medium text-foreground">{t(`${id}n`)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t(`${id}r`)}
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
                {t("ctaTitle")}
              </h2>
              <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-primary-foreground/80">
                {t("ctaSub")}
              </p>
              <div className="mt-8">
                <Link href="/login">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="group h-12 rounded-full px-8 text-base"
                  >
                    {t("getStarted")}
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
            <span className="text-sm font-medium">{tc("brand")}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Haser
          </p>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <a href="#" className="transition-colors hover:text-foreground">
              {t("privacy")}
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              {t("terms")}
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              {t("contact")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
