import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConditionForm } from "@/components/admin/condition-form";
import { RedFlagEditor } from "@/components/admin/red-flag-editor";
import { StatusActions } from "@/components/admin/status-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { DeleteButton } from "@/components/admin/delete-button";

export default async function ConditionDetailPage({ params }: { params: { id: string } }) {
  const condition = await db.condition.findUnique({
    where: { id: params.id },
    include: {
      redFlags: { orderBy: { name: "asc" } },
      protocols: {
        orderBy: [{ level: "asc" }, { version: "asc" }],
        select: { id: true, title: true, level: true, version: true, status: true },
      },
    },
  });
  if (!condition) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          {condition.name} <StatusBadge status={condition.status} />
        </h1>
        <DeleteButton url={`/api/admin/conditions/${condition.id}`} redirectTo="/admin/conditions" />
      </div>
      <StatusActions entity="condition" id={condition.id} status={condition.status} />

      <Card>
        <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
        <CardContent>
          <ConditionForm
            conditionId={condition.id}
            initial={{
              slug: condition.slug,
              name: condition.name,
              nameHindi: condition.nameHindi ?? "",
              track: condition.track,
              description: condition.description,
              aliases: condition.aliases.join(", "),
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Protocols</CardTitle>
          <Button asChild size="sm">
            <Link href={`/admin/protocols/new?conditionId=${condition.id}`}>New protocol</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {condition.protocols.length === 0 ? (
            <p className="text-sm text-muted-foreground">No protocols yet.</p>
          ) : (
            <ul className="space-y-2">
              {condition.protocols.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <Link href={`/admin/protocols/${p.id}`} className="text-emerald-700 hover:underline">
                    {p.title}
                  </Link>
                  <span className="text-muted-foreground">
                    {p.level} · v{p.version}
                  </span>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Red-flag rules (this condition)</CardTitle>
        </CardHeader>
        <CardContent>
          <RedFlagEditor conditionId={condition.id} rules={condition.redFlags} />
        </CardContent>
      </Card>
    </div>
  );
}
