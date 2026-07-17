import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/admin/status-badge";

export default async function AdminOverview() {
  const [asanaCounts, conditionCounts, protocolCounts, inReview] =
    await Promise.all([
      db.asana.groupBy({ by: ["status"], _count: true }),
      db.condition.groupBy({ by: ["status"], _count: true }),
      db.protocol.groupBy({ by: ["status"], _count: true }),
      Promise.all([
        db.asana.findMany({
          where: { status: ContentStatus.IN_REVIEW },
          select: { id: true, name: true },
        }),
        db.condition.findMany({
          where: { status: ContentStatus.IN_REVIEW },
          select: { id: true, name: true },
        }),
        db.protocol.findMany({
          where: { status: ContentStatus.IN_REVIEW },
          select: { id: true, title: true },
        }),
      ]),
    ]);

  const summarize = (rows: { status: ContentStatus; _count: number }[]) =>
    rows.map((r) => `${r._count} ${r.status.toLowerCase().replace("_", " ")}`).join(" · ") ||
    "none";

  const [asanasInReview, conditionsInReview, protocolsInReview] = inReview;
  const reviewQueue = [
    ...asanasInReview.map((a) => ({ label: a.name, href: `/admin/asanas/${a.id}` })),
    ...conditionsInReview.map((c) => ({ label: c.name, href: `/admin/conditions/${c.id}` })),
    ...protocolsInReview.map((p) => ({ label: p.title, href: `/admin/protocols/${p.id}` })),
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Content overview</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              <Link href="/admin/asanas" className="hover:underline">Asanas</Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {summarize(asanaCounts)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              <Link href="/admin/conditions" className="hover:underline">Conditions</Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {summarize(conditionCounts)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Protocols</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {summarize(protocolCounts)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            Review queue <StatusBadge status={ContentStatus.IN_REVIEW} />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reviewQueue.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing waiting for review.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {reviewQueue.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-emerald-700 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
