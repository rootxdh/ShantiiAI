import { ContentStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const styles: Record<ContentStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700 hover:bg-gray-100",
  IN_REVIEW: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  PUBLISHED: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  ARCHIVED: "bg-slate-200 text-slate-600 hover:bg-slate-200",
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  return <Badge className={cn("font-normal", styles[status])}>{status}</Badge>;
}
