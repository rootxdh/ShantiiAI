import { ConditionForm } from "@/components/admin/condition-form";

export default function NewConditionPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">New condition</h1>
      <div className="rounded-lg border bg-background p-6">
        <ConditionForm />
      </div>
    </div>
  );
}
