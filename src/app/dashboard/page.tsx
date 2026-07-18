import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/i18n/dictionaries";

const dict = getDictionary("en");
const t = dict.dashboard;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Routes past login require completed intake (middleware can't do DB reads)
  const profile = await db.healthProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  if (!profile) redirect("/intake");

  return (
    <main className="flex min-h-screen justify-center bg-gradient-to-b from-emerald-50 to-white p-4 pt-10">
      <Card className="h-fit w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">
            {t.title}
            {session.user.name ? `, ${session.user.name}` : ""} 🙏
          </CardTitle>
          <CardDescription>{t.intakeDone}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Button asChild className="w-full bg-emerald-700 hover:bg-emerald-800">
            <a href="/chat">Start chatting 🧘</a>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <a href="/routine">My routines 🔥</a>
          </Button>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <Button variant="outline" type="submit">
              {t.signOut}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
