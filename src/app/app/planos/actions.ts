"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { createCheckoutPreference, mercadoPagoConfigured } from "@/lib/mercadopago";

const PLAN_CODES = ["inicial", "profissional", "empresarial"];

export async function requestPlanChangeAction(formData: FormData): Promise<void> {
  const session = await requireApp();
  requireRole(session, ["owner"]);
  const planCode = String(formData.get("plan") ?? "");
  if (!PLAN_CODES.includes(planCode)) return;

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

export async function startCheckoutAction(formData: FormData): Promise<void> {
  const session = await requireApp();
  requireRole(session, ["owner"]);
  const planCode = String(formData.get("plan") ?? "");
  if (!PLAN_CODES.includes(planCode)) return;

  if (!mercadoPagoConfigured()) {
    redirect("/app/planos?erro=config");
  }

  const plan = await one<{ name: string; price_cents: number }>(
    "select name, price_cents from plans where code = $1",
    [planCode],
  );
  if (!plan || plan.price_cents <= 0) {
    redirect("/app/planos?erro=plano");
  }

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  let initPoint: string;
  try {
    const preference = await createCheckoutPreference({
      tenantId: session.tenant.id,
      planCode,
      planName: plan.name,
      priceCents: plan.price_cents,
      payerEmail: session.email,
      origin,
    });
    initPoint = preference.initPoint;
    await rows(
      `insert into subscription_events (id, tenant_id, kind, plan_code, status, provider_ref, payload)
       values ($1,$2,'checkout_created',$3,'pending',$4,$5::jsonb)`,
      [
        randomUUID(),
        session.tenant.id,
        planCode,
        preference.preferenceId,
        JSON.stringify({ preference_id: preference.preferenceId }),
      ],
    );
  } catch (error) {
    console.error("[mercadopago] falha ao criar checkout", error);
    redirect("/app/planos?erro=provedor");
  }

  redirect(initPoint);
}
