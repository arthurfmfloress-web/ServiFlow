"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { firstError, formObject, quoteSchema, type FormState } from "@/lib/validation";
import { parseMoneyToCents } from "@/lib/format";
import type { Quote, QuoteStatus } from "@/lib/types";

/** Marks quotes past their validity date as expired. */
export async function expireQuotes(tenantId: string): Promise<void> {
  await rows(
    `update quotes set status = 'expirado', updated_at = now()
      where tenant_id = $1 and status in ('enviado','aguardando')
        and valid_until is not null and valid_until < current_date`,
    [tenantId],
  );
}

function readQuoteForm(formData: FormData) {
  return {
    client_id: String(formData.get("client_id") ?? ""),
    service_name: String(formData.get("service_name") ?? ""),
    description: String(formData.get("description") ?? ""),
    amount_cents: parseMoneyToCents(formData.get("amount")),
    discount_cents: parseMoneyToCents(formData.get("discount")),
    valid_until: String(formData.get("valid_until") ?? ""),
    status: String(formData.get("status") ?? "rascunho"),
  };
}

async function nextQuoteNumber(tenantId: string): Promise<string> {
  const year = new Date().getFullYear();
  const row = await one<{ total: number }>(
    "select count(*)::int as total from quotes where tenant_id = $1 and number like $2",
    [tenantId, `ORC-${year}-%`],
  );
  return `ORC-${year}-${String((row?.total ?? 0) + 1).padStart(4, "0")}`;
}

async function ensureServiceForQuote(quote: Quote, tenantId: string, userId: string) {
  const existing = await one<{ id: string }>(
    "select id from services where tenant_id = $1 and quote_id = $2 limit 1",
    [tenantId, quote.id],
  );
  let serviceId = existing?.id;
  if (!serviceId) {
    serviceId = randomUUID();
    await rows(
      `insert into services (id, tenant_id, client_id, quote_id, name, description, value_cents, status)
       values ($1,$2,$3,$4,$5,$6,$7,'aprovado')`,
      [
        serviceId,
        tenantId,
        quote.client_id,
        quote.id,
        quote.service_name,
        quote.description,
        quote.total_cents,
      ],
    );
    await rows(
      `insert into service_events (id, tenant_id, service_id, from_status, to_status, note)
       values ($1,$2,$3,$4,'aprovado',$5)`,
      [randomUUID(), tenantId, serviceId, "orcamento_enviado", `Orçamento ${quote.number} aprovado`],
    );
    await logActivity({
      tenantId,
      userId,
      action: "criou",
      entity: "serviço",
      entityId: serviceId,
      detail: `${quote.service_name} (orçamento ${quote.number})`,
    });
  }

  const receivable = await one<{ id: string }>(
    "select id from finance_entries where tenant_id = $1 and service_id = $2 and type = 'receita'",
    [tenantId, serviceId],
  );
  if (!receivable) {
    await rows(
      `insert into finance_entries (id, tenant_id, type, category, description, amount_cents, due_date, status, client_id, service_id, created_by)
       values ($1,$2,'receita','Serviço prestado',$3,$4, current_date + 7, 'pendente', $5, $6, $7)`,
      [
        randomUUID(),
        tenantId,
        `Orçamento ${quote.number} — ${quote.service_name}`,
        quote.total_cents,
        quote.client_id,
        serviceId,
        userId,
      ],
    );
  }
}

