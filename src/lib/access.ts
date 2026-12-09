import "server-only";
import { redirect } from "next/navigation";
import { requireTenant, type TenantContext } from "@/lib/auth";
import { FEATURE_LABEL, planHasFeature, type Feature } from "@/lib/permissions";

/** Loads the tenant context and blocks plans without the requested module. */
export async function requireApp(feature?: Feature): Promise<TenantContext> {
  const session = await requireTenant();
  if (feature && !planHasFeature(session.tenant.plan_code, feature)) {
    redirect(`/app/planos?recurso=${feature}`);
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
