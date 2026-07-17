"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";

const ACTIONS: Record<ContentStatus, { action: string; label: string; variant?: "default" | "outline" | "destructive" }[]> = {
  DRAFT: [{ action: "submit", label: "Submit for review" }],
  IN_REVIEW: [
    { action: "publish", label: "Publish" },
    { action: "reject", label: "Send back to draft", variant: "outline" },
  ],
  PUBLISHED: [{ action: "archive", label: "Archive", variant: "outline" }],
  ARCHIVED: [{ action: "restore", label: "Restore to draft", variant: "outline" }],
};

export function StatusActions({
  entity,
  id,
  status,
}: {
  entity: "asana" | "condition" | "protocol";
  id: string;
  status: ContentStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: string) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, id, action }),
    });
    setBusy(false);
    if (res.ok) {
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(
        body.error === "UNPUBLISHED_ASANAS"
          ? `Publish blocked — unpublished asanas: ${body.asanas.join(", ")}`
          : (body.error ?? "Failed")
      );
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {ACTIONS[status].map((a) => (
        <Button
          key={a.action}
          size="sm"
          variant={a.variant ?? "default"}
          disabled={busy}
          onClick={() => void run(a.action)}
        >
          {a.label}
        </Button>
      ))}
      {error && <span className="text-sm text-destructive">{error}</span>}
    </div>
  );
}
