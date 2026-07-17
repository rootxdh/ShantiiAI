"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  url,
  redirectTo,
  label = "Delete",
}: {
  url: string;
  redirectTo: string;
  label?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    const res = await fetch(url, { method: "DELETE" });
    if (res.ok) {
      router.push(redirectTo);
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Failed");
      setConfirming(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {confirming ? (
        <>
          <Button size="sm" variant="destructive" onClick={() => void doDelete()}>
            Confirm delete
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </>
      ) : (
        <Button size="sm" variant="outline" className="text-destructive" onClick={() => setConfirming(true)}>
          {label}
        </Button>
      )}
      {error && <span className="text-sm text-destructive">{error}</span>}
    </div>
  );
}
