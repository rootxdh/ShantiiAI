"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AsanaCategory, ContraindicationFlag, ExperienceLevel } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export type AsanaFormValues = {
  slug: string;
  name: string;
  englishName: string;
  hindiName: string;
  category: AsanaCategory;
  difficulty: ExperienceLevel;
  instructions: string;
  breathingCues: string;
  imageUrl: string;
  videoUrl: string;
  contraindications: { flag: ContraindicationFlag; note: string }[];
};

const EMPTY: AsanaFormValues = {
  slug: "",
  name: "",
  englishName: "",
  hindiName: "",
  category: "ASANA",
  difficulty: "BEGINNER",
  instructions: "",
  breathingCues: "",
  imageUrl: "",
  videoUrl: "",
  contraindications: [],
};

const ALL_FLAGS = Object.values(ContraindicationFlag);

export function AsanaForm({
  asanaId,
  initial,
}: {
  asanaId?: string;
  initial?: AsanaFormValues;
}) {
  const router = useRouter();
  const [v, setV] = useState<AsanaFormValues>(initial ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof AsanaFormValues>(key: K, value: AsanaFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  function toggleFlag(flag: ContraindicationFlag) {
    setV((prev) => {
      const has = prev.contraindications.some((c) => c.flag === flag);
      return {
        ...prev,
        contraindications: has
          ? prev.contraindications.filter((c) => c.flag !== flag)
          : [...prev.contraindications, { flag, note: "" }],
      };
    });
  }

  function setNote(flag: ContraindicationFlag, note: string) {
    setV((prev) => ({
      ...prev,
      contraindications: prev.contraindications.map((c) =>
        c.flag === flag ? { ...c, note } : c
      ),
    }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    const payload = {
      slug: v.slug,
      name: v.name,
      englishName: v.englishName || null,
      hindiName: v.hindiName || null,
      category: v.category,
      difficulty: v.difficulty,
      instructions: v.instructions,
      breathingCues: v.breathingCues || null,
      imageUrl: v.imageUrl || null,
      videoUrl: v.videoUrl || null,
      contraindications: v.contraindications.map((c) => ({
        flag: c.flag,
        note: c.note || null,
      })),
    };
    const res = await fetch(asanaId ? `/api/admin/asanas/${asanaId}` : "/api/admin/asanas", {
      method: asanaId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (res.ok) {
      if (!asanaId) {
        const { id } = await res.json();
        router.push(`/admin/asanas/${id}`);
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
          <Label>Name (Sanskrit) *</Label>
          <Input value={v.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Slug *</Label>
          <Input value={v.slug} onChange={(e) => set("slug", e.target.value)} placeholder="bhujangasana" />
        </div>
        <div className="space-y-1.5">
          <Label>English name</Label>
          <Input value={v.englishName} onChange={(e) => set("englishName", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Hindi name</Label>
          <Input value={v.hindiName} onChange={(e) => set("hindiName", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select value={v.category} onValueChange={(x) => set("category", x as AsanaCategory)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.values(AsanaCategory).map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Difficulty</Label>
          <Select value={v.difficulty} onValueChange={(x) => set("difficulty", x as ExperienceLevel)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.values(ExperienceLevel).map((l) => (
                <SelectItem key={l} value={l}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Image URL (Cloudinary)</Label>
          <Input value={v.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Video URL</Label>
          <Input value={v.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Instructions (markdown, step-by-step) *</Label>
        <Textarea rows={6} value={v.instructions} onChange={(e) => set("instructions", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Breathing cues</Label>
        <Textarea rows={2} value={v.breathingCues} onChange={(e) => set("breathingCues", e.target.value)} />
      </div>

      <div className="space-y-2">
        <Label>Contraindications (safety-critical — filtered programmatically)</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {ALL_FLAGS.map((flag) => {
            const entry = v.contraindications.find((c) => c.flag === flag);
            return (
              <div key={flag} className="rounded-md border p-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={!!entry} onCheckedChange={() => toggleFlag(flag)} />
                  {flag}
                </label>
                {entry && (
                  <Input
                    className="mt-2"
                    placeholder="Note (e.g. modification or why)"
                    value={entry.note}
                    onChange={(e) => setNote(flag, e.target.value)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={() => void save()} disabled={busy}>
          {asanaId ? "Save changes" : "Create asana"}
        </Button>
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  );
}