export async function createQuoteAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp("orcamentos");
  const parsed = quoteSchema.safeParse(readQuoteForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const data = parsed.data;
  const client = await one<{ id: string }>(
    "select id from clients where id = $1 and tenant_id = $2",
    [data.client_id, session.tenant.id],
  );
  if (!client) return { error: "Cliente não encontrado." };

  const total = Math.max(0, data.amount_cents - data.discount_cents);
  const id = randomUUID();
  const number = await nextQuoteNumber(session.tenant.id);

  await rows(
    `insert into quotes (id, tenant_id, number, client_id, service_name, description, amount_cents,
                         discount_cents, total_cents, status, valid_until, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      id,
      session.tenant.id,
      number,
      data.client_id,
      data.service_name,
      data.description || null,
      data.amount_cents,
      data.discount_cents,
      total,
      data.status,
      data.valid_until || null,
      session.id,
    ],
  );

  if (data.status === "aprovado") {
    const quote = await one<Quote>("select * from quotes where id = $1", [id]);
    if (quote) await ensureServiceForQuote(quote, session.tenant.id, session.id);
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "criou",
    entity: "orçamento",
    entityId: id,
    detail: `${number} — ${data.service_name}`,
  });
  revalidatePath("/app/orcamentos");
  redirect(`/app/orcamentos/${id}`);
}

export async function updateQuoteAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("orcamentos");
  const parsed = quoteSchema.safeParse(readQuoteForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const current = await one<Quote>("select * from quotes where id = $1 and tenant_id = $2", [
    id,
    session.tenant.id,
  ]);
  if (!current) return { error: "Orçamento não encontrado." };

  const data = parsed.data;
  const total = Math.max(0, data.amount_cents - data.discount_cents);

  await rows(
    `update quotes set client_id=$1, service_name=$2, description=$3, amount_cents=$4,
            discount_cents=$5, total_cents=$6, status=$7, valid_until=$8, updated_at=now()
      where id=$9 and tenant_id=$10`,
    [
      data.client_id,
      data.service_name,
      data.description || null,
      data.amount_cents,
      data.discount_cents,
      total,
      data.status,
      data.valid_until || null,
      id,
      session.tenant.id,
    ],
  );

  if (data.status === "aprovado" && current.status !== "aprovado") {
    const quote = await one<Quote>("select * from quotes where id = $1", [id]);
    if (quote) await ensureServiceForQuote(quote, session.tenant.id, session.id);
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "orçamento",
    entityId: id,
    detail: `${current.number} — ${data.service_name}`,
  });
  revalidatePath("/app/orcamentos");
  redirect(`/app/orcamentos/${id}`);
}

export async function setQuoteStatusAction(formData: FormData): Promise<void> {
  const session = await requireApp("orcamentos");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as QuoteStatus;
  const allowed: QuoteStatus[] = [
    "rascunho",
    "enviado",
    "aguardando",
    "aprovado",
    "recusado",
    "expirado",
  ];
  if (!allowed.includes(status)) return;

  const quote = await one<Quote>("select * from quotes where id = $1 and tenant_id = $2", [
    id,
    session.tenant.id,
  ]);
  if (!quote) return;

  await rows("update quotes set status = $1, updated_at = now() where id = $2 and tenant_id = $3", [
    status,
    id,
    session.tenant.id,
  ]);

  if (status === "aprovado") {
    await ensureServiceForQuote({ ...quote, status }, session.tenant.id, session.id);
    const service = await one<{ id: string }>(
      "select id from services where quote_id = $1 and tenant_id = $2 limit 1",
      [id, session.tenant.id],
    );
    if (service) {
      await rows("update services set status = 'aprovado' where id = $1 and tenant_id = $2", [
        service.id,
        session.tenant.id,
      ]);
    }
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "alterou status do",
    entity: "orçamento",
    entityId: id,
    detail: `${quote.number}: ${status}`,
  });
  revalidatePath(`/app/orcamentos/${id}`);
  revalidatePath("/app/orcamentos");
  revalidatePath("/app/servicos");
}

export async function deleteQuoteAction(formData: FormData): Promise<void> {
  const session = await requireApp("orcamentos");
  requireRole(session, ["admin", "owner"]);
  const id = String(formData.get("id") ?? "");
  const quote = await one<{ number: string }>(
    "select number from quotes where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!quote) return;
  await rows("delete from quotes where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "orçamento",
    entityId: id,
    detail: quote.number,
  });
  revalidatePath("/app/orcamentos");
  redirect("/app/orcamentos?excluido=1");
}
