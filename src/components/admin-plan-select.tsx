"use client";

import { useFormStatus } from "react-dom";
import { setTenantPlanAction } from "@/app/admin/actions";
import type { Plan } from "@/lib/types";

function PlanSelect({ plans, current }: { plans: Plan[]; current: string }) {
  const { pending } = useFormStatus();
  return (
    <select
      name="plan"
      defaultValue={current}
      disabled={pending}
      aria-label="Alterar plano da empresa"
      title="Alterar plano"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
      className="h-8 w-full max-w-[9.5rem] rounded-lg border border-line bg-surface px-2 pr-6 text-xs font-medium text-ink transition focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none disabled:opacity-60"
    >
      {plans.map((plan) => (
        <option key={plan.code} value={plan.code}>
          {plan.name}
        </option>
      ))}
    </select>
  );
}

/** Dropdown that saves the plan as soon as the admin picks another option. */
export function PlanSelectForm({
  tenantId,
  current,
  plans,
}: {
  tenantId: string;
  current: string;
  plans: Plan[];
}) {
  return (
    <form action={setTenantPlanAction} className="inline-flex">
      <input type="hidden" name="id" value={tenantId} />
      <PlanSelect plans={plans} current={current} />
    </form>
  );
}
