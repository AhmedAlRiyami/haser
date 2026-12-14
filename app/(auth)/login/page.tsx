"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Step = "email" | "signin" | "signup" | "reset-sent" | "confirm-sent";

function GoogleIcon() {
  return (
    <svg className="me-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const supabase = createClient();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "auth" ? t("authFailed") : null,
  );

  function backToEmail() {
    setStep("email");
    setPassword("");
    setShowPassword(false);
    setError(null);
  }

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? t("genericError"));
        return;
      }
      const { exists } = await res.json();
      setStep(exists ? "signin" : "signup");
    } catch {
      setError(t("networkError"));
    } finally {
      setLoading(false);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    // Ensure the app profile row exists — a user whose confirmation link
    // failed (opened in another browser) authenticates fine but was never
    // provisioned by the auth callback. Freshly provisioned → onboarding.
    const created = await fetch("/api/auth/upsert-user", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => json?.created === true)
      .catch(() => false);
    router.push(created ? "/onboarding" : next);
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${location.origin}/api/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    if (data.session) {
      // Email confirmation disabled — logged in immediately.
      await fetch("/api/auth/upsert-user", { method: "POST" });
      router.push("/onboarding");
    } else {
      setStep("confirm-sent");
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    setError(null);
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/api/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
  }

  async function handleForgotPassword() {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/api/auth/callback?next=/auth/reset`,
    });
    setLoading(false);
    if (error) setError(error.message);
    else setStep("reset-sent");
  }

  const heading: Record<Step, { title: string; description: string }> = {
    email: { title: t("emailTitle"), description: t("emailDesc") },
    signin: { title: t("signinTitle"), description: t("signinDesc") },
    signup: { title: t("signupTitle"), description: t("signupDesc") },
    "reset-sent": { title: t("resetSentTitle"), description: t("resetSentDesc") },
    "confirm-sent": { title: t("confirmSentTitle"), description: t("confirmSentDesc") },
  };

  const emailChip = (
    <div className="flex items-center justify-between rounded-md border border-border bg-secondary/50 px-3 py-2">
      <span className="text-sm truncate">{email}</span>
      <button
        type="button"
        onClick={backToEmail}
        className="ms-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-accent-strong shrink-0"
      >
        <Pencil className="h-3 w-3" /> {t("change")}
      </button>
    </div>
  );

  const passwordInput = (autoComplete: string, placeholder: string) => (
    <div className="relative">
      <Input
        id="password"
        name="password"
        type={showPassword ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={step === "signup" ? 8 : undefined}
        className="pr-10"
        autoFocus
        required
      />
      <button
        type="button"
        onClick={() => setShowPassword((v) => !v)}
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );

  return (
    <Card className="w-full max-w-md border-border bg-card shadow-elevated">
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center mb-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground text-lg font-bold">
            ح
          </span>
        </div>
        <CardTitle className="text-xl">{heading[step].title}</CardTitle>
        <CardDescription>{heading[step].description}</CardDescription>
      </CardHeader>
      <CardContent>
        {step === "email" && (
          <form onSubmit={handleContinue} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" /> {t("checking")}
                </>
              ) : (
                t("continueAction")
              )}
            </Button>

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">{t("or")}</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full border-border"
              onClick={handleGoogle}
              disabled={loading}
            >
              <GoogleIcon />
              {t("continueGoogle")}
            </Button>
          </form>
        )}

        {step === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            {emailChip}
            <div className="space-y-2">
              <Label htmlFor="password">{t("password")}</Label>
              {passwordInput("current-password", t("passwordPlaceholder"))}
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="text-xs text-muted-foreground hover:text-accent-strong"
              >
                {t("forgotPassword")}
              </button>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? t("signingIn") : t("signIn")}
            </Button>
          </form>
        )}

        {step === "signup" && (
          <form onSubmit={handleSignUp} className="space-y-4">
            {emailChip}
            <div className="space-y-2">
              <Label htmlFor="password">{t("createPassword")}</Label>
              {passwordInput("new-password", t("minChars"))}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? t("creatingAccount") : t("createAccount")}
            </Button>
          </form>
        )}

        {step === "reset-sent" && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">{t("resetSentBody", { email })}</p>
            <Button variant="outline" className="w-full border-border" onClick={backToEmail}>
              {t("backToSignIn")}
            </Button>
          </div>
        )}

        {step === "confirm-sent" && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">{t("confirmSentBody", { email })}</p>
            <Button variant="outline" className="w-full border-border" onClick={backToEmail}>
              {t("back")}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Card className="w-full max-w-md h-72 border-border bg-card" />}>
      <LoginForm />
    </Suspense>
  );
}
