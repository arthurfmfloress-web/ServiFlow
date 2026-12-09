"use server";

import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function requestPlanChangeAction(formData: FormData): Promise<void> {
  const session = await requireApp();
  requireRole(session, ["owner"]);
  const planCode = String(formData.get("plan") ?? "");
  if (!["inicial", "profissional", "empresarial"].includes(planCode)) return;

  const plan = await one<{ name: string }>("select name from plans where code = $1", [planCode]);
  if (!plan) return;

  await rows(
    `insert into subscription_events (id, tenant_id, kind, plan_code, status, payload)
     values ($1,$2,'plan_request',$3,'pending',$4::jsonb)`,
    [
      randomUUID(),
      session.tenant.id,
      planCode,
      JSON.stringify({ requested_by: session.email, current_plan: session.tenant.plan_code }),
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "solicitou",
    entity: "mudança de plano",
    detail: `Plano ${plan.name}`,
  });

  redirect("/app/planos?solicitado=1");
}
