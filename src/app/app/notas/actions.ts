"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { emitNfse, consultNfse, type FocusStatus } from "@/lib/focus";
import { invoiceSchema, firstError, formObject, type FormState } from "@/lib/validation";
import { parseMoneyToCents } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

type FiscalTenant = {
  id: string;
  name: string;
  cnpj: string | null;
  municipal_registration: string | null;
  city_code: string | null;
  service_code: string | null;
  fiscal_token: string | null;
  fiscal_env: string;
  email: string | null;
  phone: string | null;
  address: string | null;
};

function onlyDigits(value: FormDataEntryValue | null): string {
  return String(value ?? "").replace(/\D/g, "");
}

export async function saveFiscalSettingsAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp();
  requireRole(session, ["admin", "owner"]);

  const cnpj = onlyDigits(formData.get("cnpj"));
  const municipalRegistration = String(formData.get("municipal_registration") ?? "").trim();
  const cityCode = onlyDigits(formData.get("city_code"));
  const serviceCode = String(formData.get("service_code") ?? "").trim();
  const fiscalEnv = String(formData.get("fiscal_env") ?? "homologacao") === "producao" ? "producao" : "homologacao";
  const token = String(formData.get("fiscal_token") ?? "").trim();

  if (cnpj && cnpj.length !== 14) return { error: "O CNPJ precisa ter 14 dígitos." };
  if (cityCode && cityCode.length !== 7) return { error: "O código IBGE do município tem 7 dígitos (ex.: 3550308)." };
  if (serviceCode.length > 20) return { error: "Código de serviço inválido." };
  if (token.length > 200) return { error: "Token inválido." };

  if (token) {
    await rows(
      `update tenants set cnpj=$1, municipal_registration=$2, city_code=$3, service_code=$4,
              fiscal_token=$5, fiscal_env=$6 where id=$7`,
      [cnpj || null, municipalRegistration || null, cityCode || null, serviceCode || null, token, fiscalEnv, session.tenant.id],
    );
  } else {
    await rows(
      `update tenants set cnpj=$1, municipal_registration=$2, city_code=$3, service_code=$4,
              fiscal_env=$5 where id=$6`,
      [cnpj || null, municipalRegistration || null, cityCode || null, serviceCode || null, fiscalEnv, session.tenant.id],
    );
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "dados fiscais",
    entityId: session.tenant.id,
    detail: fiscalEnv === "producao" ? "Ambiente de produção" : "Ambiente de homologação",
  });
  revalidatePath("/app/notas");
  return { success: "Dados fiscais salvos." };
}

function mapStatus(status: FocusStatus): string {
  if (status === "autorizada") return "autorizada";
  if (status === "processando") return "processando";
  if (status === "cancelada") return "cancelada";
  return "rejeitada";
}

