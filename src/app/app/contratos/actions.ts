"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { contractSchema, firstError, formObject, type FormState } from "@/lib/validation";
import { parseMoneyToCents } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

const FREQUENCY_MONTHS: Record<string, number> = {
  semanal: 0,
  mensal: 1,
  bimestral: 2,
  trimestral: 3,
  semestral: 6,
  anual: 12,
};

function advanceDate(iso: string, frequency: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (frequency === "semanal") {
    const date = new Date(Date.UTC(y, m - 1, d + 7, 12));
    return date.toISOString().slice(0, 10);
  }
  const months = FREQUENCY_MONTHS[frequency] ?? 1;
  const date = new Date(Date.UTC(y, m - 1 + months, d, 12));
  return date.toISOString().slice(0, 10);
}

export async function createContractAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("contratos");
  const input = { ...formObject(formData), amount_cents: parseMoneyToCents(formData.get("amount")) };
  const parsed = contractSchema.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  const client = await one<{ id: string }>(
    "select id from clients where id = $1 and tenant_id = $2",
    [data.client_id, session.tenant.id],
  );
  if (!client) return { error: "Cliente não encontrado." };

  const limits = planLimits(session.tenant.plan_code);
  if (limits.activeContracts !== null) {
    const count = await one<{ total: number }>(
      "select count(*)::int as total from contracts where tenant_id = $1 and status = 'ativo'",
      [session.tenant.id],
    );
    if (Number(count?.total ?? 0) >= limits.activeContracts) {
      return {
        error: `O plano ${PLAN_LABEL[session.tenant.plan_code]} permite até ${limits.activeContracts} contratos ativos. Pause um contrato ou faça upgrade em Planos.`,
      };
    }
  }

  const id = randomUUID();
  await rows(
    `insert into contracts (id, tenant_id, client_id, name, description, amount_cents, frequency, next_run, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      session.tenant.id,
      data.client_id,
      data.name,
      data.description || null,
      data.amount_cents,
      data.frequency,
      data.next_run,
      session.id,
    ],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "criou",
    entity: "contrato",
    entityId: id,
    detail: data.name,
  });
  revalidatePath("/app/contratos");
  return { success: `Contrato ${data.name} criado.` };
}

export async function generateContractChargeAction(formData: FormData): Promise<void> {
  const session = await requireApp("contratos");
  const id = String(formData.get("id") ?? "");

  const contract = await one<{
    id: string;
    name: string;
    description: string | null;
    amount_cents: number;
    frequency: string;
    next_run: string;
    status: string;
    client_id: string;
  }>(
    `select id, name, description, amount_cents, frequency, next_run, status, client_id
       from contracts where id = $1 and tenant_id = $2`,
    [id, session.tenant.id],
  );
  if (!contract || contract.status !== "ativo") return;

  const [y, m] = contract.next_run.split("-");
  const label = `${String(m).padStart(2, "0")}/${y}`;
  await rows(
    `insert into finance_entries (id, tenant_id, type, category, description, amount_cents,
                                  due_date, status, client_id, created_by)
     values ($1,$2,'receita','Contrato recorrente',$3,$4,$5,'pendente',$6,$7)`,
    [
      randomUUID(),
      session.tenant.id,
      `${contract.name} — ${label}`,
      contract.amount_cents,
      contract.next_run,
      contract.client_id,
      session.id,
    ],
  );

  const next = advanceDate(contract.next_run, contract.frequency);
  await rows(
    "update contracts set next_run = $1, last_generated_at = now() where id = $2 and tenant_id = $3",
    [next, id, session.tenant.id],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "gerou cobrança do",
    entity: "contrato",
    entityId: id,
    detail: `${contract.name}: ${(contract.amount_cents / 100).toFixed(2)}`,
  });
  revalidatePath("/app/contratos");
  revalidatePath("/app/financeiro");
}

export async function setContractStatusAction(formData: FormData): Promise<void> {
  const session = await requireApp("contratos");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["ativo", "pausado", "cancelado"].includes(status)) return;

  const contract = await one<{ name: string }>(
    "select name from contracts where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!contract) return;
  await rows("update contracts set status = $1 where id = $2 and tenant_id = $3", [
    status,
    id,
    session.tenant.id,
  ]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "alterou status do",
    entity: "contrato",
    entityId: id,
    detail: `${contract.name}: ${status}`,
  });
  revalidatePath("/app/contratos");
}

export async function deleteContractAction(formData: FormData): Promise<void> {
  const session = await requireApp("contratos");
  const id = String(formData.get("id") ?? "");
  const contract = await one<{ name: string }>(
    "select name from contracts where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!contract) return;
  await rows("delete from contracts where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "contrato",
    entityId: id,
    detail: contract.name,
  });
  revalidatePath("/app/contratos");
}
