"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExperienceLevel } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export type AsanaOption = { id: string; name: string; status: string };

export type ProtocolStepValues = {
  asanaId: string;
  durationSec: string; // form fields as strings; parsed on save
  reps: string;
  modification: string;
};

export type ProtocolFormValues = {
  level: ExperienceLevel;
  version: string;
  title: string;
  overview: string;
  durationMins: string;
  frequency: string;
  expectedTimeline: string;
  precautions: string;
  steps: ProtocolStepValues[];
};

const EMPTY: ProtocolFormValues = {
  level: "BEGINNER",
  version: "1",
  title: "",
  overview: "",
  durationMins: "15",
  frequency: "daily",
  expectedTimeline: "",
  precautions: "",
  steps: [],
};

export function ProtocolForm({
  protocolId,
  conditionId,
  asanas,
  initial,
}: {
  protocolId?: string;
  conditionId: string;
  asanas: AsanaOption[];
  initial?: ProtocolFormValues;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProtocolFormValues>(initial ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ProtocolFormValues>(key: K, value: ProtocolFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  function updateStep(i: number, patch: Partial<ProtocolStepValues>) {
    setV((prev) => ({
      ...prev,
      steps: prev.steps.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    }));
  }

  function moveStep(i: number, dir: -1 | 1) {
    setV((prev) => {
      const steps = [...prev.steps];
      const j = i + dir;
      if (j < 0 || j >= steps.length) return prev;
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...prev, steps };
    });
  }

  function addStep() {
    if (asanas.length === 0) return;
    setV((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        { asanaId: asanas[0].id, durationSec: "60", reps: "", modification: "" },
      ],
    }));
  }

  function removeStep(i: number) {
    setV((prev) => ({ ...prev, steps: prev.steps.filter((_, idx) => idx !== i) }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    const payload = {
      conditionId,
      level: v.level,
      version: parseInt(v.version, 10) || 1,
      title: v.title,
      overview: v.overview,
      durationMins: parseInt(v.durationMins, 10) || 0,
      frequency: v.frequency,
      expectedTimeline: v.expectedTimeline || null,
      precautions: v.precautions,
      steps: v.steps.map((s) => ({
        asanaId: s.asanaId,
        durationSec: s.durationSec ? parseInt(s.durationSec, 10) : null,
        reps: s.reps ? parseInt(s.reps, 10) : null,
        modification: s.modification || null,
      })),
    };
    const res = await fetch(
      protocolId ? `/api/admin/protocols/${protocolId}` : "/api/admin/protocols",
      {
        method: protocolId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setBusy(false);
    if (res.ok) {
      if (!protocolId) {
        const { id } = await res.json();
        router.push(`/admin/protocols/${id}`);
      }
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(
        body.error === "LEVEL_VERSION_EXISTS"
          ? "A protocol with this level + version already exists for the condition."
          : "Save failed — title, overview, precautions, and at least one step are required."
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Title *</Label>
          <Input value={v.title} onChange={(e) => set("title", e.target.value)} />
        </div>
        <div className="flex gap-4">
          <div className="flex-1 space-y-1.5">
            <Label>Level</Label>
            <Select value={v.level} onValueChange={(x) => set("level", x as ExperienceLevel)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.values(ExperienceLevel).map((l) => (
                  <SelectItem key={l} value={l}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-24 space-y-1.5">
            <Label>Version</Label>
            <Input type="number" min={1} value={v.version} onChange={(e) => set("version", e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Total duration (minutes) *</Label>
          <Input type="number" min={1} value={v.durationMins} onChange={(e) => set("durationMins", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Frequency *</Label>
          <Input value={v.frequency} onChange={(e) => set("frequency", e.target.value)} placeholder='daily / "5x per week"' />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Overview *</Label>
        <Textarea rows={2} value={v.overview} onChange={(e) => set("overview", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Expected timeline</Label>
        <Input
          value={v.expectedTimeline}
          onChange={(e) => set("expectedTimeline", e.target.value)}
          placeholder="Many people notice improved comfort within 2–4 weeks (use supportive language)"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Precautions * (shown before every session)</Label>
        <Textarea rows={3} value={v.precautions} onChange={(e) => set("precautions", e.target.value)} />
      </div>

      <div className="space-y-2">
        <Label>Steps * (order = position in list)</Label>
        {v.steps.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border p-2">
            <span className="w-6 text-center text-sm text-muted-foreground">{i + 1}</span>
            <div className="min-w-48 flex-1">
              <Select value={s.asanaId} onValueChange={(x) => updateStep(i, { asanaId: x })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {asanas.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}{a.status !== "PUBLISHED" ? ` (${a.status})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              className="w-24"
              type="number"
              placeholder="sec"
              value={s.durationSec}
              onChange={(e) => updateStep(i, { durationSec: e.target.value })}
            />
            <Input
              className="w-20"
              type="number"
              placeholder="reps"
              value={s.reps}
              onChange={(e) => updateStep(i, { reps: e.target.value })}
            />
            <Input
              className="min-w-40 flex-1"
              placeholder="Modification note"
              value={s.modification}
              onChange={(e) => updateStep(i, { modification: e.target.value })}
            />
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => moveStep(i, -1)} disabled={i === 0}>↑</Button>
              <Button size="sm" variant="outline" onClick={() => moveStep(i, 1)} disabled={i === v.steps.length - 1}>↓</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => removeStep(i)}>✕</Button>
            </div>
          </div>
        ))}
        <Button size="sm" variant="outline" onClick={addStep}>Add step</Button>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={() => void save()} disabled={busy}>
          {protocolId ? "Save changes" : "Create protocol"}
        </Button>
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  );
}