export async function issueInvoiceAction(_state: FormState, formData: FormData): Promise<FormState> {
  const session = await requireApp();
  requireRole(session, ["admin", "owner"]);

  const parsed = invoiceSchema.safeParse({
    ...formObject(formData),
    amount_cents: parseMoneyToCents(formData.get("amount")),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  const tenant = await one<FiscalTenant>(
    `select id, name, cnpj, municipal_registration, city_code, service_code, fiscal_token, fiscal_env,
            email, phone, address
       from tenants where id = $1`,
    [session.tenant.id],
  );
  if (!tenant) return { error: "Empresa não encontrada." };
  if (!tenant.fiscal_token) return { error: "Salve o token da Focus NFe nos dados fiscais antes de emitir." };
  if (!tenant.cnpj || !tenant.city_code || !tenant.service_code) {
    return { error: "Preencha CNPJ, código IBGE do município e código de serviço nos dados fiscais." };
  }

  const client = await one<{
    id: string;
    name: string;
    document: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  }>("select id, name, document, email, phone, address from clients where id = $1 and tenant_id = $2", [
    data.client_id,
    session.tenant.id,
  ]);
  if (!client) return { error: "Cliente não encontrado." };

  const limits = planLimits(session.tenant.plan_code);
  if (limits.invoicesPerMonth !== null) {
    const used = await one<{ total: number }>(
      `select count(*)::int as total from invoices
        where tenant_id = $1 and status not in ('rejeitada', 'cancelada')
          and created_at >= date_trunc('month', now())`,
      [session.tenant.id],
    );
    if (Number(used?.total ?? 0) >= limits.invoicesPerMonth) {
      return {
        error: `O plano ${PLAN_LABEL[session.tenant.plan_code]} permite até ${limits.invoicesPerMonth} NFS-e por mês. Faça upgrade em Planos para emitir mais.`,
      };
    }
  }

  const invoiceId = randomUUID();
  const reference = `sf-${invoiceId.replace(/-/g, "").slice(0, 20)}`;
  await rows(
    `insert into invoices (id, tenant_id, client_id, reference, description, amount_cents, status, created_by)
     values ($1,$2,$3,$4,$5,$6,'processando',$7)`,
    [invoiceId, session.tenant.id, data.client_id, reference, data.description, data.amount_cents, session.id],
  );

  const result = await emitNfse({
    token: tenant.fiscal_token,
    env: tenant.fiscal_env,
    reference,
    amountCents: data.amount_cents,
    description: data.description,
    serviceCode: tenant.service_code,
    municipalityCode: tenant.city_code,
    company: {
      name: tenant.name,
      cnpj: tenant.cnpj,
      municipalRegistration: tenant.municipal_registration,
      email: tenant.email,
      phone: tenant.phone,
      address: tenant.address,
    },
    client,
  });

  const status = result.httpStatus === 0 ? "pendente" : mapStatus(result.status);
  await rows(
    `update invoices set status = $1, number = coalesce($2, number), provider_message = $3,
            pdf_url = coalesce($4, pdf_url), xml_url = coalesce($5, xml_url),
            issued_at = case when $1 = 'autorizada' then now() else issued_at end
      where id = $6 and tenant_id = $7`,
    [
      status,
      result.number ?? null,
      result.message ?? null,
      result.pdfUrl ?? null,
      result.xmlUrl ?? null,
      invoiceId,
      session.tenant.id,
    ],
  );

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "solicitou",
    entity: "NFS-e",
    entityId: invoiceId,
    detail: `${client.name}: ${(data.amount_cents / 100).toFixed(2)}`,
  });
  revalidatePath("/app/notas");

  if (result.httpStatus === 0) {
    return { error: result.message ?? "Não foi possível falar com a Focus NFe. Tente de novo." };
  }
  if (status === "rejeitada") {
    return { error: `A Focus NFe recusou a nota: ${result.message ?? "erro não informado."}` };
  }
  if (result.status === "autorizada") {
    return { success: `NFS-e autorizada. Número ${result.number ?? "—"}.` };
  }
  return {
    success:
      "NFS-e enviada para processamento. Use “Atualizar status” em alguns segundos para ver o número e o PDF.",
  };
}

export async function refreshInvoiceAction(formData: FormData): Promise<void> {
  const session = await requireApp();
  requireRole(session, ["admin", "owner"]);
  const id = String(formData.get("id") ?? "");

  const invoice = await one<{ id: string; reference: string; status: string }>(
    "select id, reference, status from invoices where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!invoice || invoice.status === "autorizada" || invoice.status === "cancelada") return;

  const tenant = await one<{ fiscal_token: string | null; fiscal_env: string }>(
    "select fiscal_token, fiscal_env from tenants where id = $1",
    [session.tenant.id],
  );
  if (!tenant?.fiscal_token) return;

  const result = await consultNfse(tenant.fiscal_token, tenant.fiscal_env, invoice.reference);
  if (result.httpStatus === 0) return;
  const status = mapStatus(result.status);
  await rows(
    `update invoices set status = $1, number = coalesce($2, number), provider_message = $3,
            pdf_url = coalesce($4, pdf_url), xml_url = coalesce($5, xml_url),
            issued_at = case when $1 = 'autorizada' and issued_at is null then now() else issued_at end
      where id = $6 and tenant_id = $7`,
    [status, result.number ?? null, result.message ?? null, result.pdfUrl ?? null, result.xmlUrl ?? null, id, session.tenant.id],
  );
  revalidatePath("/app/notas");
}
