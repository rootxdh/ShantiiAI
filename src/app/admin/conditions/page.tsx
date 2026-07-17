import Link from "next/link";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/admin/status-badge";

export default async function ConditionsPage() {
  const conditions = await db.condition.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, nameHindi: true, track: true, status: true,
      _count: { select: { protocols: true, redFlags: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Conditions ({conditions.length})</h1>
        <Button asChild>
          <Link href="/admin/conditions/new">New condition</Link>
        </Button>
      </div>
      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Track</TableHead>
              <TableHead>Protocols</TableHead>
              <TableHead>Red flags</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {conditions.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Link href={`/admin/conditions/${c.id}`} className="font-medium text-emerald-700 hover:underline">
                    {c.name}
                  </Link>
                  {c.nameHindi && <span className="ml-2 text-muted-foreground">{c.nameHindi}</span>}
                </TableCell>
                <TableCell>{c.track}</TableCell>
                <TableCell>{c._count.protocols}</TableCell>
                <TableCell>{c._count.redFlags}</TableCell>
                <TableCell><StatusBadge status={c.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
