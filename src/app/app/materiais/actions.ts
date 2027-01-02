"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { parseMoneyToCents } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";
import type { FormState } from "@/lib/validation";

function parseQuantity(input: FormDataEntryValue | null): number {
  const raw = String(input ?? "").trim().replace(/\s/g, "").replace(",", ".");
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1000) / 1000;
}

export async function createMaterialAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("materiais");
  const name = String(formData.get("name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim() || "un";
  const quantity = parseQuantity(formData.get("quantity"));
  const minQuantity = parseQuantity(formData.get("min_quantity"));
  const costCents = parseMoneyToCents(formData.get("cost"));
  const notes = String(formData.get("notes") ?? "").trim();

  if (name.length < 2) return { error: "Informe o nome do material." };
  if (quantity < 0) return { error: "A quantidade não pode ser negativa." };
  if (minQuantity < 0) return { error: "O estoque mínimo não pode ser negativo." };

  const limits = planLimits(session.tenant.plan_code);
  if (limits.materials !== null) {
    const count = await one<{ total: number }>(
      "select count(*)::int as total from materials where tenant_id = $1",
      [session.tenant.id],
    );
    if (Number(count?.total ?? 0) >= limits.materials) {
      return {
        error: `O plano ${PLAN_LABEL[session.tenant.plan_code]} permite até ${limits.materials} materiais. Faça upgrade em Planos para cadastrar mais.`,
      };
    }
  }

  const id = randomUUID();
  await rows(
    `insert into materials (id, tenant_id, name, unit, quantity, min_quantity, cost_cents, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id, session.tenant.id, name, unit.slice(0, 12), quantity, minQuantity, costCents, notes || null],
  );
  if (quantity > 0) {
    await rows(
      `insert into stock_movements (id, tenant_id, material_id, kind, quantity, reason, created_by)
       values ($1,$2,$3,'entrada',$4,$5,$6)`,
      [randomUUID(), session.tenant.id, id, quantity, "Saldo inicial", session.id],
    );
  }
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "cadastrou",
    entity: "material",
    entityId: id,
    detail: name,
  });
  revalidatePath("/app/materiais");
  return { success: `Material ${name} cadastrado.` };
}

export async function moveStockAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("materiais");
  const materialId = String(formData.get("material_id") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const quantity = parseQuantity(formData.get("quantity"));
  const reason = String(formData.get("reason") ?? "").trim();
  const serviceId = String(formData.get("service_id") ?? "");

  if (!materialId) return { error: "Escolha o material." };
  if (kind !== "entrada" && kind !== "saida") return { error: "Escolha entrada ou saída." };
  if (quantity <= 0) return { error: "Informe uma quantidade maior que zero." };

  const material = await one<{ id: string; name: string; quantity: string | number }>(
    "select id, name, quantity from materials where id = $1 and tenant_id = $2",
    [materialId, session.tenant.id],
  );
  if (!material) return { error: "Material não encontrado." };

  if (serviceId) {
    const service = await one<{ id: string }>(
      "select id from services where id = $1 and tenant_id = $2",
      [serviceId, session.tenant.id],
    );
    if (!service) return { error: "Serviço não encontrado." };
  }

  const current = Number(material.quantity);
  if (kind === "saida" && quantity > current) {
    return { error: `Estoque insuficiente. Saldo atual de ${material.name}: ${current}.` };
  }

  const delta = kind === "entrada" ? quantity : -quantity;
  await rows(
    "update materials set quantity = quantity + $1 where id = $2 and tenant_id = $3",
    [delta, materialId, session.tenant.id],
  );
  await rows(
    `insert into stock_movements (id, tenant_id, material_id, kind, quantity, reason, service_id, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      randomUUID(),
      session.tenant.id,
      materialId,
      kind,
      quantity,
      reason || (kind === "entrada" ? "Entrada de estoque" : "Saída de estoque"),
      serviceId || null,
      session.id,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: kind === "entrada" ? "deu entrada em" : "deu saída em",
    entity: "material",
    entityId: materialId,
    detail: `${material.name}: ${quantity}`,
  });
  revalidatePath("/app/materiais");
  return {
    success:
      kind === "entrada"
        ? `Entrada de ${quantity} registrada em ${material.name}.`
        : `Saída de ${quantity} registrada em ${material.name}.`,
  };
}

export async function deleteMaterialAction(formData: FormData): Promise<void> {
  const session = await requireApp("materiais");
  const id = String(formData.get("id") ?? "");
  const material = await one<{ name: string }>(
    "select name from materials where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!material) return;
  await rows("delete from materials where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "material",
    entityId: id,
    detail: material.name,
  });
  revalidatePath("/app/materiais");
}
