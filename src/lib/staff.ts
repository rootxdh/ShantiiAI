import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const STAFF_ROLES: Role[] = [Role.ADMIN, Role.THERAPIST_REVIEWER];

export type StaffUser = { id: string; role: Role; name: string | null };

// Fresh DB read on every call so role changes apply without re-login.
export async function getStaffUser(): Promise<StaffUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, name: true, deletedAt: true },
  });
  if (!user || user.deletedAt || !STAFF_ROLES.includes(user.role)) return null;
  return { id: user.id, role: user.role, name: user.name };
}

// For API routes: returns the staff user or a ready-made error response.
export async function requireStaff(): Promise<
  { user: StaffUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getStaffUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }),
    };
  }
  return { user };
}
