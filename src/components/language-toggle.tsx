"use client";

import { useRouter } from "next/navigation";
import { useLang } from "@/i18n/lang-context";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

// EN | हिं switch: sets the lang cookie (source of truth for the UI) and
// persists the preference to the user record when logged in.
export function LanguageToggle({ className }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();

  function setLang(next: Lang) {
    if (next === lang) return;
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    void fetch("/api/user/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: next }),
    }).catch(() => {});
    router.refresh();
  }

  return (
    <div className={cn("flex overflow-hidden rounded-full border text-xs", className)}>
      {(
        [
          ["en", "EN"],
          ["hi", "हिं"],
        ] as [Lang, string][]
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => setLang(value)}
          className={cn(
            "px-2.5 py-1",
            lang === value
              ? "bg-emerald-700 font-medium text-white"
              : "bg-white text-muted-foreground hover:bg-muted"
          )}
          aria-pressed={lang === value}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
