import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";

const bodySchema = z.object({ language: z.enum(["en", "hi"]) });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  // Cookie is the UI source of truth; persist to the user when logged in so
  // the preference follows them (and future WhatsApp messages use it).
  const session = await auth();
  if (session?.user?.id) {
    await db.user.update({
      where: { id: session.user.id },
      data: { language: parsed.data.language },
    });
  }
  return NextResponse.json({ ok: true });
}
