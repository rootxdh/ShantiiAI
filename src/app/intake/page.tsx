"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/i18n/lang-context";
import { LanguageToggle } from "@/components/language-toggle";
import { cn } from "@/lib/utils";

const AGE_BANDS = ["UNDER_18", "A18_30", "A31_45", "A46_60", "ABOVE_60"] as const;
const SEXES = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"] as const;
const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
const INJURIES = ["NECK", "SHOULDER", "LOWER_BACK", "KNEE", "WRIST", "HIP", "ANKLE"] as const;

type AgeBand = (typeof AGE_BANDS)[number];
type SexOpt = (typeof SEXES)[number];
type Level = (typeof LEVELS)[number];
type Injury = (typeof INJURIES)[number];

function ChoiceButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm transition-colors",
        selected
          ? "border-emerald-600 bg-emerald-600 text-white"
          : "border-input bg-background hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

function Toggle({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between rounded-lg border border-input p-3"
    >
      <span className="text-sm">{label}</span>
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
    </label>
  );
}

export default function IntakePage() {
  const t = useDict().intake;
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [ageBand, setAgeBand] = useState<AgeBand | null>(null);
  const [sex, setSex] = useState<SexOpt | null>(null);
  const [level, setLevel] = useState<Level>("BEGINNER");
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [hasHypertension, setHasHypertension] = useState(false);
  const [hasHeartCondition, setHasHeartCondition] = useState(false);
  const [hasGlaucoma, setHasGlaucoma] = useState(false);
  const [recentSurgery, setRecentSurgery] = useState(false);
  const [surgeryNote, setSurgeryNote] = useState("");
  const [isPregnant, setIsPregnant] = useState(false);
  const [trimester, setTrimester] = useState<number | null>(null);
  const [otherConditions, setOtherConditions] = useState("");
  const [age13Confirmed, setAge13Confirmed] = useState(false);
  const [healthDataConsent, setHealthDataConsent] = useState(false);

  function toggleInjury(injury: Injury) {
    setInjuries((prev) =>
      prev.includes(injury) ? prev.filter((i) => i !== injury) : [...prev, injury]
    );
  }

  function nextFromBasics() {
    if (!ageBand) {
      setError(t.errors.ageBandRequired);
      return;
    }
    setError(null);
    setStep(1);
  }

  function nextFromHealth() {
    if (isPregnant && trimester === null) {
      setError(t.errors.trimesterRequired);
      return;
    }
    setError(null);
    setStep(2);
  }

  async function submit() {
    if (!age13Confirmed || !healthDataConsent) {
      setError(t.errors.consentRequired);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ageBand,
          sex: sex ?? undefined,
          experienceLevel: level,
          injuries,
          hasHypertension,
          hasHeartCondition,
          hasGlaucoma,
          recentSurgery,
          surgeryNote: surgeryNote || undefined,
          isPregnant,
          pregnancyTrimester: trimester ?? undefined,
          otherConditions: otherConditions || undefined,
          age13Confirmed,
          healthDataConsent,
        }),
      });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setError(t.errors.generic);
      }
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  const stepNames = [t.steps.basics, t.steps.health, t.steps.consent];

  return (
    <main className="relative flex min-h-screen justify-center bg-gradient-to-b from-emerald-50 to-white p-4 pt-10">
      <LanguageToggle className="absolute right-4 top-4" />
      <Card className="h-fit w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">{t.title}</CardTitle>
          <CardDescription>{t.subtitle}</CardDescription>
          <div className="flex gap-2 pt-2">
            {stepNames.map((name, i) => (
              <div key={name} className="flex-1">
                <div
                  className={cn(
                    "h-1.5 rounded-full",
                    i <= step ? "bg-emerald-600" : "bg-muted"
                  )}
                />
                <p
                  className={cn(
                    "mt-1 text-xs",
                    i <= step ? "text-emerald-700" : "text-muted-foreground"
                  )}
                >
                  {name}
                </p>
              </div>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {step === 0 && (
            <>
              <div className="space-y-2">
                <Label>{t.ageBand}</Label>
                <div className="flex flex-wrap gap-2">
                  {AGE_BANDS.map((b) => (
                    <ChoiceButton key={b} selected={ageBand === b} onClick={() => setAgeBand(b)}>
                      {t.ageBands[b]}
                    </ChoiceButton>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t.sex}</Label>
                <div className="flex flex-wrap gap-2">
                  {SEXES.map((s) => (
                    <ChoiceButton
                      key={s}
                      selected={sex === s}
                      onClick={() => setSex(sex === s ? null : s)}
                    >
                      {t.sexes[s]}
                    </ChoiceButton>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t.experience}</Label>
                <div className="flex flex-wrap gap-2">
                  {LEVELS.map((l) => (
                    <ChoiceButton key={l} selected={level === l} onClick={() => setLevel(l)}>
                      {t.experiences[l]}
                    </ChoiceButton>
                  ))}
                </div>
              </div>
              <Button className="w-full" onClick={nextFromBasics}>
                {t.next}
              </Button>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-2">
                <Label>{t.injuries}</Label>
                <div className="flex flex-wrap gap-2">
                  <ChoiceButton selected={injuries.length === 0} onClick={() => setInjuries([])}>
                    {t.noInjuries}
                  </ChoiceButton>
                  {INJURIES.map((i) => (
                    <ChoiceButton
                      key={i}
                      selected={injuries.includes(i)}
                      onClick={() => toggleInjury(i)}
                    >
                      {t.injuryAreas[i]}
                    </ChoiceButton>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t.flags}</Label>
                <div className="space-y-2">
                  <Toggle
                    id="bp"
                    label={t.hypertension}
                    checked={hasHypertension}
                    onChange={setHasHypertension}
                  />
                  <Toggle
                    id="heart"
                    label={t.heartCondition}
                    checked={hasHeartCondition}
                    onChange={setHasHeartCondition}
                  />
                  <Toggle
                    id="glaucoma"
                    label={t.glaucoma}
                    checked={hasGlaucoma}
                    onChange={setHasGlaucoma}
                  />
                  <Toggle
                    id="surgery"
                    label={t.recentSurgery}
                    checked={recentSurgery}
                    onChange={setRecentSurgery}
                  />
                  {recentSurgery && (
                    <Input
                      placeholder={t.surgeryNote}
                      value={surgeryNote}
                      onChange={(e) => setSurgeryNote(e.target.value)}
                    />
                  )}
                  <Toggle
                    id="pregnant"
                    label={t.pregnancy}
                    checked={isPregnant}
                    onChange={(v) => {
                      setIsPregnant(v);
                      if (!v) setTrimester(null);
                    }}
                  />
                  {isPregnant && (
                    <div className="flex items-center gap-2 pl-1">
                      <span className="text-sm text-muted-foreground">{t.trimester}:</span>
                      {[1, 2, 3].map((n) => (
                        <ChoiceButton
                          key={n}
                          selected={trimester === n}
                          onClick={() => setTrimester(n)}
                        >
                          {n}
                        </ChoiceButton>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="other">{t.otherConditions}</Label>
                <Input
                  id="other"
                  value={otherConditions}
                  onChange={(e) => setOtherConditions(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(0)}>
                  {t.back}
                </Button>
                <Button className="flex-1" onClick={nextFromHealth}>
                  {t.next}
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3">
                <Checkbox
                  checked={age13Confirmed}
                  onCheckedChange={(v) => setAge13Confirmed(v === true)}
                  className="mt-0.5"
                />
                <span className="text-sm">{t.age13Confirm}</span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3">
                <Checkbox
                  checked={healthDataConsent}
                  onCheckedChange={(v) => setHealthDataConsent(v === true)}
                  className="mt-0.5"
                />
                <span className="text-sm">{t.healthConsent}</span>
              </label>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  {t.back}
                </Button>
                <Button className="flex-1" onClick={() => void submit()} disabled={busy}>
                  {t.submit}
                </Button>
              </div>
            </>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </main>
  );
}
