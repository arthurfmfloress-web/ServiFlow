"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { parseMoneyToCents } from "@/lib/format";
import { calcServicePriceCents, parseLaborPercentInput } from "@/lib/catalog";
import { firstError, serviceCatalogSchema, type FormState } from "@/lib/validation";

function readCatalogForm(formData: FormData) {
  const labor = parseLaborPercentInput(formData.get("labor_percent"));
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    product_cost_cents: parseMoneyToCents(formData.get("product_cost")),
    labor_percent: labor ?? -1,
  };
}

export async function createCatalogServiceAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("catalogo");
  requireRole(session, ["owner", "admin"]);
  const parsed = serviceCatalogSchema.safeParse(readCatalogForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;
  const priceCents = calcServicePriceCents(data.product_cost_cents, data.labor_percent);
  const id = randomUUID();

  await rows(
    `insert into service_catalog (id, tenant_id, name, description, product_cost_cents, labor_percent, price_cents, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      id,
      session.tenant.id,
      data.name,
      data.description || null,
      data.product_cost_cents,
      data.labor_percent,
      priceCents,
      session.id,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "cadastrou",
    entity: "serviço do catálogo",
    entityId: id,
    detail: data.name,
  });
  revalidatePath("/app/catalogo");
  redirect("/app/catalogo?criado=1");
}

export async function updateCatalogServiceAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("catalogo");
  requireRole(session, ["owner", "admin"]);
  const parsed = serviceCatalogSchema.safeParse(readCatalogForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  const existing = await one<{ id: string }>(
    "select id from service_catalog where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!existing) return { error: "Serviço não encontrado." };

  const priceCents = calcServicePriceCents(data.product_cost_cents, data.labor_percent);
  await rows(
    `update service_catalog
        set name = $1, description = $2, product_cost_cents = $3, labor_percent = $4,
            price_cents = $5, updated_at = now()
      where id = $6 and tenant_id = $7`,
    [
      data.name,
      data.description || null,
      data.product_cost_cents,
      data.labor_percent,
      priceCents,
      id,
      session.tenant.id,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "serviço do catálogo",
    entityId: id,
    detail: data.name,
  });
  revalidatePath("/app/catalogo");
  revalidatePath(`/app/catalogo/${id}`);
  return { success: "Serviço atualizado." };
}

export async function deleteCatalogServiceAction(formData: FormData): Promise<void> {
  const session = await requireApp("catalogo");
  requireRole(session, ["owner", "admin"]);
  const id = String(formData.get("id") ?? "");
  const existing = await one<{ name: string }>(
    "select name from service_catalog where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!existing) return;

  await rows("delete from service_catalog where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "serviço do catálogo",
    entityId: id,
    detail: existing.name,
  });
  revalidatePath("/app/catalogo");
  redirect("/app/catalogo?excluido=1");
}
