"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { parseMoneyToCents } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import type { ServiceStatus } from "@/lib/types";

const STATUSES: ServiceStatus[] = [
  "solicitado",
  "orcamento_enviado",
  "aprovado",
  "agendado",
  "em_andamento",
  "concluido",
  "cancelado",
];

export async function createServiceAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("servicos");
  const clientId = String(formData.get("client_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const valueCents = parseMoneyToCents(formData.get("value"));
  const status = String(formData.get("status") ?? "solicitado") as ServiceStatus;

  if (!clientId) return { error: "Selecione um cliente." };
  if (name.length < 2) return { error: "Informe o nome do serviço." };
  if (!STATUSES.includes(status)) return { error: "Status inválido." };

  const client = await one<{ id: string }>(
    "select id from clients where id = $1 and tenant_id = $2",
    [clientId, session.tenant.id],
  );
  if (!client) return { error: "Cliente não encontrado." };

  const id = randomUUID();
  await rows(
    `insert into services (id, tenant_id, client_id, name, description, value_cents, status, completed_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      id,
      session.tenant.id,
      clientId,
      name,
      description || null,
      valueCents,
      status,
      status === "concluido" ? new Date().toISOString() : null,
    ],
  );
  await rows(
    `insert into service_events (id, tenant_id, service_id, from_status, to_status, note, created_by)
     values ($1,$2,$3,null,$4,$5,$6)`,
    [randomUUID(), session.tenant.id, id, status, "Serviço criado", session.id],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "criou",
    entity: "serviço",
    entityId: id,
    detail: name,
  });

  revalidatePath("/app/servicos");
  redirect(`/app/servicos/${id}`);
}

export async function setServiceStatusAction(formData: FormData): Promise<void> {
  const session = await requireApp("servicos");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ServiceStatus;
  if (!STATUSES.includes(status)) return;

  const service = await one<{ id: string; name: string; status: ServiceStatus; value_cents: number; client_id: string }>(
    "select id, name, status, value_cents, client_id from services where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!service || service.status === status) return;

  await rows(
    `update services set status = $1, completed_at = case when $1 = 'concluido' then now() else completed_at end
      where id = $2 and tenant_id = $3`,
    [status, id, session.tenant.id],
  );
  await rows(
    `insert into service_events (id, tenant_id, service_id, from_status, to_status, created_by)
     values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), session.tenant.id, id, service.status, status, session.id],
  );

  if (status === "concluido") {
    await rows(
      `update appointments set status = 'concluido'
        where service_id = $1 and tenant_id = $2 and status in ('agendado','confirmado')`,
      [id, session.tenant.id],
    );
  }
  if (status === "em_andamento") {
    await rows(
      `update appointments set status = 'confirmado'
        where service_id = $1 and tenant_id = $2 and status = 'agendado'`,
      [id, session.tenant.id],
    );
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "alterou status do",
    entity: "serviço",
    entityId: id,
    detail: `${service.name}: ${status}`,
  });

  revalidatePath(`/app/servicos/${id}`);
  revalidatePath("/app/servicos");
  revalidatePath("/app/agenda");
}
