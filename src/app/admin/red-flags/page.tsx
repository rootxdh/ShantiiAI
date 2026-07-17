import { db } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RedFlagEditor } from "@/components/admin/red-flag-editor";

export default async function GlobalRedFlagsPage() {
  const rules = await db.redFlagRule.findMany({
    where: { conditionId: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Global red flags</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rules applied to every conversation</CardTitle>
          <CardDescription>
            These fire before any advice is generated, regardless of condition —
            e.g. chest pain, suicidal ideation. BLOCK_ADVICE means the response
            contains no yoga content at all.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RedFlagEditor conditionId={null} rules={rules} />
        </CardContent>
      </Card>
    </div>
  );
}
