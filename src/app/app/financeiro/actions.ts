"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { firstError, financeSchema, formObject, type FormState } from "@/lib/validation";
import { parseMoneyToCents } from "@/lib/format";

function readForm(formData: FormData) {
  return {
    type: String(formData.get("type") ?? "receita"),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    amount_cents: parseMoneyToCents(formData.get("amount")),
    due_date: String(formData.get("due_date") ?? ""),
    status: String(formData.get("status") ?? "pendente"),
    client_id: String(formData.get("client_id") ?? ""),
  };
}

export async function createFinanceEntryAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("financeiro");
  const parsed = financeSchema.safeParse(readForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  const serviceId = String(formData.get("service_id") ?? "");
  if (serviceId) {
    const service = await one<{ id: string }>(
      "select id from services where id = $1 and tenant_id = $2",
      [serviceId, session.tenant.id],
    );
    if (!service) return { error: "Serviço não encontrado." };
  }

  await rows(
    `insert into finance_entries (id, tenant_id, type, category, description, amount_cents,
                                  due_date, paid_at, status, client_id, service_id, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      randomUUID(),
      session.tenant.id,
      data.type,
      data.category,
      data.description,
      data.amount_cents,
      data.due_date || null,
      data.status === "pago" ? new Date().toISOString() : null,
      data.status,
      data.client_id || null,
      serviceId || null,
      session.id,
    ],
  );

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "registrou",
    entity: data.type,
    detail: `${data.description} — ${(data.amount_cents / 100).toFixed(2)}`,
  });

  revalidatePath("/app/financeiro");
  redirect("/app/financeiro?criado=1");
}

export async function toggleFinanceStatusAction(formData: FormData): Promise<void> {
  const session = await requireApp("financeiro");
  const id = String(formData.get("id") ?? "");
  const entry = await one<{ status: string; description: string }>(
    "select status, description from finance_entries where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!entry) return;

  const next = entry.status === "pago" ? "pendente" : "pago";
  await rows(
    `update finance_entries set status = $1, paid_at = case when $1 = 'pago' then now() else null end
      where id = $2 and tenant_id = $3`,
    [next, id, session.tenant.id],
  );

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: next === "pago" ? "marcou como pago" : "reabriu",
    entity: "lançamento",
    entityId: id,
    detail: entry.description,
  });
  revalidatePath("/app/financeiro");
}

export async function deleteFinanceEntryAction(formData: FormData): Promise<void> {
  const session = await requireApp("financeiro");
  const id = String(formData.get("id") ?? "");
  const entry = await one<{ description: string }>(
    "select description from finance_entries where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!entry) return;
  await rows("delete from finance_entries where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "lançamento",
    entityId: id,
    detail: entry.description,
  });
  revalidatePath("/app/financeiro");
}
