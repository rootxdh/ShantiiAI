import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProtocolForm } from "@/components/admin/protocol-form";
import { StatusActions } from "@/components/admin/status-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { DeleteButton } from "@/components/admin/delete-button";

export default async function EditProtocolPage({ params }: { params: { id: string } }) {
  const [protocol, asanas] = await Promise.all([
    db.protocol.findUnique({
      where: { id: params.id },
      include: {
        condition: { select: { id: true, name: true } },
        steps: { orderBy: { order: "asc" } },
      },
    }),
    db.asana.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, status: true },
    }),
  ]);
  if (!protocol) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          {protocol.title} <StatusBadge status={protocol.status} />
        </h1>
        <DeleteButton url={`/api/admin/protocols/${protocol.id}`} redirectTo={`/admin/conditions/${protocol.condition.id}`} />
      </div>
      <p className="text-sm text-muted-foreground">
        Condition:{" "}
        <Link href={`/admin/conditions/${protocol.condition.id}`} className="text-emerald-700 hover:underline">
          {protocol.condition.name}
        </Link>
        {protocol.reviewedAt && (
          <> · Reviewed {protocol.reviewedAt.toLocaleDateString("en-IN")}{protocol.reviewNote ? ` — "${protocol.reviewNote}"` : ""}</>
        )}
      </p>
      <StatusActions entity="protocol" id={protocol.id} status={protocol.status} />
      <div className="rounded-lg border bg-background p-6">
        <ProtocolForm
          protocolId={protocol.id}
          conditionId={protocol.condition.id}
          asanas={asanas}
          initial={{
            level: protocol.level,
            version: String(protocol.version),
            title: protocol.title,
            overview: protocol.overview,
            durationMins: String(protocol.durationMins),
            frequency: protocol.frequency,
            expectedTimeline: protocol.expectedTimeline ?? "",
            precautions: protocol.precautions,
            steps: protocol.steps.map((s) => ({
              asanaId: s.asanaId,
              durationSec: s.durationSec ? String(s.durationSec) : "",
              reps: s.reps ? String(s.reps) : "",
              modification: s.modification ?? "",
            })),
          }}
        />
      </div>
    </div>
  );
}
