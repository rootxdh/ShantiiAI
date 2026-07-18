"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/i18n/lang-context";
import { LanguageToggle } from "@/components/language-toggle";

export default function LoginPage() {
  const dict = useDict();
  const t = dict.login;
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (res.ok) {
        setStep("otp");
        setCode("");
      } else {
        const { error } = await res.json();
        setError(
          error === "INVALID_PHONE"
            ? t.errors.invalidPhone
            : error === "COOLDOWN"
              ? t.errors.cooldown
              : t.errors.generic
        );
      }
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      const res = await signIn("otp", { phone, code, redirect: false });
      if (res?.error) {
        setError(t.errors.invalidOtp);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 to-white p-4">
      <LanguageToggle className="absolute right-4 top-4" />
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t.title}</CardTitle>
          <CardDescription>{dict.tagline}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === "phone" ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void sendOtp();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="phone">{t.phoneLabel}</Label>
                <div className="flex gap-2">
                  <span className="flex items-center rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground">
                    +91
                  </span>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder={t.phonePlaceholder}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {t.sendOtp}
              </Button>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void verify();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="otp">{t.otpLabel}</Label>
                <p className="text-sm text-muted-foreground">
                  {t.otpSentTo} +91 {phone}
                </p>
                <Input
                  id="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="text-center text-lg tracking-[0.5em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                {t.verify}
              </Button>
              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  className="text-muted-foreground underline"
                  onClick={() => setStep("phone")}
                >
                  {t.changeNumber}
                </button>
                <button
                  type="button"
                  className="text-muted-foreground underline"
                  onClick={() => void sendOtp()}
                  disabled={busy}
                >
                  {t.resend}
                </button>
              </div>
            </form>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </main>
  );
}
