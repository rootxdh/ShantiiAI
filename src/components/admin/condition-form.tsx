"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConditionTrack } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export type ConditionFormValues = {
  slug: string;
  name: string;
  nameHindi: string;
  track: ConditionTrack;
  description: string;
  aliases: string; // comma-separated in the form
};

const EMPTY: ConditionFormValues = {
  slug: "",
  name: "",
  nameHindi: "",
  track: "MUSCULOSKELETAL",
  description: "",
  aliases: "",
};

export function ConditionForm({
  conditionId,
  initial,
}: {
  conditionId?: string;
  initial?: ConditionFormValues;
}) {
  const router = useRouter();
  const [v, setV] = useState<ConditionFormValues>(initial ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ConditionFormValues>(key: K, value: ConditionFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  async function save() {
    setBusy(true);
    setError(null);
    const payload = {
      slug: v.slug,
      name: v.name,
      nameHindi: v.nameHindi || null,
      track: v.track,
      description: v.description,
      aliases: v.aliases.split(",").map((a) => a.trim()).filter(Boolean),
    };
    const res = await fetch(
      conditionId ? `/api/admin/conditions/${conditionId}` : "/api/admin/conditions",
      {
        method: conditionId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setBusy(false);
    if (res.ok) {
      if (!conditionId) {
        const { id } = await res.json();
        router.push(`/admin/conditions/${id}`);
      }
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error === "SLUG_TAKEN" ? "That slug is already in use." : "Save failed — check required fields.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Name *</Label>
          <Input value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Lower Back Pain" />
        </div>
        <div className="space-y-1.5">
          <Label>Slug * (used in URLs)</Label>
          <Input value={v.slug} onChange={(e) => set("slug", e.target.value)} placeholder="lower-back-pain" />
        </div>
        <div className="space-y-1.5">
          <Label>Hindi name</Label>
          <Input value={v.nameHindi} onChange={(e) => set("nameHindi", e.target.value)} placeholder="कमर दर्द" />
        </div>
        <div className="space-y-1.5">
          <Label>Track</Label>
          <Select value={v.track} onValueChange={(x) => set("track", x as ConditionTrack)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.values(ConditionTrack).map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Description *</Label>
        <Textarea rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Aliases (comma-separated — phrases users type, incl. Hinglish)</Label>
        <Textarea
          rows={2}
          value={v.aliases}
          onChange={(e) => set("aliases", e.target.value)}
          placeholder="kamar dard, back pain, lumbar pain"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={() => void save()} disabled={busy}>
          {conditionId ? "Save changes" : "Create condition"}
        </Button>
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  );
}
