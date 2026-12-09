import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { one, rows } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import {
  getPayment,
  verifyWebhookSignature,
  webhookSecretConfigured,
} from "@/lib/mercadopago";

type Notification = {
  id?: string | number;
  type?: string;
  action?: string;
  topic?: string;
  data?: { id?: string | number };
};

const PLAN_CODES = ["inicial", "profissional", "empresarial"] as const;

function notificationType(body: Notification): string {
  return (body.type ?? body.topic ?? "").toLowerCase();
}

async function processPayment(paymentId: string): Promise<NextResponse> {
  const payment = await getPayment(paymentId);
  if (!payment) {
    return NextResponse.json({ received: true, ignored: "pagamento não encontrado" });
  }

  const eventId = `mp:payment:${payment.id}:${payment.status}`;
  const duplicate = await one("select id from webhook_events where id = $1", [eventId]);
  if (duplicate) return NextResponse.json({ received: true, duplicated: true });

  const reference = payment.external_reference ?? "";
  const [refTenant, refPlan] = reference.split(":");
  const tenantId = payment.metadata?.tenant_id ?? refTenant ?? "";
  const planCode = payment.metadata?.plan_code ?? refPlan ?? "";

  if (!tenantId) {
    return NextResponse.json({ received: true, ignored: "sem empresa na referência" });
  }

  const tenant = await one<{ id: string; name: string }>(
    "select id, name from tenants where id = $1",
    [tenantId],
  );
  if (!tenant) {
    return NextResponse.json({ received: true, ignored: "empresa não encontrada" });
  }

  const approved = payment.status === "approved";
  const status =
    payment.status === "approved"
      ? "active"
      : payment.status === "refunded" || payment.status === "charged_back"
        ? "canceled"
        : "past_due";

  await rows(
    `update tenants
        set plan_code = case when $1 then coalesce($2, plan_code) else plan_code end,
            subscription_status = $3,
            current_period_end = case
              when $1 then greatest(coalesce(current_period_end, now()), now()) + interval '1 month'
              else current_period_end
            end,
            suspended_at = null
      where id = $4`,
    [
      approved,
      PLAN_CODES.includes(planCode as (typeof PLAN_CODES)[number]) ? planCode : null,
      status,
      tenantId,
    ],
  );

  await rows("insert into webhook_events (id, provider) values ($1,'mercadopago')", [eventId]);
  await rows(
    `insert into subscription_events (id, tenant_id, kind, plan_code, status, provider_ref, payload)
     values ($1,$2,'mercadopago',$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      tenantId,
      planCode || null,
      payment.status,
      String(payment.id),
      JSON.stringify({ status: payment.status, detail: payment.status_detail ?? null }),
    ],
  );
  await logActivity({
    tenantId,
    userId: null,
    action: approved ? "ativou" : "atualizou",
    entity: "assinatura",
    entityId: tenantId,
    detail: `Mercado Pago ${payment.id}: ${payment.status}`,
  });

  return NextResponse.json({ received: true, status: payment.status });
}

export async function GET() {
  return NextResponse.json({ ok: true, provider: "mercadopago" });
}

export async function POST(request: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const url = new URL(request.url);

  let body: Notification = {};
  const raw = await request.text();
  if (raw) {
    try {
      body = JSON.parse(raw) as Notification;
    } catch {
      body = {};
    }
  }

  const dataId = url.searchParams.get("data.id") ?? (body.data?.id != null ? String(body.data.id) : null);
  // Mercado Pago sends the type in the body and may send it in the query string too.
  const type =
    notificationType(body) ||
    (url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "").toLowerCase();

  if (!secret) {
    return NextResponse.json(
      { error: "Pagamento não configurado. Defina MERCADOPAGO_WEBHOOK_SECRET." },
      { status: 503 },
    );
  }
  if (!webhookSecretConfigured()) {
    return NextResponse.json({ error: "Assinatura não configurada." }, { status: 503 });
  }

  const valid = verifyWebhookSignature({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId,
    secret,
    toleranceSeconds: 300,
  });
  if (!valid) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  if (type !== "payment" || !dataId) {
    // Other Mercado Pago topics are not used by this product. Answer 200 so it stops retrying.
    return NextResponse.json({ received: true, ignored: type || "sem tipo" });
  }

  try {
    return await processPayment(dataId);
  } catch (error) {
    // 500 makes Mercado Pago send the notification again.
    console.error("[mercadopago] falha ao processar pagamento", dataId, error);
    return NextResponse.json({ error: "Falha temporária ao processar." }, { status: 500 });
  }
}
