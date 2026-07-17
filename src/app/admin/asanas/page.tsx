import Link from "next/link";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/admin/status-badge";

export default async function AsanasPage() {
  const asanas = await db.asana.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, englishName: true, category: true,
      difficulty: true, status: true,
      _count: { select: { contraindications: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Asanas ({asanas.length})</h1>
        <Button asChild>
          <Link href="/admin/asanas/new">New asana</Link>
        </Button>
      </div>
      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Difficulty</TableHead>
              <TableHead>Contraindications</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {asanas.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <Link href={`/admin/asanas/${a.id}`} className="font-medium text-emerald-700 hover:underline">
                    {a.name}
                  </Link>
                  {a.englishName && (
                    <span className="ml-2 text-muted-foreground">{a.englishName}</span>
                  )}
                </TableCell>
                <TableCell>{a.category}</TableCell>
                <TableCell>{a.difficulty}</TableCell>
                <TableCell>{a._count.contraindications}</TableCell>
                <TableCell><StatusBadge status={a.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
