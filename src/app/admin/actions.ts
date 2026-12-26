"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import type { FormState } from "@/lib/validation";
import { parseMoneyToCents } from "@/lib/format";

const STATUSES = ["trialing", "active", "past_due", "canceled", "suspended"];

export async function setTenantPlanAction(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const tenantId = String(formData.get("id") ?? "");
  const planCode = String(formData.get("plan") ?? "");
  const plan = await one<{ name: string }>("select name from plans where code = $1", [planCode]);
  if (!plan) return;

  const tenant = await one<{ name: string }>("select name from tenants where id = $1", [tenantId]);
  if (!tenant) return;

  await rows("update tenants set plan_code = $1 where id = $2", [planCode, tenantId]);
  await rows(
    `insert into subscription_events (id, tenant_id, kind, plan_code, status, payload)
     values ($1,$2,'manual_change',$3,'done',$4::jsonb)`,
    [randomUUID(), tenantId, planCode, JSON.stringify({ by: admin.email })],
  );
  await logActivity({
    tenantId,
    userId: admin.id,
    action: "alterou plano de",
    entity: "empresa",
    entityId: tenantId,
    detail: `${tenant.name} → ${plan.name}`,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/empresas");
  revalidatePath(`/admin/empresas/${tenantId}`);
}

export async function setTenantStatusAction(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const tenantId = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!STATUSES.includes(status)) return;

  const tenant = await one<{ name: string }>("select name from tenants where id = $1", [tenantId]);
  if (!tenant) return;

  await rows(
    `update tenants set subscription_status = $1,
            suspended_at = case when $1 = 'suspended' then now() else null end
      where id = $2`,
    [status, tenantId],
  );
  await logActivity({
    tenantId,
    userId: admin.id,
    action: "alterou situação de",
    entity: "empresa",
    entityId: tenantId,
    detail: `${tenant.name}: ${status}`,
  });
  revalidatePath("/admin/empresas");
  revalidatePath(`/admin/empresas/${tenantId}`);
}

export async function updatePlanAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requirePlatformAdmin();
  const code = String(formData.get("code") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const price = parseMoneyToCents(formData.get("price"));
  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!["inicial", "profissional", "empresarial"].includes(code)) return { error: "Plano inválido." };
  if (name.length < 2) return { error: "Informe o nome do plano." };
  if (price <= 0) return { error: "Informe um preço maior que zero." };

  await rows(
    "update plans set name = $1, price_cents = $2, features = $3::jsonb where code = $4",
    [name, price, JSON.stringify(features), code],
  );
  revalidatePath("/admin/planos");
  revalidatePath("/planos");
  revalidatePath("/app/planos");
  return { success: `Plano ${name} atualizado.` };
}

export async function setPlatformAdminAction(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const userId = String(formData.get("id") ?? "");
  const makeAdmin = String(formData.get("value") ?? "") === "true";
  if (!userId || userId === admin.id) return;

  const user = await one<{ name: string; email: string; tenant_id: string | null }>(
    "select name, email, tenant_id from users where id = $1",
    [userId],
  );
  if (!user) return;

  await rows("update users set is_platform_admin = $1 where id = $2", [makeAdmin, userId]);
  await logActivity({
    tenantId: user.tenant_id,
    userId: admin.id,
    action: makeAdmin ? "tornou administrador da plataforma" : "removeu administrador da plataforma",
    entity: "usuário",
    entityId: userId,
    detail: `${user.name} <${user.email}>`,
  });
  revalidatePath("/admin/usuarios");
}

export async function markCommissionPaidAction(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const commission = await one<{ tenant_id: string; amount_cents: number; status: string }>(
    "select tenant_id, amount_cents, status from referral_commissions where id = $1",
    [id],
  );
  if (!commission || commission.status !== "pendente") return;

  await rows(
    "update referral_commissions set status = 'pago', paid_at = now() where id = $1 and status = 'pendente'",
    [id],
  );
  await logActivity({
    tenantId: commission.tenant_id,
    userId: admin.id,
    action: "marcou como paga a comissão de",
    entity: "divulgação",
    entityId: id,
    detail: `R$ ${(Number(commission.amount_cents) / 100).toFixed(2)}`,
  });
  revalidatePath("/admin");
  revalidatePath("/app/divulgacao");
}

export async function toggleTenantAdminNoteAction(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const tenantId = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "");
  await logActivity({
    tenantId,
    userId: admin.id,
    action: "registrou nota em",
    entity: "empresa",
    entityId: tenantId,
    detail: note.slice(0, 200),
  });
  revalidatePath(`/admin/empresas/${tenantId}`);
}
