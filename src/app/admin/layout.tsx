import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffUser } from "@/lib/staff";

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/asanas", label: "Asanas" },
  { href: "/admin/conditions", label: "Conditions" },
  { href: "/admin/red-flags", label: "Global red flags" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await getStaffUser();
  if (!staff) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Link href="/admin" className="font-semibold text-emerald-800">
            ShantiiAI Admin
          </Link>
          <nav className="flex gap-4 text-sm">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="text-muted-foreground hover:text-foreground"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto text-xs text-muted-foreground">
            {staff.name ?? "Staff"} · {staff.role}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
