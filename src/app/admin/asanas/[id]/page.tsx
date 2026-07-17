import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { AsanaForm } from "@/components/admin/asana-form";
import { StatusActions } from "@/components/admin/status-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { DeleteButton } from "@/components/admin/delete-button";

export default async function EditAsanaPage({ params }: { params: { id: string } }) {
  const asana = await db.asana.findUnique({
    where: { id: params.id },
    include: { contraindications: true },
  });
  if (!asana) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          {asana.name} <StatusBadge status={asana.status} />
        </h1>
        <DeleteButton url={`/api/admin/asanas/${asana.id}`} redirectTo="/admin/asanas" />
      </div>
      <StatusActions entity="asana" id={asana.id} status={asana.status} />
      <div className="rounded-lg border bg-background p-6">
        <AsanaForm
          asanaId={asana.id}
          initial={{
            slug: asana.slug,
            name: asana.name,
            englishName: asana.englishName ?? "",
            hindiName: asana.hindiName ?? "",
            category: asana.category,
            difficulty: asana.difficulty,
            instructions: asana.instructions,
            breathingCues: asana.breathingCues ?? "",
            imageUrl: asana.imageUrl ?? "",
            videoUrl: asana.videoUrl ?? "",
            contraindications: asana.contraindications.map((c) => ({
              flag: c.flag,
              note: c.note ?? "",
            })),
          }}
        />
      </div>
    </div>
  );
}
