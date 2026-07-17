import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProtocolForm } from "@/components/admin/protocol-form";

export default async function NewProtocolPage({
  searchParams,
}: {
  searchParams: { conditionId?: string };
}) {
  const conditionId = searchParams.conditionId;
  if (!conditionId) notFound();

  const [condition, asanas] = await Promise.all([
    db.condition.findUnique({ where: { id: conditionId }, select: { id: true, name: true } }),
    db.asana.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, status: true },
    }),
  ]);
  if (!condition) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">
        New protocol —{" "}
        <Link href={`/admin/conditions/${condition.id}`} className="text-emerald-700 hover:underline">
          {condition.name}
        </Link>
      </h1>
      <div className="rounded-lg border bg-background p-6">
        <ProtocolForm conditionId={condition.id} asanas={asanas} />
      </div>
    </div>
  );
}
