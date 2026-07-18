"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/i18n/lang-context";
import { LanguageToggle } from "@/components/language-toggle";
import { cn } from "@/lib/utils";

type Routine = {
  id: string;
  status: "ACTIVE" | "PAUSED";
  protocol: { title: string; durationMins: number; frequency: string; stepCount: number };
  condition: { name: string; slug: string };
  todayLogged: boolean;
  streak: number;
  totalSessions: number;
};

type CheckIn = { id: string; question: string } | null;

const FEEDBACK = ["TOO_EASY", "JUST_RIGHT", "TOO_HARD", "FELT_PAIN"] as const;

function LogForm({
  routine,
  onDone,
}: {
  routine: Routine;
  onDone: (paused: boolean, checkIn: CheckIn) => void;
}) {
  const t = useDict().routine;
  const [duration, setDuration] = useState(String(routine.protocol.durationMins));
  const [feedback, setFeedback] = useState<(typeof FEEDBACK)[number] | null>(null);
  const [pain, setPain] = useState(0);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/api/routine/${routine.id}/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMins: parseInt(duration, 10) || undefined,
          feedback: feedback ?? undefined,
          painLevel: feedback === "FELT_PAIN" || pain > 0 ? pain : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onDone(data.paused, data.checkIn ?? null);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-md border border-emerald-200 bg-emerald-50/40 p-3">
      <div className="space-y-1.5">
        <Label>{t.durationLabel}</Label>
        <Input
          type="number"
          min={1}
          className="w-28 bg-white"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label>{t.feedbackLabel}</Label>
        <div className="flex flex-wrap gap-2">
          {FEEDBACK.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFeedback(feedback === f ? null : f)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm",
                feedback === f
                  ? f === "FELT_PAIN"
                    ? "border-red-500 bg-red-500 text-white"
                    : "border-emerald-600 bg-emerald-600 text-white"
                  : "border-input bg-white hover:bg-muted"
              )}
            >
              {t.feedback[f]}
            </button>
          ))}
        </div>
      </div>
      {(feedback === "FELT_PAIN" || feedback === "TOO_HARD") && (
        <div className="space-y-1.5">
          <Label>{t.painLabel}</Label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={10}
              value={pain}
              onChange={(e) => setPain(parseInt(e.target.value, 10))}
              className="w-48 accent-emerald-700"
            />
            <span className="text-sm font-medium">{pain}</span>
          </div>
        </div>
      )}
      <Button size="sm" onClick={() => void save()} disabled={busy}>
        {t.save}
      </Button>
    </div>
  );
}

export default function RoutinePage() {
  const t = useDict().routine;
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [checkIn, setCheckIn] = useState<CheckIn>(null);
  const [checkInNote, setCheckInNote] = useState<string | null>(null);
  const [logging, setLogging] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/routine");
    if (res.ok) {
      const data = await res.json();
      setRoutines(data.routines);
      setCheckIn(data.pendingCheckIn);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function answerCheckIn(answer: "better" | "same" | "worse") {
    if (!checkIn || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/checkin/${checkIn.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      if (res.ok) {
        setCheckIn(null);
        setCheckInNote(answer === "better" ? t.checkInBetterNote : answer === "worse" ? t.checkInWorseNote : null);
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  async function routineAction(id: string, action: "resume" | "discontinue") {
    setBusy(true);
    try {
      await fetch(`/api/routine/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-4 bg-gradient-to-b from-emerald-50 to-white p-4 pt-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-emerald-900">{t.title}</h1>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Button asChild variant="outline" size="sm">
            <Link href="/chat">{t.goChat}</Link>
          </Button>
        </div>
      </div>

      {checkIn && (
        <Card className="border-amber-300 bg-amber-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t.checkInTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">{checkIn.question}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void answerCheckIn("better")} disabled={busy}>
                {t.checkInBetter}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void answerCheckIn("same")} disabled={busy}>
                {t.checkInSame}
              </Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => void answerCheckIn("worse")} disabled={busy}>
                {t.checkInWorse}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {checkInNote && (
        <div className="rounded-md border border-emerald-200 bg-white p-3 text-sm">{checkInNote}</div>
      )}

      {loaded && routines.length === 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <p className="text-sm text-muted-foreground">{t.empty}</p>
            <Button asChild>
              <Link href="/chat">{t.goChat}</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {routines.map((r) => (
        <Card key={r.id} className={cn(r.status === "PAUSED" && "border-amber-300")}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              {r.protocol.title}
              {r.status === "PAUSED" && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-normal text-amber-800">
                  {t.paused}
                </span>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {r.condition.name} · {r.protocol.frequency} · {r.protocol.durationMins} min ·{" "}
              {t.totalSessions(r.totalSessions)}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium text-orange-600">🔥 {t.streak(r.streak)}</span>
              {r.todayLogged && <span className="text-emerald-700">{t.todayDone}</span>}
            </div>

            {r.status === "PAUSED" ? (
              <>
                <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">{t.pausedNote}</p>
                <Button size="sm" variant="outline" onClick={() => void routineAction(r.id, "resume")} disabled={busy}>
                  {t.resume}
                </Button>
              </>
            ) : logging === r.id ? (
              <>
                <LogForm
                  routine={r}
                  onDone={(paused, ci) => {
                    setLogging(null);
                    if (ci) setCheckIn(ci);
                    void load();
                  }}
                />
                <button className="text-xs text-muted-foreground underline" onClick={() => setLogging(null)}>
                  {t.cancel}
                </button>
              </>
            ) : (
              !r.todayLogged && (
                <Button size="sm" onClick={() => setLogging(r.id)}>
                  {t.logToday}
                </Button>
              )
            )}
          </CardContent>
        </Card>
      ))}
    </main>
  );
}
