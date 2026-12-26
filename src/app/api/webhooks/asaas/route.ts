import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { one, rows } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { getPayment, verifyWebhookToken, webhookSecretConfigured } from "@/lib/asaas";
import { cancelReferralCommission, planPriceCents, recordReferralCommission } from "@/lib/referrals";

type Webhook = {
  id?: string;
  event?: string;
  payment?: { id?: string; status?: string; externalReference?: string | null };
};

const PLAN_CODES = ["inicial", "profissional", "empresarial"] as const;

// Only these Asaas events change the plan. Everything else is answered with 200.
const HANDLED_EVENTS = new Set([
  "PAYMENT_RECEIVED",
  "PAYMENT_CONFIRMED",
  "PAYMENT_OVERDUE",
  "PAYMENT_REFUNDED",
]);

const PAID_STATUS = new Set(["RECEIVED", "CONFIRMED"]);

async function processPayment(paymentId: string): Promise<NextResponse> {
  const payment = await getPayment(paymentId);
  if (!payment) {
    return NextResponse.json({ received: true, ignored: "pagamento não encontrado" });
  }

  const approved = PAID_STATUS.has(payment.status);
  const refunded = payment.status === "REFUNDED";
  const overdue = payment.status === "OVERDUE";
  if (!approved && !refunded && !overdue) {
    return NextResponse.json({ received: true, ignored: `status ${payment.status}` });
  }

  const eventId = `asaas:payment:${payment.id}:${payment.status}`;
  const duplicate = await one("select id from webhook_events where id = $1", [eventId]);
  if (duplicate) return NextResponse.json({ received: true, duplicated: true });

  const reference = payment.externalReference ?? "";
  const [refTenant, refPlan] = reference.split(":");
  const tenantId = refTenant ?? "";
  const planCode = refPlan ?? "";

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

  const status = approved ? "active" : refunded ? "canceled" : "past_due";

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

  await rows("insert into webhook_events (id, provider) values ($1,'asaas')", [eventId]);
  await rows(
    `insert into subscription_events (id, tenant_id, kind, plan_code, status, provider_ref, payload)
     values ($1,$2,'asaas',$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      tenantId,
      planCode || null,
      payment.status,
      String(payment.id),
      JSON.stringify({ status: payment.status, value: payment.value ?? null, billingType: payment.billingType ?? null }),
    ],
  );
  await logActivity({
    tenantId,
    userId: null,
    action: approved ? "ativou" : "atualizou",
    entity: "assinatura",
    entityId: tenantId,
    detail: `Asaas ${payment.id}: ${payment.status}`,
  });

  // Referral commission: 15% of the monthly fee, once per paid Asaas payment.
  const providerRef = `asaas:${payment.id}`;
  if (approved) {
    const priceCents = await planPriceCents(planCode || null);
    const fallbackCents = payment.value ? Math.round(Number(payment.value) * 100) : 0;
    await recordReferralCommission({
      referredTenantId: tenantId,
      planCode: planCode || null,
      baseCents: priceCents > 0 ? priceCents : fallbackCents,
      providerRef,
    }).catch((error) => console.error("[asaas] falha ao registrar comissão", error));
  } else if (refunded) {
    await cancelReferralCommission(providerRef).catch(() => undefined);
  }

  return NextResponse.json({ received: true, status: payment.status });
}

export async function GET() {
  return NextResponse.json({ ok: true, provider: "asaas" });
}

export async function POST(request: Request) {
  const secret = process.env.ASAAS_WEBHOOK_TOKEN;

  if (!secret || !webhookSecretConfigured()) {
    return NextResponse.json(
      { error: "Pagamento não configurado. Defina ASAAS_WEBHOOK_TOKEN." },
      { status: 503 },
    );
  }

  const valid = verifyWebhookToken(request.headers.get("asaas-access-token"), secret);
  if (!valid) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }

  let body: Webhook = {};
  const raw = await request.text();
  if (raw) {
    try {
      body = JSON.parse(raw) as Webhook;
    } catch {
      body = {};
    }
  }

  const event = (body.event ?? "").toUpperCase();
  const paymentId = body.payment?.id;
  if (!paymentId || !HANDLED_EVENTS.has(event)) {
    // Other Asaas events are not used by this product. Answer 200 so it stops retrying.
    return NextResponse.json({ received: true, ignored: event || "sem evento" });
  }

  try {
    return await processPayment(paymentId);
  } catch (error) {
    // 500 makes Asaas send the notification again.
    console.error("[asaas] falha ao processar pagamento", paymentId, error);
    return NextResponse.json({ error: "Falha temporária ao processar." }, { status: 500 });
  }
}
