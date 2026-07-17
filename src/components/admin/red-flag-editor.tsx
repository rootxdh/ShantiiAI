"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RedFlagSeverity } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export type RedFlagRow = {
  id: string;
  name: string;
  patterns: string[];
  message: string;
  severity: RedFlagSeverity;
  active: boolean;
};

type Draft = {
  name: string;
  patterns: string; // comma-separated
  message: string;
  severity: RedFlagSeverity;
  active: boolean;
};

const EMPTY: Draft = {
  name: "",
  patterns: "",
  message: "",
  severity: "SEE_DOCTOR",
  active: true,
};

const SEVERITY_STYLE: Record<RedFlagSeverity, string> = {
  SEE_DOCTOR: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  URGENT: "bg-orange-100 text-orange-800 hover:bg-orange-100",
  BLOCK_ADVICE: "bg-red-100 text-red-800 hover:bg-red-100",
};

// CRUD editor for red-flag rules of one scope (a condition, or global when
// conditionId is null).
export function RedFlagEditor({
  conditionId,
  rules,
}: {
  conditionId: string | null;
  rules: RedFlagRow[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit(rule?: RedFlagRow) {
    setError(null);
    if (rule) {
      setEditingId(rule.id);
      setDraft({
        name: rule.name,
        patterns: rule.patterns.join(", "),
        message: rule.message,
        severity: rule.severity,
        active: rule.active,
      });
    } else {
      setEditingId("new");
      setDraft(EMPTY);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    const payload = {
      conditionId,
      name: draft.name,
      patterns: draft.patterns.split(",").map((p) => p.trim()).filter(Boolean),
      message: draft.message,
      severity: draft.severity,
      active: draft.active,
    };
    const res = await fetch(
      editingId === "new" ? "/api/admin/red-flags" : `/api/admin/red-flags/${editingId}`,
      {
        method: editingId === "new" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setBusy(false);
    if (res.ok) {
      setEditingId(null);
      router.refresh();
    } else {
      setError("Save failed — name, at least one pattern, and message are required.");
    }
  }

  async function remove(id: string) {
    await fetch(`/api/admin/red-flags/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {rules.map((rule) => (
        <div key={rule.id} className="rounded-md border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{rule.name}</span>
            <Badge className={SEVERITY_STYLE[rule.severity]}>{rule.severity}</Badge>
            {!rule.active && <Badge variant="outline">inactive</Badge>}
            <span className="ml-auto flex gap-2">
              <Button size="sm" variant="outline" onClick={() => startEdit(rule)}>Edit</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => void remove(rule.id)}>
                Delete
              </Button>
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Patterns: {rule.patterns.join(", ")}
          </p>
          <p className="mt-1 text-sm">{rule.message}</p>
        </div>
      ))}

      {editingId ? (
        <div className="space-y-3 rounded-md border border-emerald-300 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Rule name *</Label>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select
                value={draft.severity}
                onValueChange={(x) => setDraft({ ...draft, severity: x as RedFlagSeverity })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.values(RedFlagSeverity).map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Detection patterns * (comma-separated keywords/phrases, incl. Hinglish)</Label>
            <Textarea
              rows={2}
              value={draft.patterns}
              onChange={(e) => setDraft({ ...draft, patterns: e.target.value })}
              placeholder="chest pain, seene mein dard"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Escalation message shown to user *</Label>
            <Textarea rows={3} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={draft.active}
              onCheckedChange={(x) => setDraft({ ...draft, active: x === true })}
            />
            Active
          </label>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => void save()} disabled={busy}>Save rule</Button>
            <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
            {error && <span className="text-sm text-destructive">{error}</span>}
          </div>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => startEdit()}>
          Add red-flag rule
        </Button>
      )}
    </div>
  );
}
