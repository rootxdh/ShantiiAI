import Link from "next/link";
import { cookies } from "next/headers";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/language-toggle";
import { getDictionary, type Lang } from "@/i18n/dictionaries";

export default function Home() {
  const lang: Lang = cookies().get("lang")?.value === "hi" ? "hi" : "en";
  const dict = getDictionary(lang);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-emerald-50 to-white p-8 text-center">
      <LanguageToggle className="absolute right-4 top-4" />
      <h1 className="text-5xl font-semibold tracking-tight text-emerald-900">
        {dict.brand}
      </h1>
      <p className="max-w-md text-lg text-muted-foreground">{dict.tagline}</p>
      <p className="max-w-md text-sm text-muted-foreground">{dict.home.blurb}</p>
      <Button asChild size="lg" className="bg-emerald-700 hover:bg-emerald-800">
        <Link href="/login">{dict.home.cta}</Link>
      </Button>
    </main>
  );
}
