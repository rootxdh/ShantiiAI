import { AsanaForm } from "@/components/admin/asana-form";

export default function NewAsanaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">New asana</h1>
      <div className="rounded-lg border bg-background p-6">
        <AsanaForm />
      </div>
    </div>
  );
}
