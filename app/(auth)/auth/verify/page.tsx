"use client";

import { useTranslations } from "next-intl";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function VerifyForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const params = useSearchParams();
  const phone = params.get("phone") ?? "";
  const next = params.get("next") ?? "/dashboard";
  const supabase = createClient();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.auth.verifyOtp({ phone, token: otp, type: "sms" });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      await fetch("/api/auth/upsert-user", { method: "POST" });
    }

    router.push(next);
  }

  return (
    <form onSubmit={handleVerify} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="otp">{t("verificationCode")}</Label>
        <Input
          id="otp"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="123456"
          maxLength={6}
          inputMode="numeric"
          required
        />
        {phone && <p className="text-xs text-muted-foreground">Sent to {phone}</p>}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button
        type="submit"
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
        disabled={loading}
      >
        {loading ? "Verifying…" : "Verify"}
      </Button>
    </form>
  );
}

export default function VerifyPage() {
  const t = useTranslations("auth");
  return (
    <Card className="w-full max-w-md border-border bg-card">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-xl">{t("checkPhone")}</CardTitle>
        <CardDescription>{t("enterCode")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-32" />}>
          <VerifyForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}
