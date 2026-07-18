import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

// Latest conversation with messages, for chat UI hydration.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const conversation = await db.conversation.findFirst({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          role: true,
          content: true,
          extractedJson: true,
          redFlagFired: true,
          createdAt: true,
        },
      },
    },
  });

  if (!conversation) return NextResponse.json({ conversation: null });

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      conditionId: conversation.conditionId,
      title: conversation.title,
      messages: conversation.messages,
    },
  });
}
