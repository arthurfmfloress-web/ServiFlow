"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { clientSchema, firstError, formObject, type FormState } from "@/lib/validation";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

export async function createClientAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("clientes");
  const parsed = clientSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const limits = planLimits(session.tenant.plan_code);
  if (limits.clients !== null) {
    const count = await one<{ total: number }>(
      "select count(*)::int as total from clients where tenant_id = $1",
      [session.tenant.id],
    );
    if (Number(count?.total ?? 0) >= limits.clients) {
      return {
        error: `O plano ${PLAN_LABEL[session.tenant.plan_code]} permite até ${limits.clients} clientes. Faça upgrade em Planos para cadastrar mais.`,
      };
    }
  }

  const id = randomUUID();
  const data = parsed.data;
  await rows(
    `insert into clients (id, tenant_id, name, phone, whatsapp, email, document, address, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      session.tenant.id,
      data.name,
      data.phone || null,
      data.whatsapp || null,
      data.email || null,
      data.document || null,
      data.address || null,
      data.notes || null,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "cadastrou",
    entity: "cliente",
    entityId: id,
    detail: data.name,
  });
  revalidatePath("/app/clientes");
  redirect(`/app/clientes/${id}`);
}

export async function updateClientAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("clientes");
  const parsed = clientSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const owned = await one("select id from clients where id = $1 and tenant_id = $2", [
    id,
    session.tenant.id,
  ]);
  if (!owned) return { error: "Cliente não encontrado." };

  const data = parsed.data;
  await rows(
    `update clients set name=$1, phone=$2, whatsapp=$3, email=$4, document=$5, address=$6, notes=$7
      where id=$8 and tenant_id=$9`,
    [
      data.name,
      data.phone || null,
      data.whatsapp || null,
      data.email || null,
      data.document || null,
      data.address || null,
      data.notes || null,
      id,
      session.tenant.id,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "cliente",
    entityId: id,
    detail: data.name,
  });
  revalidatePath("/app/clientes");
  redirect(`/app/clientes/${id}`);
}

export async function deleteClientAction(formData: FormData): Promise<void> {
  const session = await requireApp("clientes");
  requireRole(session, ["admin", "owner"]);
  const id = String(formData.get("id") ?? "");
  const client = await one<{ name: string }>(
    "select name from clients where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!client) return;

  await rows("delete from clients where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "cliente",
    entityId: id,
    detail: client.name,
  });
  revalidatePath("/app/clientes");
  redirect("/app/clientes?excluido=1");
}
