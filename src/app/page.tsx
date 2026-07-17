import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/i18n/dictionaries";

const dict = getDictionary("en");

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-emerald-50 to-white p-8 text-center">
      <h1 className="text-5xl font-semibold tracking-tight text-emerald-900">
        {dict.brand}
      </h1>
      <p className="max-w-md text-lg text-muted-foreground">{dict.tagline}</p>
      <p className="max-w-md text-sm text-muted-foreground">
        Tell us what&apos;s troubling you — back pain, poor sleep, stress — and
        get a therapist-vetted yoga routine, personalised with safety checks
        for your body. Yoga supports wellbeing; it does not replace medical
        care.
      </p>
      <Button asChild size="lg" className="bg-emerald-700 hover:bg-emerald-800">
        <Link href="/login">Get started</Link>
      </Button>
    </main>
  );
}
