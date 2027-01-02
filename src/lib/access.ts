import "server-only";
import { redirect } from "next/navigation";
import { requireTenant, type TenantContext } from "@/lib/auth";
import {
  FEATURE_LABEL,
  isPlanFeature,
  planHasFeature,
  roleCanAccess,
  type Area,
  type Feature,
} from "@/lib/permissions";

/**
 * Loads the tenant context and blocks plans or roles without access to the area.
 * Pages and server actions use the same checks.
 */
export async function requireApp(area: Area = "dashboard"): Promise<TenantContext> {
  const session = await requireTenant();
  if (isPlanFeature(area) && !planHasFeature(session.tenant.plan_code, area)) {
    redirect(`/app/planos?recurso=${area}`);
  }
  if (!roleCanAccess(session.role, area)) {
    redirect("/app");
  }
  return session;
}

export function featureBlocked(plan: TenantContext["tenant"]["plan_code"], feature: Feature) {
  return {
    feature,
    label: FEATURE_LABEL[feature],
    plan,
  };
}
